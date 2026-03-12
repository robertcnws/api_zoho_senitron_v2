"use client"

import { useSyncStatus } from "@/features/realtime/useSyncStatus"

type Props = {
  /** ISO timestamp string from server — null if no sync has run yet */
  lastSyncTime: string | null
  /** Whether a sync job is currently in progress */
  isRunning: boolean
}

/**
 * Displays the last sync time and running state.
 * Subscribes to realtime changes on the sync state tables and triggers a
 * server-side refresh when either table changes, so the banner always shows
 * the latest values without a manual page reload.
 *
 * Receives initial values as props from the Server Component (no flash on load).
 */
export function SyncStatusBanner({ lastSyncTime, isRunning }: Props) {
  useSyncStatus()

  return (
    <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3">
      <span
        className={`h-2 w-2 rounded-full flex-shrink-0 ${
          isRunning ? "bg-yellow-400 animate-pulse" : "bg-green-400"
        }`}
      />
      <p className="text-sm text-gray-600">
        {isRunning ? (
          "Sync in progress…"
        ) : lastSyncTime ? (
          <>
            Last sync:{" "}
            <span className="font-medium text-gray-900">
              {new Date(lastSyncTime).toLocaleString()}
            </span>
          </>
        ) : (
          "No sync recorded yet"
        )}
      </p>
    </div>
  )
}
