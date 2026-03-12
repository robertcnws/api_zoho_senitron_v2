import { createClient } from "@/lib/supabase/server"
import {
  DB_TABLES,
  type SenitronItem,
  type SenitronItemAsset,
  type SenitronItemAssetLog,
  type TimelineItem,
} from "@/types/database"

// ---------------------------------------------------------------------------
// Senitron items (summary level)
// ---------------------------------------------------------------------------

export async function getSenitronItems(options: { page?: number; pageSize?: number } = {}) {
  const { page = 1, pageSize = 50 } = options
  const supabase = await createClient()

  const { data, error, count } = await supabase
    .from(DB_TABLES.senitronItem)
    .select("*", { count: "exact" })
    .order("item_number", { ascending: true })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (error) throw new Error(`getSenitronItems: ${error.message}`)
  return { items: (data ?? []) as SenitronItem[], total: count ?? 0 }
}

export async function getSenitronSummary() {
  const supabase = await createClient()

  const [itemsResult, assetsResult] = await Promise.all([
    supabase
      .from(DB_TABLES.senitronItem)
      .select("id", { count: "exact", head: true }),
    supabase
      .from(DB_TABLES.senitronItemAsset)
      .select("id", { count: "exact", head: true }),
  ])

  return {
    totalItems: itemsResult.count ?? 0,
    totalAssets: assetsResult.count ?? 0,
  }
}

// ---------------------------------------------------------------------------
// Assets (individual RFID tags)
// ---------------------------------------------------------------------------

export async function getAssetsByItemNumber(
  itemNumber: string,
  options: { page?: number; pageSize?: number } = {}
) {
  const { page = 1, pageSize = 100 } = options
  const supabase = await createClient()

  const { data, error, count } = await supabase
    .from(DB_TABLES.senitronItemAsset)
    .select("id,serial_number,epc,last_seen,last_zone,status_id,read,updated_at", { count: "exact" })
    .eq("item_number", itemNumber)
    .order("updated_at", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (error) throw new Error(`getAssetsByItemNumber: ${error.message}`)
  return { assets: (data ?? []) as Partial<SenitronItemAsset>[], total: count ?? 0 }
}

// ---------------------------------------------------------------------------
// Asset logs (audit trail)
// ---------------------------------------------------------------------------

export async function getAssetLogsByItemNumber(
  itemNumber: string,
  options: { page?: number; pageSize?: number } = {}
) {
  const { page = 1, pageSize = 50 } = options
  const supabase = await createClient()

  const { data, error, count } = await supabase
    .from(DB_TABLES.senitronItemAssetLog)
    .select(
      "id,serial_number,epc,last_seen,last_zone,last_status_name,current_status_name,user,reason,created_time",
      { count: "exact" }
    )
    .eq("item_number", itemNumber)
    .order("created_time", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (error) throw new Error(`getAssetLogsByItemNumber: ${error.message}`)
  return { logs: (data ?? []) as Partial<SenitronItemAssetLog>[], total: count ?? 0 }
}

// ---------------------------------------------------------------------------
// Timeline items (cross-system change log)
// ---------------------------------------------------------------------------

export async function getTimelineByItemNumber(
  itemNumber: string,
  options: { page?: number; pageSize?: number } = {}
) {
  const { page = 1, pageSize = 50 } = options
  const supabase = await createClient()

  const { data, error, count } = await supabase
    .from(DB_TABLES.timelineItem)
    .select("*", { count: "exact" })
    .eq("item_number", itemNumber)
    .order("id", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (error) throw new Error(`getTimelineByItemNumber: ${error.message}`)
  return { timeline: (data ?? []) as TimelineItem[], total: count ?? 0 }
}

export async function getRecentTimeline(limit = 50) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from(DB_TABLES.timelineItem)
    .select(
      "id,item_number,previous_stock_on_hand,actual_stock_on_hand,date_actual_stock_on_hand,actual_quantity,date_actual_quantity,text"
    )
    .order("id", { ascending: false })
    .limit(limit)

  if (error) throw new Error(`getRecentTimeline: ${error.message}`)
  return (data ?? []) as Partial<TimelineItem>[]
}
