/**
 * "Items timeline" — vertical list of recent inventory change events.
 *
 * Mirrors old AnalyticsOrderTimeline:
 *   • Each row: colored dot + event text (split on "->") + date + link to item detail
 *   • Dot color: green = created/added, blue = updated, yellow = changed, red = other
 *   • Scrollable, max-height 390px
 */

import Link from "next/link"
import type { TimelineItem } from "@/types/database"

type Props = {
  items: Partial<TimelineItem>[]
}

type DotColor = "green" | "blue" | "yellow" | "red"

function dotColor(text: string | null | undefined): DotColor {
  const t = (text ?? "").toLowerCase()
  if (t.includes("created") || t.includes("added")) return "green"
  if (t.includes("updated")) return "blue"
  if (t.includes("changed")) return "yellow"
  return "red"
}

const dotClass: Record<DotColor, string> = {
  green:  "bg-green-500",
  blue:   "bg-blue-500",
  yellow: "bg-yellow-400",
  red:    "bg-red-500",
}

function pickDate(item: Partial<TimelineItem>): string | null {
  const t = (item.text ?? "").toLowerCase()
  if (t.includes("stock on hand")) return item.date_actual_stock_on_hand ?? null
  if (t.includes("status"))        return item.date_actual_status_zoho ?? null
  if (t.includes("quantity"))      return item.date_actual_quantity ?? null
  return item.date_actual_stock_on_hand ?? item.date_actual_quantity ?? null
}

function fmtDate(iso: string | null) {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit",
  })
}

function TimelineRow({ item }: { item: Partial<TimelineItem> }) {
  const parts = (item.text ?? "").split("->")
  const mainText = parts[0]?.trim() ?? ""
  const subText  = parts[1]?.trim() ?? ""
  const date     = fmtDate(pickDate(item))
  const color    = dotColor(item.text)

  return (
    <li className="flex gap-3 pb-4 last:pb-0">
      {/* Dot + connector */}
      <div className="flex flex-col items-center flex-none w-5">
        <span className={`w-2.5 h-2.5 rounded-full mt-1 flex-none ${dotClass[color]}`} />
        <span className="flex-1 w-px bg-gray-100 mt-1" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 pb-1">
        <Link
          href={`/dashboard/items/${item.item_number}`}
          className="text-xs font-medium text-gray-900 hover:underline line-clamp-2"
        >
          {mainText}
        </Link>
        {subText && (
          <p className="text-xs text-gray-400 truncate mt-0.5">{subText}</p>
        )}
        <p className="text-[11px] text-gray-400 mt-0.5">{date}</p>
      </div>
    </li>
  )
}

export function ItemsTimeline({ items }: Props) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-5 py-4 flex flex-col">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-gray-900">Items timeline</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          {items.length > 0
            ? `Last ${items.length} inventory change events`
            : "No recent activity"}
        </p>
      </div>

      {items.length > 0 ? (
        <div className="overflow-y-auto" style={{ maxHeight: 390 }}>
          <ul>
            {items.map((item, i) => (
              <TimelineRow key={item.id ?? i} item={item} />
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-gray-400 py-8 text-center">No timeline events found.</p>
      )}
    </div>
  )
}
