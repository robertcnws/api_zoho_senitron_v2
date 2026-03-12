/**
 * GET /api/items/[item_id]/assets
 *
 * Returns RFID assets for a given item_id, used by the expand-row in
 * TrackedInventoryTable. Only returns assets that have lastSeenAntenna,
 * lastZone, and text3 set — matching old item-table-row.jsx filter.
 */

import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { DB_TABLES } from "@/types/database"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ item_id: string }> }
) {
  const { item_id } = await params
  const supabase = await createClient()

  const { data, error } = await supabase
    .from(DB_TABLES.senitronItemAsset)
    .select("id,serial_number,last_seen_antenna,last_zone,text3,last_seen,updated_at")
    .eq("item_number", item_id)
    .not("last_seen_antenna", "is", null)
    .not("last_zone", "is", null)
    .not("text3", "is", null)
    .order("last_seen", { ascending: false })
    .limit(100)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}
