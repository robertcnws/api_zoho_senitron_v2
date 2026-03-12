/**
 * Zoho Inventory Items sync — via main-load middleware API.
 *
 * The old Django backend (services_from_main_load.py) never calls Zoho
 * directly. It calls a private DRF service at main-load-data.newwindowsystem.net
 * which proxies Zoho data. Auth is a static Bearer token (MAIN_LOAD_BEARER_TOKEN).
 *
 * Mirrors old sync_inventory_items():
 * - Incremental by default: pass updatedSince (Date) to filter by
 *   start_last_modified_time. Omit for a full sync.
 * - Paginated: follows DRF `next` until exhausted or ZOHO_MAX_PAGES_PER_RUN.
 * - After upsert: creates TimelineItem rows for status and stock changes.
 * - After run: updates api_zoho_jobsupdatingtimes to trigger Realtime refresh.
 *
 * Returns: { changed: boolean, itemsProcessed: number, error?: string }
 */

import { createClient } from "@/lib/supabase/service"
import { fetchAllPages } from "@/lib/main-load/client"
import { DB_TABLES } from "@/types/database"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ZohoItemApiResponse = {
  item_id?: string
  group_id?: number
  group_name?: string
  name?: string
  status?: string
  source?: string
  is_linked_with_zohocrm?: boolean
  item_type?: string
  description?: string | null
  rate?: number
  is_taxable?: boolean
  tax_id?: number | null
  tax_name?: string | null
  tax_percentage?: number | null
  purchase_description?: string | null
  purchase_rate?: number | null
  is_combo_product?: boolean
  product_type?: string
  attribute_id1?: number | null
  attribute_name1?: string | null
  reorder_level?: number | null
  stock_on_hand?: number
  available_stock?: number
  actual_available_stock?: number
  sku?: string | null
  upc?: number | null
  ean?: number | null
  isbn?: number | null
  part_number?: number | null
  attribute_option_id1?: number | null
  attribute_option_name1?: string | null
  image_name?: string | null
  image_type?: string | null
  created_time?: string
  last_modified_time?: string
  hsn_or_sac?: number | null
  sat_item_key_code?: string | null
  unitkey_code?: string | null
}

type SyncItemsOptions = {
  /** If set, only fetch items modified on or after this date (incremental sync) */
  updatedSince?: Date
  /** Username to attribute notifications to (optional) */
  username?: string
}

type SyncResult = {
  changed: boolean
  itemsProcessed: number
  error?: string
}

type TimelineRow = {
  item_number: string
  zoho_item_id?: number
  senitron_item_id?: number | null
  text?: string | null
  previous_status_zoho?: string | null
  date_previous_status_zoho?: string | null
  actual_status_zoho?: string | null
  date_actual_status_zoho?: string | null
  previous_stock_on_hand?: number | null
  date_previous_stock_on_hand?: string | null
  actual_stock_on_hand?: number | null
  date_actual_stock_on_hand?: string | null
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseIso(v: string | null | undefined): string | null {
  if (!v) return null
  return v.replace(/Z$/, "+00:00")
}

/** Format Date to YYYY-MM-DD for main-load date filter params */
function toDateStr(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/** Map main-load/Zoho API item to Supabase row shape */
function mapItem(raw: ZohoItemApiResponse): Record<string, unknown> {
  return {
    group_id: raw.group_id ?? 0,
    group_name: raw.group_name ?? "",
    item_id: raw.item_id ?? "",
    item_id_int: raw.item_id ? parseInt(raw.item_id, 10) || null : null,
    name: raw.name ?? "",
    status: raw.status ?? "",
    source: raw.source ?? "",
    is_linked_with_zohocrm: raw.is_linked_with_zohocrm ?? false,
    item_type: raw.item_type ?? "",
    description: raw.description ?? null,
    rate: raw.rate ?? 0,
    is_taxable: raw.is_taxable ?? false,
    tax_id: typeof raw.tax_id === "number" ? raw.tax_id : null,
    tax_name: raw.tax_name ?? null,
    tax_percentage: raw.tax_percentage ?? null,
    purchase_description: raw.purchase_description ?? null,
    purchase_rate: raw.purchase_rate ?? null,
    is_combo_product: raw.is_combo_product ?? false,
    product_type: raw.product_type ?? "",
    attribute_id1: typeof raw.attribute_id1 === "number" ? raw.attribute_id1 : null,
    attribute_name1: raw.attribute_name1 ?? null,
    reorder_level: typeof raw.reorder_level === "number" ? raw.reorder_level : null,
    stock_on_hand: raw.stock_on_hand ?? 0,
    available_stock: raw.available_stock ?? 0,
    actual_available_stock: raw.actual_available_stock ?? 0,
    sku: raw.sku ?? null,
    upc: typeof raw.upc === "number" ? raw.upc : null,
    ean: typeof raw.ean === "number" ? raw.ean : null,
    isbn: typeof raw.isbn === "number" ? raw.isbn : null,
    part_number: typeof raw.part_number === "number" ? raw.part_number : null,
    attribute_option_id1: typeof raw.attribute_option_id1 === "number" ? raw.attribute_option_id1 : null,
    attribute_option_name1: raw.attribute_option_name1 ?? null,
    image_name: raw.image_name ?? null,
    image_type: raw.image_type ?? null,
    created_time: parseIso(raw.created_time),
    last_modified_time: parseIso(raw.last_modified_time),
    hsn_or_sac: typeof raw.hsn_or_sac === "number" ? raw.hsn_or_sac : null,
    sat_item_key_code: raw.sat_item_key_code ?? null,
    unitkey_code: raw.unitkey_code ?? null,
  }
}

// ---------------------------------------------------------------------------
// Main sync function
// ---------------------------------------------------------------------------

export async function syncZohoItems(options: SyncItemsOptions = {}): Promise<SyncResult> {
  const { updatedSince, username } = options
  const supabase = createClient()

  const itemsUrl =
    process.env.MAIN_LOAD_API_ITEMS_URL ??
    "https://main-load-data.newwindowsystem.net/api/consume/zoho/items/"

  // 1. Fetch items from main-load API
  const params: Record<string, string> = {}
  if (updatedSince) {
    params.start_last_modified_time = toDateStr(updatedSince)
    console.log(`[syncZohoItems] incremental sync from ${params.start_last_modified_time}`)
  } else {
    console.log("[syncZohoItems] full sync (no updatedSince)")
  }

  let rawItems: ZohoItemApiResponse[]
  try {
    rawItems = await fetchAllPages<ZohoItemApiResponse>(itemsUrl, params)
  } catch (err) {
    console.error("[syncZohoItems] fetch failed:", err)
    return { changed: false, itemsProcessed: 0, error: String(err) }
  }

  console.log(`[syncZohoItems] fetched ${rawItems.length} items from main-load`)

  if (rawItems.length === 0) {
    return { changed: false, itemsProcessed: 0 }
  }

  // 2. Load existing DB rows for these item_ids
  const itemIds = rawItems.map((r) => r.item_id).filter(Boolean) as string[]

  const { data: existingRows, error: fetchErr } = await supabase
    .from(DB_TABLES.zohoInventoryItem)
    .select("id, item_id, status, stock_on_hand, last_modified_time, created_time, sku")
    .in("item_id", itemIds)

  if (fetchErr) {
    console.error("[syncZohoItems] DB fetch failed:", fetchErr.message)
    return { changed: false, itemsProcessed: 0, error: fetchErr.message }
  }

  const existingMap = new Map(
    (existingRows ?? []).map((r) => [r.item_id as string, r])
  )

  // 3. Load senitron item IDs for timeline FK (item_number = item_id)
  const { data: senitronRows } = await supabase
    .from(DB_TABLES.senitronItem)
    .select("id, item_number")
    .in("item_number", itemIds)

  const senitronMap = new Map(
    (senitronRows ?? []).map((r) => [r.item_number as string, r.id as number])
  )

  // 4. Build upsert rows and timeline rows
  const upsertRows: Record<string, unknown>[] = []
  const timelineRows: TimelineRow[] = []
  const seenNewIds = new Set<string>()
  let changed = false

  for (const raw of rawItems) {
    if (!raw.item_id) continue
    const mapped = mapItem(raw)
    const prev = existingMap.get(raw.item_id)
    const senitronId = senitronMap.get(raw.item_id) ?? null

    if (prev) {
      const statusChanged = prev.status !== raw.status
      const stockChanged = Number(prev.stock_on_hand) !== Number(raw.stock_on_hand ?? 0)

      if (statusChanged) {
        timelineRows.push({
          item_number: raw.item_id,
          zoho_item_id: prev.id,
          senitron_item_id: senitronId,
          previous_status_zoho: prev.status,
          date_previous_status_zoho: parseIso(prev.last_modified_time ?? prev.created_time),
          actual_status_zoho: raw.status ?? null,
          date_actual_status_zoho: parseIso(raw.last_modified_time ?? raw.created_time),
          text: `${raw.sku ?? "-"} status changed → from ${prev.status} to ${raw.status}`,
        })
      }

      if (stockChanged) {
        const diff = Number(raw.stock_on_hand ?? 0) - Number(prev.stock_on_hand)
        const direction = diff > 0 ? "added" : "removed"
        timelineRows.push({
          item_number: raw.item_id,
          zoho_item_id: prev.id,
          senitron_item_id: senitronId,
          previous_stock_on_hand: Number(prev.stock_on_hand),
          date_previous_stock_on_hand: parseIso(prev.last_modified_time ?? prev.created_time),
          actual_stock_on_hand: Number(raw.stock_on_hand ?? 0),
          date_actual_stock_on_hand: parseIso(raw.last_modified_time ?? raw.created_time),
          text: `${raw.sku ?? "-"}: ${Math.abs(diff)} unit(s) ${direction} → new stock: ${raw.stock_on_hand}`,
        })
      }
    } else {
      // New item — guard against duplicates within the same batch
      if (seenNewIds.has(raw.item_id)) {
        console.debug(`[syncZohoItems] duplicate new item_id in batch, skipping: ${raw.item_id}`)
        continue
      }
      seenNewIds.add(raw.item_id)

      timelineRows.push({
        item_number: raw.item_id,
        senitron_item_id: senitronId,
        actual_stock_on_hand: Number(raw.stock_on_hand ?? 0),
        date_actual_stock_on_hand: parseIso(raw.last_modified_time ?? raw.created_time),
        actual_status_zoho: raw.status ?? null,
        date_actual_status_zoho: parseIso(raw.last_modified_time ?? raw.created_time),
        text: `${raw.sku ?? "-"} created → stock: ${raw.stock_on_hand}, status: ${raw.status}`,
      })
    }

    upsertRows.push(mapped)
  }

  // 5. Upsert items
  if (upsertRows.length > 0) {
    const { error: upsertErr } = await supabase
      .from(DB_TABLES.zohoInventoryItem)
      .upsert(upsertRows as never[], { onConflict: "item_id" })

    if (upsertErr) {
      console.error("[syncZohoItems] upsert failed:", upsertErr.message)
      return { changed: false, itemsProcessed: 0, error: upsertErr.message }
    }
    changed = true
    console.log(`[syncZohoItems] upserted ${upsertRows.length} items`)
  }

  // 6. Insert timeline rows
  if (timelineRows.length > 0) {
    // Re-fetch DB IDs for newly created items so the timeline FK is correct
    const needsId = timelineRows.filter((t) => !t.zoho_item_id)
    if (needsId.length > 0) {
      const newItemIds = needsId.map((t) => t.item_number)
      const { data: newRows } = await supabase
        .from(DB_TABLES.zohoInventoryItem)
        .select("id, item_id")
        .in("item_id", newItemIds)

      const newIdMap = new Map(
        (newRows ?? []).map((r) => [r.item_id as string, r.id as number])
      )
      for (const t of timelineRows) {
        if (!t.zoho_item_id) t.zoho_item_id = newIdMap.get(t.item_number)
      }
    }

    const { error: timelineErr } = await supabase
      .from(DB_TABLES.timelineItem)
      .insert(timelineRows as never[])

    if (timelineErr) {
      // Non-critical — log but don't fail the sync
      console.warn("[syncZohoItems] timeline insert error (non-critical):", timelineErr.message)
    } else {
      console.log(`[syncZohoItems] inserted ${timelineRows.length} timeline rows`)
    }
  }

  // 7. Update job timestamp (triggers Supabase Realtime → dashboard refresh)
  if (changed) {
    const { error: jobErr } = await supabase
      .from(DB_TABLES.zohoJobsUpdatingTimes)
      .insert({ last_updated: new Date().toISOString() })

    if (jobErr) {
      console.warn("[syncZohoItems] job timestamp update failed:", jobErr.message)
    }

    // 8. Notifications
    if (username) {
      await createNotification(supabase, "zoho_item", "has loaded new info from API Items", "load", username)
      if (timelineRows.length > 0) {
        await createNotification(supabase, "system_timeline", "has added new timeline entries from API Items", "create_timeline", username)
      }
    }
  }

  console.log(`[syncZohoItems] done — changed=${changed}, items=${rawItems.length}`)
  return { changed, itemsProcessed: rawItems.length }
}

// ---------------------------------------------------------------------------
// Notification helper
// ---------------------------------------------------------------------------

async function createNotification(
  supabase: ReturnType<typeof createClient>,
  module: string,
  info: string,
  type: string,
  username: string
) {
  const now = new Date().toISOString()

  const { data: notif, error } = await supabase
    .from(DB_TABLES.notification)
    .insert({ module, info, type, created_at: now, updated_at: now })
    .select("id")
    .single()

  if (error || !notif) return

  await supabase.from(DB_TABLES.notificationUser).insert({
    notification_id: notif.id,
    username,
    read: false,
    created_at: now,
    updated_at: now,
  })
}
