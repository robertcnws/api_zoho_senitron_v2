"use client"

/**
 * Items summary modal — equivalent to old ModalListItemsSerials.
 *
 * Opened by clicking the Received Items or Shipped Items bars in ItemsTotalsWidget.
 * Shows all SKUs that had received (or shipped) activity on the selected date.
 * Each row has a "See details" button that opens SerialDetailModal.
 */

import type { DailyItemActivity } from "@/lib/data/dashboard"

type Props = {
  open: boolean
  onClose: () => void
  mode: "received" | "shipped"
  items: DailyItemActivity[]
  lastLogTime: string | null
  onDetailsClick: (item: DailyItemActivity) => void
}

function fmtDate(ts: string) {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

export function ItemsSummaryModal({
  open,
  onClose,
  mode,
  items,
  lastLogTime,
  onDetailsClick,
}: Props) {
  if (!open) return null

  const filtered =
    mode === "received"
      ? items.filter((i) => i.received > 0)
      : items.filter((i) => i.shipped > 0)

  const title = mode === "received" ? "Items Received" : "Items Shipped"
  const subheader =
    filtered.length > 0
      ? `${filtered.length} SKU${filtered.length !== 1 ? "s" : ""}${lastLogTime ? ` with last changes at ${fmtDate(lastLogTime)}` : ""}`
      : "No items for this selection"

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-100 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
            <p className="text-xs text-gray-500 mt-0.5">{subheader}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 flex-shrink-0"
            aria-label="Close"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-gray-400">
              No activity recorded for this date.
            </p>
          ) : (
            <div className="px-5 divide-y divide-gray-100">
              {filtered.map((item) => (
                <div
                  key={item.item_number}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {item.sku ?? item.name}
                    </p>
                    {item.sku && (
                      <p className="text-xs text-gray-500 truncate">{item.name}</p>
                    )}
                    <div className="mt-1 flex gap-3 text-xs">
                      {item.received > 0 && (
                        <span className="text-green-700">
                          ↑ <strong>{item.received}</strong> Received
                        </span>
                      )}
                      {item.shipped > 0 && (
                        <span className="text-red-700">
                          ↓ <strong>{item.shipped}</strong> Shipped
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      onClose()
                      onDetailsClick(item)
                    }}
                    className="text-xs text-blue-600 hover:text-blue-800 flex-shrink-0 font-medium"
                  >
                    See details
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
