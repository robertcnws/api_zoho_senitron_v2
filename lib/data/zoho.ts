import { createClient } from "@/lib/supabase/server"
import { DB_TABLES, type ZohoInventoryItem, type ZohoSalesOrder, type ZohoSkuTrackInfo } from "@/types/database"

// ---------------------------------------------------------------------------
// Inventory items
// ---------------------------------------------------------------------------

export type InventoryItemsOptions = {
  status?: string
  syncedWithSenitron?: boolean
  search?: string
  page?: number
  pageSize?: number
}

export async function getInventoryItems(options: InventoryItemsOptions = {}) {
  const { status, syncedWithSenitron, search, page = 1, pageSize = 50 } = options
  const supabase = await createClient()

  let query = supabase
    .from(DB_TABLES.zohoInventoryItem)
    .select("id,item_id,name,sku,status,stock_on_hand,available_stock,synced_with_senitron,last_modified_time", { count: "exact" })
    .order("last_modified_time", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (status) query = query.eq("status", status)
  if (syncedWithSenitron !== undefined) query = query.eq("synced_with_senitron", syncedWithSenitron)
  if (search) query = query.or(`name.ilike.%${search}%,sku.ilike.%${search}%`)

  const { data, error, count } = await query

  if (error) throw new Error(`getInventoryItems: ${error.message}`)
  return { items: (data ?? []) as Partial<ZohoInventoryItem>[], total: count ?? 0 }
}

export async function getInventoryItemByItemId(itemId: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from(DB_TABLES.zohoInventoryItem)
    .select("*")
    .eq("item_id", itemId)
    .single()

  if (error) throw new Error(`getInventoryItemByItemId: ${error.message}`)
  return data as ZohoInventoryItem
}

// ---------------------------------------------------------------------------
// Inventory summary stats (used by dashboard)
// ---------------------------------------------------------------------------

export async function getInventorySummary() {
  const supabase = await createClient()

  const [totalResult, activeResult, syncedResult] = await Promise.all([
    supabase
      .from(DB_TABLES.zohoInventoryItem)
      .select("id", { count: "exact", head: true }),
    supabase
      .from(DB_TABLES.zohoInventoryItem)
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    supabase
      .from(DB_TABLES.zohoInventoryItem)
      .select("id", { count: "exact", head: true })
      .eq("synced_with_senitron", true),
  ])

  return {
    total: totalResult.count ?? 0,
    active: activeResult.count ?? 0,
    syncedWithSenitron: syncedResult.count ?? 0,
    inactive: (totalResult.count ?? 0) - (activeResult.count ?? 0),
  }
}

// ---------------------------------------------------------------------------
// Sales orders
// ---------------------------------------------------------------------------

export type SalesOrdersOptions = {
  status?: string
  search?: string
  page?: number
  pageSize?: number
}

export async function getSalesOrders(options: SalesOrdersOptions = {}) {
  const { status, search, page = 1, pageSize = 50 } = options
  const supabase = await createClient()

  let query = supabase
    .from(DB_TABLES.zohoSalesOrder)
    .select(
      "id,salesorder_id,salesorder_number,date,status,customer_name,total_quantity,total,salesperson_name,created_time",
      { count: "exact" }
    )
    .order("date", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (status) query = query.eq("status", status)
  if (search) query = query.or(`salesorder_number.ilike.%${search}%,customer_name.ilike.%${search}%`)

  const { data, error, count } = await query
  if (error) throw new Error(`getSalesOrders: ${error.message}`)
  return { orders: (data ?? []) as Partial<ZohoSalesOrder>[], total: count ?? 0 }
}

// ---------------------------------------------------------------------------
// SKU track info (reconciliation snapshots)
// ---------------------------------------------------------------------------

export async function getSkuTrackHistory(limit = 30) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from(DB_TABLES.zohoSkuTrackInfo)
    .select("*")
    .order("date", { ascending: false })
    .limit(limit)

  if (error) throw new Error(`getSkuTrackHistory: ${error.message}`)
  return (data ?? []) as ZohoSkuTrackInfo[]
}

export async function getLatestSkuTrack() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from(DB_TABLES.zohoSkuTrackInfo)
    .select("*")
    .order("date", { ascending: false })
    .limit(1)
    .single()

  if (error && error.code !== "PGRST116") throw new Error(`getLatestSkuTrack: ${error.message}`)
  return (data ?? null) as ZohoSkuTrackInfo | null
}
