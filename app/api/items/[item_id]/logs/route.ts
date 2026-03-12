/**
 * GET /api/items/[item_id]/logs?date=YYYY-MM-DD
 *
 * Returns distinct serial numbers grouped by status type for a given item
 * and calendar date (UTC). Used by SerialDetailModal and DailyActivityTable
 * expand rows to show which specific tags transitioned on a given day.
 *
 * item_id matches api_senitron_senitronitemassetlogs.item_number
 * (Zoho item_id === Senitron item_number — the linking key across systems).
 *
 * Response: { liveSerials, removedSerials, killedSerials } — all sorted.
 */

import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { DB_TABLES } from "@/types/database"

export async function GET(
  req: Request,
  { params }: { params: Promise<{ item_id: string }> }
) {
  const { item_id } = await params
  const { searchParams } = new URL(req.url)
  const date = searchParams.get("date")

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "date param required (YYYY-MM-DD)" }, { status: 400 })
  }

  const supabase = await createClient()

  const dateStart = `${date}T00:00:00.000Z`
  const nextDay = new Date(`${date}T00:00:00.000Z`)
  nextDay.setUTCDate(nextDay.getUTCDate() + 1)
  const dateEnd = nextDay.toISOString()

  const { data, error } = await supabase
    .from(DB_TABLES.senitronItemAssetLog)
    .select("serial_number, current_status_name")
    .eq("item_number", item_id)
    .gte("created_time", dateStart)
    .lt("created_time", dateEnd)
    .limit(5000)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const liveSerialsSet = new Set<string>()
  const removedSerialsSet = new Set<string>()
  const killedSerialsSet = new Set<string>()

  for (const log of data ?? []) {
    const serial = (log.serial_number as string | null) ?? ""
    const cur = ((log.current_status_name as string | null) ?? "").toLowerCase()
    if (!serial) continue
    if (cur.includes("live")) liveSerialsSet.add(serial)
    else if (cur.includes("remove")) removedSerialsSet.add(serial)
    else if (cur.includes("kill")) killedSerialsSet.add(serial)
  }

  const sort = (s: Set<string>) => [...s].sort()

  return NextResponse.json({
    liveSerials: sort(liveSerialsSet),
    removedSerials: sort(removedSerialsSet),
    killedSerials: sort(killedSerialsSet),
  })
}
