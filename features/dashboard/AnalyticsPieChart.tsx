"use client"

/**
 * "SKUs and RFID count match" donut chart.
 *
 * Mirrors old AnalyticsCurrentVisits: items bucketed by per-item match %
 * (100%, 90–99%, 80–89%, 70–79%, 60–69%, 50–59%, <50%).
 *
 * Clicking a segment OR its legend row calls onSegmentClick(sliceIndex)
 * so the parent can open the item-list modal for that bucket.
 */

import type { PieSlice } from "@/lib/data/dashboard"

type Props = {
  slices: PieSlice[]
  total: number
  onSegmentClick?: (sliceIndex: number) => void
}

function donutPath(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const toRad = (d: number) => (d * Math.PI) / 180
  const x1 = cx + r * Math.cos(toRad(startAngle - 90))
  const y1 = cy + r * Math.sin(toRad(startAngle - 90))
  const x2 = cx + r * Math.cos(toRad(endAngle - 90))
  const y2 = cy + r * Math.sin(toRad(endAngle - 90))
  const large = endAngle - startAngle > 180 ? 1 : 0
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}

export function AnalyticsPieChart({ slices, total, onSegmentClick }: Props) {
  const CX = 100
  const CY = 100
  const R_OUTER = 80
  const R_INNER = 52
  const STROKE_W = R_OUTER - R_INNER
  const clickable = !!onSegmentClick

  if (total === 0 || slices.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
        <h2 className="text-sm font-semibold text-gray-900">SKUs and RFID count match</h2>
        <p className="text-xs text-gray-500 mt-0.5">No tracked items found</p>
      </div>
    )
  }

  let cursor = 0
  const segments = slices.map((s, originalIndex) => {
    const sweep = (s.count / total) * 360
    const start = cursor
    cursor += sweep
    return { ...s, startAngle: start, endAngle: cursor, originalIndex }
  })

  return (
    <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
      <div>
        <h2 className="text-sm font-semibold text-gray-900">SKUs and RFID count match</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          {total} tracked items
          {clickable && <span className="ml-1 text-blue-500">· click a segment to view</span>}
        </p>
      </div>

      <div className="flex flex-col items-center gap-4 mt-4">
        <svg
          width={200}
          height={200}
          viewBox="0 0 200 200"
          aria-label="Match distribution donut chart"
        >
          {segments.map((s) => (
            <path
              key={s.originalIndex}
              d={donutPath(CX, CY, R_OUTER - STROKE_W / 2, s.startAngle, s.endAngle)}
              fill="none"
              stroke={s.color}
              strokeWidth={STROKE_W}
              strokeLinecap="butt"
              onClick={clickable ? () => onSegmentClick(s.originalIndex) : undefined}
              className={clickable ? "cursor-pointer hover:opacity-80 transition-opacity" : ""}
              aria-label={`${s.label}: ${s.count} items`}
              role={clickable ? "button" : undefined}
            />
          ))}
          {/* Center label */}
          <text x={CX} y={CY - 6} textAnchor="middle" fontSize={22} fontWeight={700} fill="#1e293b">
            {total}
          </text>
          <text x={CX} y={CY + 12} textAnchor="middle" fontSize={10} fill="#94a3b8">
            tracked
          </text>
        </svg>

        {/* Legend — each row is also clickable */}
        <ul className="w-full space-y-1.5">
          {slices.map((s, i) => (
            <li
              key={s.label}
              onClick={clickable ? () => onSegmentClick(i) : undefined}
              className={`flex items-center justify-between text-xs ${clickable ? "cursor-pointer hover:bg-gray-50 rounded px-1 py-0.5 transition-colors" : ""}`}
            >
              <span className="flex items-center gap-2">
                <span
                  className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ background: s.color }}
                />
                <span className="text-gray-600">{s.label}</span>
              </span>
              <span className="font-semibold tabular-nums text-gray-900">{s.count}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
