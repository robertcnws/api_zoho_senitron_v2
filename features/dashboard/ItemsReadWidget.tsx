import { StatCard } from "@/components/ui/StatCard"

type Props = {
  date: string
  total: number
}

function fmtDate(dateStr: string) {
  const d = new Date(`${dateStr}T00:00:00Z`)
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  })
}

/**
 * "Items read on [date]" stat card.
 * total = totalsNewsTrack + totalsLostsTrack (received + shipped RFID activity).
 * Matches old BookingTotalIncomes widget.
 */
export function ItemsReadWidget({ date, total }: Props) {
  return (
    <StatCard
      label={`Items read on ${fmtDate(date)}`}
      value={total}
    />
  )
}
