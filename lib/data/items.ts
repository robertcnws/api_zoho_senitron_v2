/**
 * Server-side data functions for the enriched item view.
 *
 * Joins api_zoho_zohoinventoryitem with api_senitron_senitronitem
 * on item_id = item_number and computes the difference metric.
 *
 * Both tables are queried in parallel; the join is done in TypeScript
 * because there is no FK between the two tables (restored from Django).
 */

import { createClient } from "@/lib/supabase/service"
import { DB_TABLES } from "@/types/database"

export type ItemWithSenitron = {
  id: number
  item_id: string
  name: string
  sku: string | null
  status: string
  stock_on_hand: number
  synced_with_senitron: boolean
  ignore_errors: boolean
  last_modified_time: string

  /** null when this item has no matching Senitron record */
  senitron_qty: number | null
  senitron_tags_count: number | null

  /**
   * senitron_qty − stock_on_hand
   *   null     → not tracked in Senitron
   *   === 0    → matched 100%
   *    > 0     → Senitron has more tags than Zoho records (flagged "missing")
   *    < 0     → Zoho records more stock than RFID tags can account for (flagged "excess")
   */
  difference: number | null
}

export async function getItemsWithSenitron(): Promise<ItemWithSenitron[]> {
  const supabase = createClient()

  const [{ data: zohoItems, error: zohoError }, { data: senitronItems }] = await Promise.all([
    supabase
      .from(DB_TABLES.zohoInventoryItem)
      .select(
        "id, item_id, name, sku, status, stock_on_hand, synced_with_senitron, ignore_errors, last_modified_time"
      ),
    supabase
      .from(DB_TABLES.senitronItem)
      .select("item_number, qty, tags_count"),
  ])

  if (zohoError) throw new Error(`getItemsWithSenitron: ${zohoError.message}`)

  const senitronByItemNumber = new Map(
    (senitronItems ?? []).map((s) => [s.item_number as string, s])
  )

  const items: ItemWithSenitron[] = (zohoItems ?? []).map((item) => {
    const sen = senitronByItemNumber.get(item.item_id as string)
    const senitron_qty = sen != null ? (sen.qty as number) : null

    return {
      id: item.id as number,
      item_id: item.item_id as string,
      name: item.name as string,
      sku: item.sku as string | null,
      status: item.status as string,
      stock_on_hand: item.stock_on_hand as number,
      synced_with_senitron: item.synced_with_senitron as boolean,
      ignore_errors: item.ignore_errors as boolean,
      last_modified_time: item.last_modified_time as string,
      senitron_qty,
      senitron_tags_count: sen != null ? (sen.tags_count as number) : null,
      difference: senitron_qty !== null ? senitron_qty - (item.stock_on_hand as number) : null,
    }
  })

  // Sort: items with a SKU first (numeric-aware), then items without SKU sorted by name
  return items.sort((a, b) => {
    if (a.sku && b.sku) {
      return a.sku.localeCompare(b.sku, undefined, { numeric: true, sensitivity: "base" })
    }
    if (a.sku) return -1
    if (b.sku) return 1
    return a.name.localeCompare(b.name)
  })
}
