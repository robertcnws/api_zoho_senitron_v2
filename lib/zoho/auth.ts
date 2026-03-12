/**
 * Zoho OAuth token management.
 *
 * In the old Django backend, access tokens were cached in Redis to share them
 * across Celery workers. Vercel functions are stateless, so we fetch a fresh
 * token at the start of each sync invocation. One HTTP call per cron run is
 * negligible compared to the many API calls that follow.
 *
 * The access token is valid for ~3600 seconds. Within a single sync run we
 * pass it around in memory — no cross-invocation caching needed.
 */

import { zohoConfig } from "./config"

export type ZohoToken = {
  accessToken: string
  /** Unix timestamp (ms) when this token expires */
  expiresAt: number
}

/**
 * Fetches a new access token from Zoho using the stored refresh token.
 * Throws if the token exchange fails.
 */
export async function getZohoAccessToken(): Promise<ZohoToken> {
  const body = new URLSearchParams({
    client_id: zohoConfig.clientId,
    client_secret: zohoConfig.clientSecret,
    refresh_token: zohoConfig.refreshToken,
    grant_type: "refresh_token",
  })

  const resp = await fetch(zohoConfig.urls.token, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  })

  if (!resp.ok) {
    const text = await resp.text().catch(() => "")
    throw new Error(`Zoho token refresh failed (${resp.status}): ${text}`)
  }

  const data = await resp.json() as {
    access_token?: string
    expires_in?: number
    error?: string
  }

  if (!data.access_token) {
    throw new Error(`Zoho token response missing access_token: ${JSON.stringify(data)}`)
  }

  const expiresIn = data.expires_in ?? 3600
  // Subtract 60s buffer so we refresh before the token actually expires
  const expiresAt = Date.now() + (expiresIn - 60) * 1000

  return { accessToken: data.access_token, expiresAt }
}

/** Returns the Authorization header value for a Zoho API request. */
export function zohoAuthHeader(token: ZohoToken): string {
  return `Zoho-oauthtoken ${token.accessToken}`
}
