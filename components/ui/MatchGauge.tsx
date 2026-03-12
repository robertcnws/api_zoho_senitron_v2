"use client"

/**
 * MatchGauge — analog speedometer-style gauge.
 *
 * Direct port of old_frontend/src/components/chart/gauge-chart.jsx.
 * Visual behavior preserved exactly:
 *   • 280×280 neumorphic circle container
 *   • 270° arc from 7:30 (0%) to 4:30 (100%) through the top
 *   • Three colored zones: red 0–50%, orange 50–80%, green 80–100%
 *   • Tick marks at every 10% with numeric labels
 *   • Animated needle (1s ease-out)
 *   • Center percentage text + "High" / "Weak" / "Bad" status label
 *
 * Prop: percentage (0–100)
 */

import { useState, useEffect } from "react"

type Props = { percentage: number }

const SIZE   = 280
const STROKE = 15
const CENTER = SIZE / 2          // 140
const RADIUS = CENTER - STROKE   // 125

// Converts a gauge percentage (0–100) to an SVG angle in degrees.
// Formula from old gauge-chart.jsx line 67:
//   angle = (pct / 100) * 270 - 225
// At  0%: -225° → lower-left  (7:30)
// At 50%:  -90° → top         (12:00) — actually 135-225=-90° maps to top? let's verify:
//   (50/100)*270 - 225 = 135 - 225 = -90°  → cos(-90°)=0, sin(-90°)=-1 → (center, center-r) = top ✓
// At 100%:  45° → lower-right (4:30)
function pctToAngle(pct: number): number {
  return (pct / 100) * 270 - 225
}

// Cartesian point on the arc circle for a given angle (degrees, SVG frame).
// Values are rounded to 4 decimal places to prevent SSR/client floating-point mismatches.
function pt(angleDeg: number, r: number = RADIUS) {
  const rad = (angleDeg * Math.PI) / 180
  const round = (n: number) => Math.round(n * 1e4) / 1e4
  return {
    x: round(CENTER + r * Math.cos(rad)),
    y: round(CENTER + r * Math.sin(rad)),
  }
}

// SVG arc path between two gauge percentages
function arcPath(startPct: number, endPct: number): string {
  const startAngle = pctToAngle(startPct)
  const endAngle   = pctToAngle(endPct)
  const s = pt(startAngle)
  const e = pt(endAngle)
  const sweep = endAngle - startAngle
  // Large arc flag: old code uses `endAngle - startAngle > 180`
  const large = sweep > 180 ? 1 : 0
  return `M ${s.x} ${s.y} A ${RADIUS} ${RADIUS} 0 ${large} 1 ${e.x} ${e.y}`
}

// Colored arc zones from old_frontend
const ARCS = [
  { start:  0, end:  50, color: "#F44336" },
  { start: 50, end:  80, color: "#FF9800" },
  { start: 80, end: 100, color: "#4CAF50" },
]

// Tick marks at every 10%
const TICK_VALUES = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]

export function MatchGauge({ percentage }: Props) {
  const clamped = Math.max(0, Math.min(100, percentage))

  // Animate needle on mount / percentage change (mirrors old useState/useEffect pattern)
  const [current, setCurrent] = useState(0)
  useEffect(() => {
    setCurrent(clamped)
  }, [clamped])

  const needleAngle = pctToAngle(current)

  const statusColor =
    clamped >= 80 ? "#4CAF50" : clamped >= 50 ? "#FF9800" : "#F44336"
  const statusText  =
    clamped >= 80 ? "High"    : clamped >= 50 ? "Weak"    : "Bad"

  return (
    <div
      style={{
        width:        SIZE,
        height:       SIZE,
        borderRadius: "50%",
        border:       "3px solid #bebebe",
        background:   "linear-gradient(145deg, #ffffff, #e6e6e6)",
        boxShadow:    "10px 10px 20px #bebebe, -10px -10px 20px #ffffff",
        position:     "relative",
        marginTop:    4,
        marginBottom: 8,
      }}
    >
      <svg
        width="100%"
        height={SIZE + 30}
        style={{ marginLeft: -6, marginTop: -4 }}
      >
        {/* Gray track — full circle (same as old <circle> track) */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          stroke="#e6e6e6"
          strokeWidth={STROKE}
          fill="none"
        />

        {/* Colored arc zones */}
        {ARCS.map((arc) => (
          <path
            key={arc.start}
            d={arcPath(arc.start, arc.end)}
            stroke={arc.color}
            strokeWidth={STROKE}
            fill="none"
          />
        ))}

        {/* Tick marks with labels */}
        {TICK_VALUES.map((val) => {
          const angle    = pctToAngle(val)
          const inner    = pt(angle, RADIUS - 10)
          const outer    = pt(angle, RADIUS)
          const label    = pt(angle, RADIUS - 25)
          return (
            <g key={val}>
              <line
                x1={inner.x} y1={inner.y}
                x2={outer.x} y2={outer.y}
                stroke="#000"
                strokeWidth="2"
              />
              <text
                x={label.x}
                y={label.y + 5}
                textAnchor="middle"
                fontSize="9"
                fill="#000"
              >
                {val}
              </text>
            </g>
          )
        })}

        {/* Needle — rotated <g> matching old rotate(needleAngle + 90) */}
        <g
          style={{
            transform:       `rotate(${needleAngle + 90}deg)`,
            transformOrigin: `${CENTER}px ${CENTER}px`,
            transition:      "transform 1s ease-out",
          }}
        >
          <line
            x1={CENTER} y1={CENTER + 15}
            x2={CENTER} y2={CENTER - (RADIUS - 30)}
            stroke="#000"
            strokeWidth="2"
          />
        </g>

        {/* Center pivot dot */}
        <circle cx={CENTER} cy={CENTER} r="5" fill="#000" />

        {/* Percentage label */}
        <text
          x={CENTER}
          y={CENTER + 40}
          textAnchor="middle"
          fontSize="24"
          fontWeight="bold"
          fill="#000"
        >
          {`${clamped}%`}
        </text>

        {/* Status label */}
        <text
          x={CENTER}
          y={CENTER + 60}
          textAnchor="middle"
          fontSize="16"
          fill={statusColor}
        >
          {statusText}
        </text>
      </svg>
    </div>
  )
}
