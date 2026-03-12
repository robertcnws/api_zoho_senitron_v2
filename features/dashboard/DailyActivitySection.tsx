"use client"

/**
 * "Items Received/Shipped" scrollable card — equivalent to old ItemListShippedLogsTotals.
 *
 * Each SKU row shows deduplicated received/shipped counts and a "See details"
 * button that opens SerialDetailModal for that SKU's raw serial lists.
 */

import type { DailyItemActivity } from "@/lib/data/dashboard"

type Props = {
  items: DailyItemActivity[]
  lastLogTime: string | null
  onDetailsClick?: (item: DailyItemActivity) => void
}

function fmtDate(ts: string) {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function ItemRow({
  item,
  onDetailsClick,
}: {
  item: DailyItemActivity
  onDetailsClick?: (item: DailyItemActivity) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-b border-gray-100 last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">
          {item.sku ?? item.name}
        </p>
        {item.sku && (
          <p className="text-xs text-gray-500 truncate">{item.name}</p>
        )}

        <div className="mt-1.5 space-y-0.5">
          {item.received > 0 && (
            <div className="flex items-center gap-1 text-green-700 text-xs">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
              </svg>
              <span><strong>{item.received}</strong> Received</span>
            </div>
          )}
          {item.shipped > 0 && (
            <div className="flex items-center gap-1 text-red-700 text-xs">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
              </svg>
              <span>
                <strong>{item.shipped}</strong> Shipped{" "}
                <span className="text-gray-500">
                  ( Removed: <strong>{item.removed}</strong>, Kill: <strong>{item.killed}</strong> )
                </span>
              </span>
            </div>
          )}
        </div>
      </div>

      {onDetailsClick && (
        <button
          onClick={() => onDetailsClick(item)}
          className="text-xs text-blue-600 hover:text-blue-800 flex-shrink-0 font-medium mt-0.5"
        >
          See details
        </button>
      )}
    </div>
  )
}

export function DailyActivitySection({ items, lastLogTime, onDetailsClick }: Props) {
  const subheader =
    items.length > 0
      ? `${items.length} SKU${items.length !== 1 ? "s" : ""} with last changes at ${lastLogTime ? fmtDate(lastLogTime) : "—"}`
      : "No RFID activity for this date"

  return (
    <div className="rounded-lg border border-gray-200 bg-white">
      <div className="px-5 py-4 border-b border-gray-100">
        <h2 className="text-sm font-semibold text-gray-900">Items Received/Shipped</h2>
        <p className="text-xs text-gray-500 mt-0.5">{subheader}</p>
      </div>

      {items.length > 0 ? (
        <div className="overflow-y-auto" style={{ maxHeight: 430 }}>
          <div className="px-5">
            {items.map((item) => (
              <ItemRow key={item.item_number} item={item} onDetailsClick={onDetailsClick} />
            ))}
          </div>
        </div>
      ) : (
        <div className="px-5 py-12 text-center text-sm text-gray-400">
          No RFID status transitions recorded for this date.
        </div>
      )}
    </div>
  )
}
