"use client"

/**
 * Per-SKU serial detail modal — equivalent to old ModalItemSerialsDetails.
 *
 * Opened from "See details" in DailyActivitySection or ItemsSummaryModal.
 * Fetches /api/items/[item_number]/logs?date=YYYY-MM-DD and shows:
 *   Date | Received (Serials) | Removed (Serials) | Killed (Serials)
 * as sorted monospace lists — matching old liveLogsSet / removedLogsSet / killedLogsSet display.
 */

import { useEffect, useState } from "react"
import type { DailyItemActivity } from "@/lib/data/dashboard"

type SerialData = {
  liveSerials: string[]
  removedSerials: string[]
  killedSerials: string[]
}

type Props = {
  open: boolean
  onClose: () => void
  item: DailyItemActivity | null
  date: string
}

export function SerialDetailModal({ open, onClose, item, date }: Props) {
  const [state, setState] = useState<{
    loading: boolean
    data: SerialData | null
    error: string | null
  }>({ loading: false, data: null, error: null })

  useEffect(() => {
    if (!open || !item) return
    setState({ loading: true, data: null, error: null })
    fetch(`/api/items/${encodeURIComponent(item.item_number)}/logs?date=${date}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.error) throw new Error(json.error)
        setState({ loading: false, data: json, error: null })
      })
      .catch((e: Error) => setState({ loading: false, data: null, error: e.message }))
  }, [open, item, date])

  if (!open || !item) return null

  const title = item.sku ?? item.name
  const subtitle = item.sku ? item.name : null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-gray-900">{title}</h2>
            {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
            <p className="text-xs text-gray-400 mt-0.5">Date: {date}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 flex-shrink-0 mt-0.5"
            aria-label="Close"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto px-6 py-4">
          {state.loading && (
            <p className="text-sm text-gray-400 text-center py-10">Loading serials…</p>
          )}
          {state.error && (
            <p className="text-sm text-red-500 text-center py-10">{state.error}</p>
          )}
          {state.data && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-left uppercase tracking-wide">
                    <th className="px-3 py-2 border border-gray-200 text-gray-500 w-28">Date</th>
                    <th className="px-3 py-2 border border-gray-200 text-green-700">
                      Received ({state.data.liveSerials.length})
                    </th>
                    <th className="px-3 py-2 border border-gray-200 text-red-700">
                      Removed ({state.data.removedSerials.length})
                    </th>
                    <th className="px-3 py-2 border border-gray-200 text-amber-700">
                      Killed ({state.data.killedSerials.length})
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="align-top">
                    <td className="px-3 py-2 border border-gray-200 text-gray-500">{date}</td>
                    <td className="px-3 py-2 border border-gray-200">
                      <pre className="font-mono text-green-700 whitespace-pre-wrap leading-relaxed">
                        {state.data.liveSerials.join("\n") || "—"}
                      </pre>
                    </td>
                    <td className="px-3 py-2 border border-gray-200">
                      <pre className="font-mono text-red-700 whitespace-pre-wrap leading-relaxed">
                        {state.data.removedSerials.join("\n") || "—"}
                      </pre>
                    </td>
                    <td className="px-3 py-2 border border-gray-200">
                      <pre className="font-mono text-amber-700 whitespace-pre-wrap leading-relaxed">
                        {state.data.killedSerials.join("\n") || "—"}
                      </pre>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
