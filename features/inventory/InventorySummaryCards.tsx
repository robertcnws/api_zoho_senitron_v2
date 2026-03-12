"use client"

import { useInventoryUpdates } from "@/features/realtime/useInventoryUpdates"

type Props = {
  total: number
  active: number
  syncedWithSenitron: number
  inactive: number
  totalSenitronItems: number
  totalAssets: number
}

/**
 * Renders inventory summary stat cards.
 * Holds the Supabase Realtime subscription for api_zoho_zohoinventoryitem.
 * When inventory rows change (e.g. during a sync run), triggers a single
 * debounced router.refresh() so the server re-computes the counts.
 *
 * Initial values come from the Server Component as props — no loading state.
 */
export function InventorySummaryCards({
  total,
  active,
  syncedWithSenitron,
  inactive,
  totalSenitronItems,
  totalAssets,
}: Props) {
  useInventoryUpdates()

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Zoho Items" value={total} />
        <StatCard label="Active Items" value={active} />
        <StatCard label="Synced with Senitron" value={syncedWithSenitron} />
        <StatCard label="Inactive Items" value={inactive} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <StatCard label="Senitron Items" value={totalSenitronItems} />
        <StatCard label="Senitron Assets (RFID tags)" value={totalAssets} />
      </div>
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className="text-2xl font-semibold text-gray-900 tabular-nums">
        {value.toLocaleString()}
      </p>
    </div>
  )
}
