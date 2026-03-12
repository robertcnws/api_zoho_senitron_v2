/**
 * "SKU Tracked totals" card — analog gauge + summary table.
 *
 * Mirrors the old dashboard MatchGauge card:
 *   • Title: "SKU Tracked totals"
 *   • Sub: "X SKUs tracked"
 *   • MatchGauge SVG (0–100%)
 *   • Table: On Hand | RFID Count | Correct | Mismatches
 */

import { MatchGauge } from "@/components/ui/MatchGauge"
import type { AnalyticsPageData } from "@/lib/data/dashboard"

type Props = Pick<
  AnalyticsPageData,
  "tracked" | "gaugePct" | "gaugeMismatches" | "gaugeCorrect" | "gaugeOnHand" | "gaugeRfidCount"
>

export function MatchGaugeCard({ tracked, gaugePct, gaugeMismatches, gaugeCorrect, gaugeOnHand, gaugeRfidCount }: Props) {
  const rows = [
    { label: "On Hand",    value: gaugeOnHand.toLocaleString() },
    { label: "RFID Count", value: gaugeRfidCount.toLocaleString() },
    { label: "Correct",    value: gaugeCorrect.toLocaleString(),    highlight: "text-green-700" },
    { label: "Mismatches", value: gaugeMismatches.toLocaleString(), highlight: gaugeMismatches > 0 ? "text-red-600" : "text-gray-900" },
  ]

  return (
    <div className="rounded-lg border border-gray-200 bg-white px-5 py-4 flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold text-gray-900">SKU Tracked totals</h2>
        <p className="text-xs text-gray-500 mt-0.5">{tracked.toLocaleString()} SKUs tracked</p>
      </div>

      {/* Analog gauge */}
      <div className="flex justify-center">
        <MatchGauge percentage={gaugePct} />
      </div>

      {/* Summary table */}
      <table className="w-full text-sm">
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-gray-100 first:border-0">
              <td className="py-2 text-gray-500">{r.label}</td>
              <td className={`py-2 text-right font-semibold tabular-nums ${r.highlight ?? "text-gray-900"}`}>
                {r.value}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
