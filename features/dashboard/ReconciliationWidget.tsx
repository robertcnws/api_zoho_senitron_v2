import type { ReconciliationStats } from "@/lib/data/dashboard"

/**
 * Inventory reconciliation widget.
 *
 * Replaces the old shipment-specific radial gauge pair while Zoho shipment
 * tables remain empty. Labels mirror the old dashboard:
 *   "SKUs To Reconcile" (yellow) ← old "SKUs To reconcile"
 *   "SKUs Excess"        (red)   ← old "SKUs Losts"
 *
 * Data is live from the Zoho↔Senitron join, not from the stale snapshot table.
 */

type GaugeProps = {
  count: number
  total: number
  label: string
  color: "yellow" | "red" | "green" | "gray"
}

const ringColors: Record<GaugeProps["color"], { track: string; fill: string; text: string }> = {
  yellow: { track: "text-yellow-100", fill: "text-yellow-500", text: "text-yellow-700" },
  red: { track: "text-red-100", fill: "text-red-500", text: "text-red-700" },
  green: { track: "text-green-100", fill: "text-green-600", text: "text-green-700" },
  gray: { track: "text-gray-100", fill: "text-gray-400", text: "text-gray-600" },
}

function RadialGauge({ count, total, label, color }: GaugeProps) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0
  const r = 28
  const circ = 2 * Math.PI * r
  const offset = circ - (pct / 100) * circ
  const c = ringColors[color]

  return (
    <div
      className="flex-1 flex items-center gap-4 px-4 py-5"
    >
      <svg width="64" height="64" viewBox="0 0 64 64" className="flex-shrink-0 -rotate-90">
        {/* Track */}
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          strokeWidth="6"
          className={`stroke-current ${c.track}`}
        />
        {/* Fill */}
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          strokeWidth="6"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`stroke-current ${c.fill} transition-all duration-500`}
        />
        {/* Percentage text — rotated back */}
        <text
          x="32"
          y="36"
          textAnchor="middle"
          className={`rotate-90 text-xs font-semibold fill-current ${c.text}`}
          style={{ transform: "rotate(90deg)", transformOrigin: "32px 32px", fontSize: "11px", fontWeight: 600 }}
        >
          {pct}%
        </text>
      </svg>

      <div>
        <p className={`text-2xl font-bold tabular-nums ${c.text}`}>{count.toLocaleString()}</p>
        <p className={`text-sm font-semibold ${c.text}`}>SKUs {label}</p>
      </div>
    </div>
  )
}

export function ReconciliationWidget({ tracked, matched, matchedPct: _matchedPct, missing, excess }: ReconciliationStats) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
      <div className="flex divide-x divide-dashed divide-gray-200">
        <RadialGauge count={missing} total={tracked} label="To Reconcile" color="yellow" />
        <RadialGauge count={excess} total={tracked} label="Excess" color="red" />
      </div>
      {/* Matched summary row */}
      <div className="border-t border-gray-100 px-4 py-2.5 flex items-center justify-between text-xs text-gray-500">
        <span>{matched.toLocaleString()} SKUs matched of {tracked.toLocaleString()} tracked</span>
        <span className="font-semibold text-green-700">{_matchedPct}%</span>
      </div>
    </div>
  )
}
