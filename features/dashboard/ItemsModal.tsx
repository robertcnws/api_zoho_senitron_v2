"use client"

/**
 * Searchable item-list modal — replaces old ModalSublistItems.
 *
 * Used by both stat card clicks and donut segment clicks on the analytics
 * overview. Shows a filtered subset of ItemWithSenitron rows:
 *   # · SKU · Name · On Hand · RFID Count · Difference · View →
 *
 * Search filters live (client-side) by name, SKU, or item_id.
 * "View →" links to /dashboard/items/[item_id].
 */

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import type { ItemWithSenitron } from "@/lib/data/items"

type Props = {
  open: boolean
  onClose: () => void
  title: string
  items: ItemWithSenitron[]
}

function DiffBadge({ diff }: { diff: number | null }) {
  if (diff === null) return <span className="text-gray-400">—</span>
  const cls =
    diff === 0
      ? "bg-green-100 text-green-700"
      : diff > 0
      ? "bg-yellow-100 text-yellow-700"
      : "bg-red-100 text-red-700"
  return (
    <span className={`inline-block px-1.5 py-0.5 rounded text-xs font-semibold tabular-nums ${cls}`}>
      {diff > 0 ? `+${diff}` : diff}
    </span>
  )
}

export function ItemsModal({ open, onClose, title, items }: Props) {
  const [search, setSearch] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  // Reset search when modal opens; autofocus the input
  useEffect(() => {
    if (open) {
      setSearch("")
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  // Close on Escape
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  if (!open) return null

  const q = search.trim().toLowerCase()
  const filtered = q
    ? items.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          (i.sku ?? "").toLowerCase().includes(q) ||
          i.item_id.toLowerCase().includes(q)
      )
    : items

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      {/* Panel */}
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-4xl flex flex-col max-h-[85vh]">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
            <p className="text-xs text-gray-500 mt-0.5">{filtered.length} of {items.length} items</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded"
            aria-label="Close"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="px-6 py-3 border-b border-gray-100">
          <div className="relative">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              width="14" height="14" viewBox="0 0 16 16" fill="none"
            >
              <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5" />
              <path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, SKU, or item ID…"
              className="w-full pl-8 pr-3 py-2 text-sm rounded-md border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="py-16 text-center text-sm text-gray-400">No items match your search.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 w-10">#</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500">SKU</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500">Name</th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-500">On Hand</th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-500">RFID Count</th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-500">Diff</th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-500 w-16" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, idx) => (
                  <tr
                    key={item.item_id}
                    className="border-b border-gray-50 hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-4 py-2 text-gray-400 tabular-nums">{idx + 1}</td>
                    <td className="px-4 py-2 font-medium text-gray-900">
                      {item.sku ?? <span className="text-gray-400 text-xs">No SKU</span>}
                    </td>
                    <td className="px-4 py-2 text-gray-600 max-w-xs truncate">{item.name}</td>
                    <td className="px-4 py-2 text-right tabular-nums text-gray-700">
                      {item.stock_on_hand.toLocaleString()}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums text-gray-700">
                      {item.senitron_qty !== null ? item.senitron_qty.toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <DiffBadge diff={item.difference} />
                    </td>
                    <td className="px-4 py-2 text-right">
                      <Link
                        href={`/dashboard/items/${item.item_id}`}
                        onClick={onClose}
                        className="text-xs text-blue-600 hover:underline font-medium"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>
    </div>
  )
}
