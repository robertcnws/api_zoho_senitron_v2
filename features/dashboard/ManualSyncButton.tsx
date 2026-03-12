"use client"

import { useState } from "react"

type Props = {
  isRunning: boolean
  lastSyncTime: string | null
}

function fmtTime(ts: string | null) {
  if (!ts) return null
  return new Date(ts).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

/**
 * "Update from Zoho & Senitron" button.
 *
 * isRunning and lastSyncTime come from the server as initial props.
 * When the sync state changes, SyncStatusBanner's useSyncStatus() hook
 * triggers router.refresh(), which re-renders the page with fresh props —
 * so this button stays accurate without a separate realtime subscription.
 */
export function ManualSyncButton({ isRunning, lastSyncTime }: Props) {
  const [isFetching, setIsFetching] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const busy = isRunning || isFetching

  async function handleClick() {
    if (busy) return
    setIsFetching(true)
    setError(null)
    try {
      const res = await fetch("/api/sync/trigger", { method: "POST" })
      if (!res.ok) {
        let message = `Sync trigger failed (${res.status})`
        try {
          const body = await res.json() as { error?: string }
          if (body.error) message = body.error
        } catch {
          // body wasn't JSON — keep the status-based message
        }
        setError(message)
      }
    } catch (err) {
      // Network-level failure (offline, DNS, etc.)
      setError(err instanceof Error ? err.message : "Network error — could not reach the server")
    } finally {
      setIsFetching(false)
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={handleClick}
          disabled={busy}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border transition-colors ${
            busy
              ? "border-yellow-300 bg-yellow-50 text-yellow-600 cursor-not-allowed opacity-70"
              : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 cursor-pointer"
          }`}
        >
          {/* Refresh icon */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          {busy ? "Update in progress…" : "Update from Zoho & Senitron"}
        </button>

        {lastSyncTime && (
          <span className="inline-flex items-center px-2 py-1 text-xs border border-gray-200 rounded bg-blue-50 text-blue-700">
            Last update: <strong className="ml-1">{fmtTime(lastSyncTime)}</strong>
          </span>
        )}
      </div>

      {error && (
        <p className="text-xs text-red-600 max-w-sm leading-snug">{error}</p>
      )}
    </div>
  )
}
