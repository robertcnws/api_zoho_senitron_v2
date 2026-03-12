"use client"

/**
 * Searchable serial table — equivalent to old ItemListShippedLogsTotalsTable.
 *
 * Shows one row per SKU: SKU · Name · Received · Removed · Killed.
 * Expandable rows fetch /api/items/[item_number]/logs?date= and display
 * the actual serial numbers per status as sorted monospace lists.
 * Search filters by SKU or item name.
 */

import { useState, useEffect, Fragment } from "react"
import type { DailyItemActivity } from "@/lib/data/dashboard"

type SerialData = {
  liveSerials: string[]
  removedSerials: string[]
  killedSerials: string[]
}

// ---------------------------------------------------------------------------
// Expanded serial row (fetches on mount)
// ---------------------------------------------------------------------------

function ExpandedSerials({
  item_number,
  date,
}: {
  item_number: string
  date: string
}) {
  const [state, setState] = useState<{
    loading: boolean
    data: SerialData | null
    error: string | null
  }>({ loading: true, data: null, error: null })

  useEffect(() => {
    fetch(`/api/items/${encodeURIComponent(item_number)}/logs?date=${date}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.error) throw new Error(json.error)
        setState({ loading: false, data: json, error: null })
      })
      .catch((e: Error) => setState({ loading: false, data: null, error: e.message }))
  }, [item_number, date])

  if (state.loading) {
    return (
      <tr>
        <td colSpan={5} className="px-4 py-3 text-xs text-gray-400 bg-gray-50">
          Loading serials…
        </td>
      </tr>
    )
  }

  if (state.error) {
    return (
      <tr>
        <td colSpan={5} className="px-4 py-3 text-xs text-red-500 bg-gray-50">
          {state.error}
        </td>
      </tr>
    )
  }

  const { liveSerials, removedSerials, killedSerials } = state.data!

  return (
    <tr>
      <td colSpan={5} className="bg-gray-50 border-b border-gray-200">
        <div className="px-4 py-3 grid grid-cols-3 gap-4 text-xs">
          <div>
            <p className="font-semibold text-green-700 mb-1">
              Received ({liveSerials.length})
            </p>
            {liveSerials.length > 0 ? (
              <pre className="font-mono text-green-700 whitespace-pre-wrap leading-relaxed">
                {liveSerials.join("\n")}
              </pre>
            ) : (
              <span className="text-gray-400">—</span>
            )}
          </div>
          <div>
            <p className="font-semibold text-red-700 mb-1">
              Removed ({removedSerials.length})
            </p>
            {removedSerials.length > 0 ? (
              <pre className="font-mono text-red-700 whitespace-pre-wrap leading-relaxed">
                {removedSerials.join("\n")}
              </pre>
            ) : (
              <span className="text-gray-400">—</span>
            )}
          </div>
          <div>
            <p className="font-semibold text-amber-700 mb-1">
              Killed ({killedSerials.length})
            </p>
            {killedSerials.length > 0 ? (
              <pre className="font-mono text-amber-700 whitespace-pre-wrap leading-relaxed">
                {killedSerials.join("\n")}
              </pre>
            ) : (
              <span className="text-gray-400">—</span>
            )}
          </div>
        </div>
      </td>
    </tr>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

type Props = {
  items: DailyItemActivity[]
  date: string
}

export function DailyActivityTable({ items, date }: Props) {
  const [search, setSearch] = useState("")
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  const filtered = items.filter((item) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (item.sku ?? "").toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q)
    )
  })

  function toggleRow(item_number: string) {
    setExpandedRows((prev) => {
      const next = new Set(prev)
      if (next.has(item_number)) next.delete(item_number)
      else next.add(item_number)
      return next
    })
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white flex flex-col">
      {/* Header + search */}
      <div className="px-5 py-4 border-b border-gray-100">
        <h2 className="text-sm font-semibold text-gray-900">Details — Items Received/Shipped</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Serial numbers by SKU for {date}
        </p>
      </div>

      <div className="px-4 py-2 border-b border-gray-100">
        <div className="relative">
          <svg
            className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z"
            />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by SKU or name…"
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-400"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-auto flex-1" style={{ maxHeight: 480 }}>
        {filtered.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-gray-400">
            {items.length === 0
              ? "No RFID activity for this date."
              : "No items match your search."}
          </p>
        ) : (
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-gray-50 text-gray-500 uppercase tracking-wide">
              <tr>
                <th className="px-4 py-2 text-left font-semibold">SKU</th>
                <th className="px-4 py-2 text-center font-semibold text-green-700">Received</th>
                <th className="px-4 py-2 text-center font-semibold text-red-700">Removed</th>
                <th className="px-4 py-2 text-center font-semibold text-amber-700">Killed</th>
                <th className="px-4 py-2 w-8" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((item) => {
                const isExpanded = expandedRows.has(item.item_number)
                return (
                  <Fragment key={item.item_number}>
                    <tr
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() => toggleRow(item.item_number)}
                    >
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-gray-900 truncate max-w-[140px]">
                          {item.sku ?? item.name}
                        </p>
                        {item.sku && (
                          <p className="text-gray-400 truncate max-w-[140px]">{item.name}</p>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-center text-green-700 font-semibold tabular-nums">
                        {item.received > 0 ? item.received : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-center text-red-700 font-semibold tabular-nums">
                        {item.removed > 0 ? item.removed : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-center text-amber-700 font-semibold tabular-nums">
                        {item.killed > 0 ? item.killed : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right text-gray-400">
                        <svg
                          className={`h-3.5 w-3.5 inline transition-transform ${isExpanded ? "rotate-180" : ""}`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2.5}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                        </svg>
                      </td>
                    </tr>
                    {isExpanded && (
                      <ExpandedSerials
                        item_number={item.item_number}
                        date={date}
                      />
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
