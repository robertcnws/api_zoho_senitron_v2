import Link from "next/link"
import type { ItemWithSenitron } from "@/lib/data/items"

// ---------------------------------------------------------------------------
// Badge helpers
// ---------------------------------------------------------------------------

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    active: "bg-green-50 text-green-700",
    confirmation_pending: "bg-yellow-50 text-yellow-700",
    inactive: "bg-red-50 text-red-700",
  }
  const labels: Record<string, string> = {
    active: "Active",
    confirmation_pending: "Pending",
    inactive: "Inactive",
  }
  const cls = styles[status] ?? "bg-gray-100 text-gray-600"
  const label = labels[status] ?? status
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${cls}`}>
      {label}
    </span>
  )
}

function DifferenceBadge({ difference }: { difference: number | null }) {
  if (difference === null) {
    return <span className="text-xs text-gray-400">—</span>
  }
  if (difference === 0) {
    return (
      <span className="inline-block px-2 py-0.5 rounded text-xs font-medium bg-green-50 text-green-700">
        Matched
      </span>
    )
  }
  if (difference > 0) {
    return (
      <span className="inline-block px-2 py-0.5 rounded text-xs font-medium bg-yellow-50 text-yellow-700">
        +{difference}
      </span>
    )
  }
  return (
    <span className="inline-block px-2 py-0.5 rounded text-xs font-medium bg-red-50 text-red-700">
      {difference}
    </span>
  )
}

function TrackedBadge({ tracked }: { tracked: boolean }) {
  if (tracked) {
    return (
      <span className="inline-block px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700">
        Tracked
      </span>
    )
  }
  return <span className="text-xs text-gray-400">—</span>
}

// ---------------------------------------------------------------------------
// Row
// ---------------------------------------------------------------------------

export function ItemTableRow({ item }: { item: ItemWithSenitron }) {
  return (
    <tr className="bg-white hover:bg-gray-50 transition-colors">
      {/* SKU */}
      <td className="px-4 py-3 text-xs font-mono text-gray-600 whitespace-nowrap">
        {item.sku ?? <span className="text-gray-300">—</span>}
      </td>

      {/* Name */}
      <td className="px-4 py-3">
        <Link
          href={`/dashboard/items/${item.item_id}`}
          className="text-sm font-medium text-gray-900 hover:text-blue-600 transition-colors line-clamp-1"
        >
          {item.name}
        </Link>
      </td>

      {/* Status */}
      <td className="px-4 py-3 whitespace-nowrap">
        <StatusBadge status={item.status} />
      </td>

      {/* On Hand (Zoho) */}
      <td className="px-4 py-3 text-sm text-gray-900 tabular-nums text-right whitespace-nowrap">
        {item.stock_on_hand.toLocaleString()}
      </td>

      {/* RFID Count (Senitron) */}
      <td className="px-4 py-3 text-sm tabular-nums text-right whitespace-nowrap">
        {item.senitron_qty !== null ? (
          <span className="text-gray-900">{item.senitron_qty.toLocaleString()}</span>
        ) : (
          <span className="text-gray-400">—</span>
        )}
      </td>

      {/* Difference */}
      <td className="px-4 py-3 text-right whitespace-nowrap">
        <DifferenceBadge difference={item.difference} />
      </td>

      {/* Tracked */}
      <td className="px-4 py-3 whitespace-nowrap">
        <TrackedBadge tracked={item.synced_with_senitron} />
      </td>
    </tr>
  )
}
