"use client"

/**
 * TrackedInventoryTable — full port of old_frontend ItemListShortView.
 *
 * Tabs (preserving old_frontend's confusing value/label split):
 *   synced       → "SKU Tracked"          green   → synced_with_senitron
 *   matched_100  → "SKU Matched 100%"     blue    → difference === 0 && synced
 *   excess_items → "SKU with missing items" yellow → difference < 0 && synced
 *   missing_items→ "SKU with excess items"  red    → difference > 0 && synced
 *
 * Search: name | sku | item_id | stock_on_hand (string match, same as old applyFilter)
 *
 * Row expand: fetches /api/items/[item_id]/assets on first open,
 *   shows Antenna / Serial / Last Zone / Info / Last Seen columns.
 *   "No items" badge when senitron_tags_count === 0.
 *
 * Pagination: 25 / 50 / 100 rows per page selector.
 */

import { Fragment, useState, useCallback, useRef } from "react"
import Link from "next/link"
import type { ItemWithSenitron } from "@/lib/data/items"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Tab = "synced" | "matched_100" | "excess_items" | "missing_items"

type Asset = {
  id: number
  serial_number: string
  last_seen_antenna: string
  last_zone: string
  text3: string
  last_seen: string | null
  updated_at: string
}

// ---------------------------------------------------------------------------
// Filter logic (mirrors old applyFilter exactly)
// ---------------------------------------------------------------------------

function applyFilter(items: ItemWithSenitron[], tab: Tab, search: string): ItemWithSenitron[] {
  let out = items

  // Tab filter
  if (tab === "synced") {
    out = out.filter((i) => i.synced_with_senitron)
  } else if (tab === "matched_100") {
    out = out.filter((i) => i.synced_with_senitron && i.difference === 0)
  } else if (tab === "excess_items") {
    // Old: stockOnHand - quantity > 0 → zoho > senitron → difference < 0
    out = out.filter((i) => i.synced_with_senitron && i.difference !== null && i.difference < 0)
  } else if (tab === "missing_items") {
    // Old: stockOnHand - quantity < 0 → senitron > zoho → difference > 0
    out = out.filter((i) => i.synced_with_senitron && i.difference !== null && i.difference > 0)
  }

  // Search
  if (search) {
    const q = search.toLowerCase()
    out = out.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        (i.sku ?? "").toLowerCase().includes(q) ||
        i.item_id.toLowerCase().includes(q) ||
        i.stock_on_hand.toString().includes(q)
    )
  }

  return out
}

// ---------------------------------------------------------------------------
// Tab badge counts (computed from full unfiltered list)
// ---------------------------------------------------------------------------

function tabCounts(items: ItemWithSenitron[]) {
  return {
    synced: items.filter((i) => i.synced_with_senitron).length,
    matched_100: items.filter((i) => i.synced_with_senitron && i.difference === 0).length,
    excess_items: items.filter(
      (i) => i.synced_with_senitron && i.difference !== null && i.difference < 0
    ).length,
    missing_items: items.filter(
      (i) => i.synced_with_senitron && i.difference !== null && i.difference > 0
    ).length,
  }
}

// ---------------------------------------------------------------------------
// Small shared badge helpers
// ---------------------------------------------------------------------------

function DiffBadge({ diff }: { diff: number | null }) {
  if (diff === null) return <span className="text-gray-400 text-xs">—</span>
  const cls =
    diff === 0
      ? "bg-green-100 text-green-700"
      : diff > 0
      ? "bg-yellow-100 text-yellow-700"
      : "bg-red-100 text-red-600"
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold tabular-nums ${cls}`}>
      {diff > 0 ? `+${diff}` : diff}
    </span>
  )
}

function TrackedBadge({ tracked }: { tracked: boolean }) {
  return tracked ? (
    <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-700">
      Yes
    </span>
  ) : (
    <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold bg-red-100 text-red-600">
      No
    </span>
  )
}

function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "active"
      ? "bg-green-100 text-green-700"
      : status === "inactive"
      ? "bg-red-100 text-red-600"
      : "bg-gray-100 text-gray-600"
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${cls}`}>
      {status}
    </span>
  )
}

function LabelChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-600 mr-1">
      {children}
    </span>
  )
}

// ---------------------------------------------------------------------------
// Tab definitions
// ---------------------------------------------------------------------------

const TABS: { value: Tab; label: string; activeColor: string; badgeColor: string }[] = [
  { value: "synced",        label: "SKU Tracked",             activeColor: "border-green-500 text-green-700",  badgeColor: "bg-green-100 text-green-700"  },
  { value: "matched_100",   label: "SKU Matched 100%",        activeColor: "border-blue-500 text-blue-700",    badgeColor: "bg-blue-100 text-blue-700"    },
  { value: "excess_items",  label: "SKU with missing items",  activeColor: "border-yellow-500 text-yellow-700",badgeColor: "bg-yellow-100 text-yellow-700"},
  { value: "missing_items", label: "SKU with excess items",   activeColor: "border-red-500 text-red-600",      badgeColor: "bg-red-100 text-red-600"      },
]

const PAGE_SIZE_OPTIONS = [25, 50, 100]

// ---------------------------------------------------------------------------
// Expanded asset row
// ---------------------------------------------------------------------------

function AssetRow({ itemId, hasItems }: { itemId: string; hasItems: boolean }) {
  const [assets, setAssets] = useState<Asset[] | null>(null)
  const [loading, setLoading] = useState(false)
  const fetchedRef = useRef(false)

  // Fetch on first render of this expanded row
  if (!fetchedRef.current && hasItems) {
    fetchedRef.current = true
    setLoading(true)
    fetch(`/api/items/${encodeURIComponent(itemId)}/assets`)
      .then((r) => r.json())
      .then((data: Asset[]) => { setAssets(data); setLoading(false) })
      .catch(() => { setAssets([]); setLoading(false) })
  }

  return (
    <tr>
      <td colSpan={8} className="p-0 border-0">
        <div className="bg-gray-50 border-t border-b border-gray-200 px-4 py-3">
          {!hasItems ? (
            <span className="text-xs text-yellow-700 bg-yellow-100 px-2 py-1 rounded font-medium">
              No items
            </span>
          ) : loading ? (
            <span className="text-xs text-gray-500">Loading assets…</span>
          ) : assets && assets.length === 0 ? (
            <span className="text-xs text-yellow-700 bg-yellow-100 px-2 py-1 rounded font-medium">
              No items
            </span>
          ) : (
            <div className="overflow-auto max-h-96">
              <table className="min-w-full text-xs">
                <thead>
                  <tr className="text-left text-gray-500 border-b border-gray-200">
                    <th className="pb-1 pr-4 font-medium">Antenna</th>
                    <th className="pb-1 pr-4 font-medium">Serial</th>
                    <th className="pb-1 pr-4 font-medium">Last Zone</th>
                    <th className="pb-1 pr-4 font-medium">Info</th>
                    <th className="pb-1 font-medium">Last Seen</th>
                  </tr>
                </thead>
                <tbody>
                  {(assets ?? []).map((a) => (
                    <tr key={a.id} className="border-t border-gray-100">
                      <td className="py-1.5 pr-4">
                        <LabelChip>Antenna</LabelChip>
                        {a.last_seen_antenna}
                      </td>
                      <td className="py-1.5 pr-4">
                        <LabelChip>Serial</LabelChip>
                        {a.serial_number}
                      </td>
                      <td className="py-1.5 pr-4">
                        <LabelChip>Last Zone</LabelChip>
                        {a.last_zone}
                      </td>
                      <td className="py-1.5 pr-4">
                        <LabelChip>Info</LabelChip>
                        {a.text3}
                      </td>
                      <td className="py-1.5">
                        <LabelChip>Last Seen</LabelChip>
                        {a.last_seen
                          ? new Date(a.last_seen).toLocaleString()
                          : `Updated: ${new Date(a.updated_at).toLocaleString()}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </td>
    </tr>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

type Props = {
  items: ItemWithSenitron[]
}

export function TrackedInventoryTable({ items }: Props) {
  const [tab, setTab]         = useState<Tab>("synced")
  const [search, setSearch]   = useState("")
  const [page, setPage]       = useState(0)
  const [pageSize, setPageSize] = useState(50)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  const counts = tabCounts(items)
  const filtered = applyFilter(items, tab, search)
  const totalPages = Math.ceil(filtered.length / pageSize)
  const pageItems = filtered.slice(page * pageSize, page * pageSize + pageSize)

  const handleTabChange = useCallback((t: Tab) => {
    setTab(t)
    setPage(0)
    setExpanded(new Set())
  }, [])

  const handleSearch = useCallback((v: string) => {
    setSearch(v)
    setPage(0)
  }, [])

  const toggleExpand = useCallback((itemId: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(itemId)) next.delete(itemId)
      else next.add(itemId)
      return next
    })
  }, [])

  return (
    <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-100">
        <h2 className="text-base font-semibold text-gray-900">Tracked Inventory SKUs</h2>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 bg-gray-50 overflow-x-auto">
        {TABS.map((t) => {
          const active = tab === t.value
          return (
            <button
              key={t.value}
              onClick={() => handleTabChange(t.value)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                active
                  ? `${t.activeColor} bg-white`
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {t.label}
              <span className={`px-1.5 py-0.5 rounded text-[11px] font-semibold ${active ? t.badgeColor : "bg-gray-100 text-gray-500"}`}>
                {counts[t.value]}
              </span>
            </button>
          )
        })}
      </div>

      {/* Search */}
      <div className="px-4 py-3 border-b border-gray-100">
        <input
          type="text"
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search by name, SKU, item ID or quantity…"
          className="w-full sm:max-w-sm px-3 py-2 text-sm border border-gray-200 rounded-md placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-300"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
            <tr>
              <th className="px-4 py-2.5 text-left font-medium text-gray-500 whitespace-nowrap">SKU</th>
              <th className="px-4 py-2.5 text-left font-medium text-gray-500">Name</th>
              <th className="px-4 py-2.5 text-left font-medium text-gray-500 whitespace-nowrap">Status</th>
              <th className="px-4 py-2.5 text-right font-medium text-gray-500 whitespace-nowrap">On Hand</th>
              <th className="px-4 py-2.5 text-right font-medium text-gray-500 whitespace-nowrap">RFID Count</th>
              <th className="px-4 py-2.5 text-right font-medium text-gray-500 whitespace-nowrap">Difference</th>
              <th className="px-4 py-2.5 text-center font-medium text-gray-500 whitespace-nowrap">Tracked</th>
              <th className="px-4 py-2.5 text-right font-medium text-gray-500 whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody>
            {pageItems.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-sm text-gray-400">
                  No items found
                </td>
              </tr>
            ) : (
              pageItems.map((item) => {
                const isExpanded = expanded.has(item.item_id)
                const hasItems = (item.senitron_tags_count ?? 0) > 0

                return (
                  <Fragment key={item.item_id}>
                    <tr
                      className="border-t border-gray-100 hover:bg-gray-50 cursor-pointer"
                    >
                      <td
                        className="px-4 py-2.5 font-mono text-xs text-gray-700 whitespace-nowrap"
                        onClick={() => toggleExpand(item.item_id)}
                      >
                        {item.sku ?? "—"}
                      </td>
                      <td
                        className="px-4 py-2.5 text-gray-900 max-w-xs truncate"
                        onClick={() => toggleExpand(item.item_id)}
                      >
                        {item.name}
                      </td>
                      <td
                        className="px-4 py-2.5 whitespace-nowrap"
                        onClick={() => toggleExpand(item.item_id)}
                      >
                        <StatusBadge status={item.status} />
                      </td>
                      <td
                        className="px-4 py-2.5 text-right tabular-nums text-gray-700 whitespace-nowrap"
                        onClick={() => toggleExpand(item.item_id)}
                      >
                        {item.stock_on_hand.toLocaleString()}
                      </td>
                      <td
                        className="px-4 py-2.5 text-right tabular-nums text-gray-700 whitespace-nowrap"
                        onClick={() => toggleExpand(item.item_id)}
                      >
                        {item.senitron_qty !== null ? item.senitron_qty.toLocaleString() : "—"}
                      </td>
                      <td
                        className="px-4 py-2.5 text-right whitespace-nowrap"
                        onClick={() => toggleExpand(item.item_id)}
                      >
                        <DiffBadge diff={item.difference} />
                      </td>
                      <td
                        className="px-4 py-2.5 text-center whitespace-nowrap"
                        onClick={() => toggleExpand(item.item_id)}
                      >
                        <TrackedBadge tracked={item.synced_with_senitron} />
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {hasItems ? (
                            <button
                              onClick={() => toggleExpand(item.item_id)}
                              className="p-1 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
                              title={isExpanded ? "Collapse" : "Expand assets"}
                            >
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                {isExpanded
                                  ? <polyline points="18 15 12 9 6 15" />
                                  : <polyline points="6 9 12 15 18 9" />}
                              </svg>
                            </button>
                          ) : (
                            <span className="text-[11px] bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded font-medium">
                              No items
                            </span>
                          )}
                          <Link
                            href={`/dashboard/items/${encodeURIComponent(item.item_id)}`}
                            className="p-1 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
                            title="View item"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          </Link>
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (
                      <AssetRow
                        itemId={item.item_id}
                        hasItems={hasItems}
                      />
                    )}
                  </Fragment>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {filtered.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-gray-100 text-sm text-gray-500">
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline">Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0) }}
              className="border border-gray-200 rounded px-2 py-0.5 text-sm"
            >
              {PAGE_SIZE_OPTIONS.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3">
            <span className="tabular-nums">
              {page * pageSize + 1}–{Math.min((page + 1) * pageSize, filtered.length)} of {filtered.length}
            </span>
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="p-1 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="p-1 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
