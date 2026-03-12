"use client"

/**
 * "Items Totals" progress bar card — equivalent to old BookingBooked.
 * Two bars: Received Items (green) and Shipped Items (red).
 * Each bar is clickable when an onClick handler is provided, opening
 * ItemsSummaryModal to show which SKUs had that activity on the selected date.
 */

type Props = {
  received: number
  shipped: number
  onReceivedClick?: () => void
  onShippedClick?: () => void
}

function Bar({
  label,
  count,
  total,
  color,
  onClick,
}: {
  label: string
  count: number
  total: number
  color: "green" | "red"
  onClick?: () => void
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0

  const barClass =
    color === "green"
      ? "bg-gradient-to-r from-green-400 to-green-600"
      : "bg-gradient-to-r from-red-400 to-red-600"

  return (
    <li
      className={onClick ? "cursor-pointer group" : ""}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") onClick() } : undefined}
    >
      <div className="flex items-center justify-between mb-1">
        <span className={`text-xs font-semibold uppercase tracking-wide ${onClick ? "group-hover:text-gray-700" : ""} text-gray-500`}>
          {label}
        </span>
        <span className="text-sm font-semibold text-gray-900 tabular-nums">
          {count.toLocaleString()}
        </span>
      </div>
      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${barClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </li>
  )
}

export function ItemsTotalsWidget({ received, shipped, onReceivedClick, onShippedClick }: Props) {
  const total = received + shipped

  return (
    <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
      <p className="text-sm font-semibold text-gray-900 mb-4">Items Totals</p>
      <ul className="space-y-4">
        <Bar label="Received Items" count={received} total={total} color="green" onClick={onReceivedClick} />
        <Bar label="Shipped Items" count={shipped} total={total} color="red" onClick={onShippedClick} />
      </ul>
    </div>
  )
}
