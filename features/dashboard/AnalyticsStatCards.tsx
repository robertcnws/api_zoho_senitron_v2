"use client"

/**
 * Four summary stat cards for the analytics overview.
 *
 * Mirrors old AnalyticsWidgetSummary cards:
 *   SKU Tracked · SKU Matched 100% · SKU Missing Items · SKU Excess Items
 *
 * Simplified (no sparkline): shows count + sub-stats (On Hand / RFID Count).
 */

import type { AnalyticsPageData } from "@/lib/data/dashboard"

type CardProps = {
  title: string
  count: number
  color: "blue" | "green" | "yellow" | "red"
  subA?: { label: string; value: number }
  subB?: { label: string; value: number }
  onClick?: () => void
}

const colors: Record<CardProps["color"], { bg: string; border: string; text: string; sub: string }> = {
  blue:   { bg: "bg-blue-50",   border: "border-blue-100",   text: "text-blue-700",   sub: "text-blue-500"  },
  green:  { bg: "bg-green-50",  border: "border-green-100",  text: "text-green-700",  sub: "text-green-500" },
  yellow: { bg: "bg-yellow-50", border: "border-yellow-100", text: "text-yellow-700", sub: "text-yellow-600" },
  red:    { bg: "bg-red-50",    border: "border-red-100",    text: "text-red-700",    sub: "text-red-500"   },
}

function StatCard({ title, count, color, subA, subB, onClick }: CardProps) {
  const c = colors[color]
  return (
    <div
      className={`rounded-xl border ${c.border} ${c.bg} px-3 py-3 sm:px-5 sm:py-4 flex flex-col gap-1 ${onClick ? "cursor-pointer hover:shadow-sm transition-shadow" : ""}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") onClick() } : undefined}
    >
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{title}</p>
      <p className={`text-2xl sm:text-3xl font-bold tabular-nums ${c.text}`}>{count.toLocaleString()}</p>
      {(subA || subB) && (
        <div className={`text-xs ${c.sub} mt-1 space-y-0.5`}>
          {subA && <p>RFID Count: <strong>{subA.value.toLocaleString()}</strong></p>}
          {subB && <p>Qty On Hand: <strong>{subB.value.toLocaleString()}</strong></p>}
        </div>
      )}
    </div>
  )
}

type Props = Pick<
  AnalyticsPageData,
  | "tracked" | "matched" | "missing" | "excess"
  | "trackedRfid" | "trackedOnHand"
  | "matchedRfid" | "matchedOnHand"
  | "missingRfid" | "missingOnHand"
  | "excessRfid"  | "excessOnHand"
> & {
  onTrackedClick?: () => void
  onMatchedClick?: () => void
  onMissingClick?: () => void
  onExcessClick?: () => void
}

export function AnalyticsStatCards({
  tracked, matched, missing, excess,
  trackedRfid, trackedOnHand,
  matchedRfid, matchedOnHand,
  missingRfid, missingOnHand,
  excessRfid,  excessOnHand,
  onTrackedClick, onMatchedClick, onMissingClick, onExcessClick,
}: Props) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        title="SKU Tracked"
        count={tracked}
        color="blue"
        subA={{ label: "RFID Count",  value: trackedRfid }}
        subB={{ label: "Qty On Hand", value: trackedOnHand }}
        onClick={onTrackedClick}
      />
      <StatCard
        title="SKU Matched 100%"
        count={matched}
        color="green"
        subA={{ label: "RFID Count",  value: matchedRfid }}
        subB={{ label: "Qty On Hand", value: matchedOnHand }}
        onClick={onMatchedClick}
      />
      <StatCard
        title="SKU Missing Items"
        count={missing}
        color="yellow"
        subA={{ label: "RFID Count",  value: missingRfid }}
        subB={{ label: "Qty On Hand", value: missingOnHand }}
        onClick={onMissingClick}
      />
      <StatCard
        title="SKU Excess Items"
        count={excess}
        color="red"
        subA={{ label: "RFID Count",  value: excessRfid }}
        subB={{ label: "Qty On Hand", value: excessOnHand }}
        onClick={onExcessClick}
      />
    </div>
  )
}
