/**
 * Server-side data function for the Item Detail page.
 *
 * Fetches all data for a single item in parallel:
 *   - Zoho inventory item (full row)
 *   - Senitron summary item (qty + tags_count)
 *   - RFID assets (first 50, most-recently-updated)
 *   - Asset status logs (first 50, most-recent)
 *
 * Returns null when no Zoho item exists for the given item_id.
 * Callers should render a 404 page in that case.
 */

import { createClient } from "@/lib/supabase/server"
import {
  DB_TABLES,
  type ZohoInventoryItem,
  type SenitronItem,
  type SenitronItemAsset,
  type SenitronItemAssetLog,
} from "@/types/database"
import { getAssetsByItemNumber, getAssetLogsByItemNumber } from "@/lib/data/senitron"

export type ItemDetail = {
  zohoItem: ZohoInventoryItem
  senitronItem: SenitronItem | null
  /** senitron qty − zoho stock_on_hand; null when item is not tracked in Senitron */
  difference: number | null
  assets: Partial<SenitronItemAsset>[]
  assetsTotal: number
  logs: Partial<SenitronItemAssetLog>[]
  logsTotal: number
}

export async function getItemDetail(itemId: string): Promise<ItemDetail | null> {
  const supabase = await createClient()

  // Resolve the Zoho item first — bail early if it doesn't exist
  const { data: zohoData, error: zohoError } = await supabase
    .from(DB_TABLES.zohoInventoryItem)
    .select("*")
    .eq("item_id", itemId)
    .maybeSingle()

  if (zohoError) throw new Error(`getItemDetail: ${zohoError.message}`)
  if (!zohoData) return null

  const zohoItem = zohoData as ZohoInventoryItem

  // Fetch remaining data in parallel
  const [senitronResult, assetsResult, logsResult] = await Promise.all([
    supabase
      .from(DB_TABLES.senitronItem)
      .select("*")
      .eq("item_number", itemId)
      .maybeSingle(),
    getAssetsByItemNumber(itemId, { page: 1, pageSize: 50 }),
    getAssetLogsByItemNumber(itemId, { page: 1, pageSize: 50 }),
  ])

  const senitronItem = senitronResult.data ? (senitronResult.data as SenitronItem) : null

  return {
    zohoItem,
    senitronItem,
    difference: senitronItem !== null ? senitronItem.qty - zohoItem.stock_on_hand : null,
    assets: assetsResult.assets,
    assetsTotal: assetsResult.total,
    logs: logsResult.logs,
    logsTotal: logsResult.total,
  }
}
