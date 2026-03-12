/**
 * Zoho API HTTP client.
 *
 * Handles:
 * - Per-second rate limiting via in-process sleep (sufficient for cron jobs
 *   which run sequentially; old backend used Redis token bucket for multi-worker)
 * - Automatic token refresh on 401 (token expired mid-run)
 * - 429 rate limit errors: throws ZohoRateLimitedError with retry_after
 * - 5xx transient errors: retries up to 3 times with exponential backoff
 *
 * Usage:
 *   const token = await getZohoAccessToken()
 *   const client = createZohoClient(token)
 *   const data = await client.get(url, params)
 */

import { getZohoAccessToken, zohoAuthHeader, type ZohoToken } from "./auth"
import { zohoConfig } from "./config"

export class ZohoRateLimitedError extends Error {
  constructor(public retryAfterSeconds: number) {
    super(`Zoho rate limited — retry after ${retryAfterSeconds}s`)
  }
}

export class ZohoApiError extends Error {
  constructor(public status: number, message: string) {
    super(`Zoho API error ${status}: ${message}`)
  }
}

/** Milliseconds between requests to stay within ZOHO_RPS limit */
const minIntervalMs = Math.ceil(1000 / zohoConfig.rps)

/** Tracks when the last request was made (in-process, per invocation) */
let lastRequestAt = 0

async function sleepUntilAllowed(): Promise<void> {
  const now = Date.now()
  const elapsed = now - lastRequestAt
  if (elapsed < minIntervalMs) {
    await sleep(minIntervalMs - elapsed)
  }
  lastRequestAt = Date.now()
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function retryFetch(
  url: string,
  options: RequestInit,
  maxAttempts = 3
): Promise<Response> {
  let attempt = 0
  while (true) {
    attempt++
    const resp = await fetch(url, options)

    // Success or client error (not transient) — return immediately
    if (resp.ok || (resp.status >= 400 && resp.status < 500 && resp.status !== 429)) {
      return resp
    }

    // 429 — rate limited
    if (resp.status === 429) {
      return resp // caller handles this
    }

    // 5xx — retry with backoff
    if (attempt >= maxAttempts) return resp
    const backoffMs = Math.min(4000 * Math.pow(2, attempt - 1), 60_000)
    await sleep(backoffMs)
  }
}

export type ZohoClient = {
  get(url: string, params?: Record<string, string | number>): Promise<unknown>
}

export function createZohoClient(token: ZohoToken): ZohoClient {
  // Mutable so we can swap it on 401
  let currentToken = token

  async function get(url: string, params?: Record<string, string | number>): Promise<unknown> {
    await sleepUntilAllowed()

    const fullUrl = params
      ? `${url}?${new URLSearchParams(
          Object.fromEntries(
            Object.entries(params).map(([k, v]) => [k, String(v)])
          )
        ).toString()}`
      : url

    let resp = await retryFetch(fullUrl, {
      headers: { Authorization: zohoAuthHeader(currentToken) },
    })

    // 401: token expired mid-run — refresh once and retry
    if (resp.status === 401) {
      currentToken = await getZohoAccessToken()
      await sleepUntilAllowed()
      resp = await retryFetch(fullUrl, {
        headers: { Authorization: zohoAuthHeader(currentToken) },
      })
    }

    // 429: rate limited
    if (resp.status === 429) {
      const retryAfter = parseInt(resp.headers.get("Retry-After") ?? "60", 10)
      throw new ZohoRateLimitedError(Math.max(retryAfter, 60))
    }

    if (!resp.ok) {
      const text = await resp.text().catch(() => "")
      // Check Zoho's own rate limit code (code=44)
      try {
        const j = JSON.parse(text)
        if (j.code === 44) throw new ZohoRateLimitedError(60)
      } catch (e) {
        if (e instanceof ZohoRateLimitedError) throw e
      }
      throw new ZohoApiError(resp.status, text)
    }

    return resp.json()
  }

  return { get }
}

/** Convenience: sleep between pages as configured */
export function pageSleep(): Promise<void> {
  return sleep(zohoConfig.pageSleepMs)
}
