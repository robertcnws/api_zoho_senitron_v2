/**
 * Server-side data functions for the main dashboard page.
 *
 * getDailyAssetActivity  — per-day RFID activity grouped by item (received/shipped)
 * getReconciliationStats — live inventory reconciliation (reuses getItemsWithSenitron)
 * getAnalyticsPageData   — full analytics overview data (stat cards + gauge + pie + timeline)
 * getLostTodayCount      — lightweight today-only lost-item count for sidebar badge
 */

import { createClient } from "@/lib/supabase/server"
import { DB_TABLES } from "@/types/database"
import { getItemsWithSenitron, type ItemWithSenitron } from "@/lib/data/items"
import { getRecentTimeline } from "@/lib/data/senitron"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type DailyItemActivity = {
  item_number: string
  sku: string | null
  name: string
  received: number
  removed: number
  killed: number
  /** removed + killed */
  shipped: number
  /**
   * senitron.qty − zoho.stock_on_hand for this item.
   * null → not tracked in Senitron.
   */
  difference: number | null
}

export type DailyActivityResult = {
  items: DailyItemActivity[]
  /**
   * Deduplicated received count per item (distinct serials transitioning INTO live).
   * Used by DailyActivitySection per-SKU rows — matches old calculateTotalStatus.
   */
  totalsNewsTrack: number
  /**
   * Deduplicated shipped count per item (distinct serials transitioning INTO remove/kill).
   * Used by DailyActivitySection per-SKU rows — matches old calculateTotalStatus.
   */
  totalsLostsTrack: number
  /** totalsNewsTrack + totalsLostsTrack (deduplicated) */
  totalsRead: number
  /**
   * Raw log count where current_status_name includes 'live' — no deduplication.
   * Matches old BookingTotalIncomes / BookingBooked source in live-monitor-analytics-view.
   */
  rawNewsTrack: number
  /**
   * Raw log count where current_status_name includes 'remove' or 'kill'.
   * Matches old totalsLostsTrack source for BookingBooked bars.
   */
  rawLostsTrack: number
  /** rawNewsTrack + rawLostsTrack */
  rawRead: number
  /** ISO timestamp of the most recent log entry — used for "last changes at" subheader. */
  lastLogTime: string | null
  /**
   * Items with shipped > 0 AND difference !== 0 AND difference !== null.
   * Equivalent to old "lost items" count when shipment tables are empty.
   */
  lostCount: number
}

export type ReconciliationStats = {
  tracked: number
  matched: number
  matchedPct: number
  /** tracked items where difference > 0 — label: "To Reconcile" */
  missing: number
  /** tracked items where difference < 0 — label: "Excess" */
  excess: number
}

// ---------------------------------------------------------------------------
// Daily asset activity
// ---------------------------------------------------------------------------

/**
 * Returns per-item RFID activity for the given calendar date (YYYY-MM-DD).
 *
 * Status categorisation matches old `calculateTotalStatus` exactly:
 *   received = distinct serials transitioning INTO 'live'  (current ILIKE '%live%', last NOT ILIKE '%live%')
 *   removed  = distinct serials transitioning INTO 'remove'
 *   killed   = distinct serials transitioning INTO 'kill'
 *   shipped  = removed + killed
 *
 * Queries run in parallel. Date boundaries are UTC midnight.
 */
export async function getDailyAssetActivity(date: string): Promise<DailyActivityResult> {
  const supabase = await createClient()

  const dateStart = `${date}T00:00:00.000Z`
  const nextDay = new Date(`${date}T00:00:00.000Z`)
  nextDay.setUTCDate(nextDay.getUTCDate() + 1)
  const dateEnd = nextDay.toISOString()

  const [logsResult, zohoResult, senitronResult] = await Promise.all([
    supabase
      .from(DB_TABLES.senitronItemAssetLog)
      .select("item_number, serial_number, current_status_name, last_status_name, created_time")
      .gte("created_time", dateStart)
      .lt("created_time", dateEnd)
      .limit(10000),
    supabase
      .from(DB_TABLES.zohoInventoryItem)
      .select("item_id, name, sku, stock_on_hand"),
    supabase
      .from(DB_TABLES.senitronItem)
      .select("item_number, qty"),
  ])

  if (logsResult.error) throw new Error(`getDailyAssetActivity logs: ${logsResult.error.message}`)

  const logs = logsResult.data ?? []
  const zohoItems = zohoResult.data ?? []
  const senitronItems = senitronResult.data ?? []

  // Build lookup maps
  const zohoByItemId = new Map(zohoItems.map((z) => [z.item_id as string, z]))
  const senitronByItemNumber = new Map(senitronItems.map((s) => [s.item_number as string, s]))

  // Group logs by item_number; compute status transitions with deduplication
  type Group = {
    receivedSeen: Set<string>
    removedSeen: Set<string>
    killedSeen: Set<string>
  }
  const groups = new Map<string, Group>()

  let lastLogTime: string | null = null
  let rawNewsTrack = 0
  let rawLostsTrack = 0

  for (const log of logs) {
    const itemNumber = log.item_number as string | null
    if (!itemNumber) continue

    const serial = (log.serial_number as string | null) ?? ""
    const cur = ((log.current_status_name as string | null) ?? "").toLowerCase()
    const last = ((log.last_status_name as string | null) ?? "").toLowerCase()
    const createdTime = log.created_time as string | null

    // Raw counts — no deduplication, no transition check (matches old BookingBooked source)
    if (cur.includes("live")) rawNewsTrack++
    else if (cur.includes("remove") || cur.includes("kill")) rawLostsTrack++

    // Track most recent log time for subheader
    if (createdTime && (!lastLogTime || createdTime > lastLogTime)) {
      lastLogTime = createdTime
    }

    if (!groups.has(itemNumber)) {
      groups.set(itemNumber, {
        receivedSeen: new Set(),
        removedSeen: new Set(),
        killedSeen: new Set(),
      })
    }
    const g = groups.get(itemNumber)!

    // Transition INTO live (not already live)
    if (cur.includes("live") && !last.includes("live") && serial) {
      g.receivedSeen.add(serial)
    }
    // Transition INTO remove
    if (cur.includes("remove") && !last.includes("remove") && serial) {
      g.removedSeen.add(serial)
    }
    // Transition INTO kill
    if (cur.includes("kill") && !last.includes("kill") && serial) {
      g.killedSeen.add(serial)
    }
  }

  // Build result array — only items that had any activity
  const items: DailyItemActivity[] = []
  let totalsNewsTrack = 0
  let totalsLostsTrack = 0
  let lostCount = 0

  for (const [itemNumber, g] of groups) {
    const received = g.receivedSeen.size
    const removed = g.removedSeen.size
    const killed = g.killedSeen.size
    const shipped = removed + killed

    if (received === 0 && shipped === 0) continue

    const zoho = zohoByItemId.get(itemNumber)
    const senitron = senitronByItemNumber.get(itemNumber)

    const difference =
      senitron != null && zoho != null
        ? (senitron.qty as number) - (zoho.stock_on_hand as number)
        : null

    items.push({
      item_number: itemNumber,
      sku: (zoho?.sku as string | null) ?? null,
      name: (zoho?.name as string) ?? itemNumber,
      received,
      removed,
      killed,
      shipped,
      difference,
    })

    totalsNewsTrack += received
    totalsLostsTrack += shipped

    // Lost definition: has shipping activity today AND overall inventory is not reconciled
    if (shipped > 0 && difference !== null && difference !== 0) {
      lostCount++
    }
  }

  // Sort: items with most activity first
  items.sort((a, b) => (b.received + b.shipped) - (a.received + a.shipped))

  return {
    items,
    totalsNewsTrack,
    totalsLostsTrack,
    totalsRead: totalsNewsTrack + totalsLostsTrack,
    rawNewsTrack,
    rawLostsTrack,
    rawRead: rawNewsTrack + rawLostsTrack,
    lastLogTime,
    lostCount,
  }
}

// ---------------------------------------------------------------------------
// Inventory reconciliation stats (live, not from snapshot)
// ---------------------------------------------------------------------------

/**
 * Derives reconciliation stats from the live Zoho↔Senitron join.
 * Reuses getItemsWithSenitron() — no logic is duplicated.
 *
 * Replaces the old shipment-specific reconciliation gauges on the dashboard
 * while shipment tables remain empty.
 */
export async function getReconciliationStats(): Promise<ReconciliationStats> {
  const items = await getItemsWithSenitron()

  const tracked = items.filter((i) => i.synced_with_senitron)
  const matched = tracked.filter((i) => i.difference === 0)
  const missing = tracked.filter((i) => i.difference !== null && i.difference > 0)
  const excess = tracked.filter((i) => i.difference !== null && i.difference < 0)

  return {
    tracked: tracked.length,
    matched: matched.length,
    matchedPct: tracked.length > 0 ? Math.round((matched.length / tracked.length) * 100) : 0,
    missing: missing.length,
    excess: excess.length,
  }
}

// ---------------------------------------------------------------------------
// Analytics overview page data
// ---------------------------------------------------------------------------

/**
 * Match percentage between two quantities, mirroring old frontend logic:
 *   match = floor(min/max * 100)  — 100 when both are 0, 0 when max=0 and min≠0.
 */
function computeMatchPct(item: ItemWithSenitron): number {
  if (!item.synced_with_senitron || item.senitron_qty === null) return -1
  const a = item.stock_on_hand
  const b = item.senitron_qty
  const max = Math.max(a, b)
  const min = Math.min(a, b)
  return max !== 0 ? Math.floor((min / max) * 100) : a === 0 && b === 0 ? 100 : 0
}

export type PieSlice = { label: string; count: number; color: string }

export type AnalyticsPageData = {
  /** Total items tracked in both Zoho and Senitron */
  tracked: number
  /** Items where Zoho qty === Senitron qty (difference === 0) */
  matched: number
  /** tracked items where difference > 0 (Senitron has more) */
  missing: number
  /** tracked items where difference < 0 (Zoho has more) */
  excess: number

  // ── Per-card filtered quantity sums (for stat card sub-stats) ──────────
  /** Sum of stock_on_hand / senitron_qty for synced items */
  trackedOnHand: number
  trackedRfid: number
  /** Sum for diff === 0 && synced items */
  matchedOnHand: number
  matchedRfid: number
  /** Sum for diff < 0 && synced && !ignore_errors (Zoho > RFID) */
  missingOnHand: number
  missingRfid: number
  /** Sum for diff > 0 && synced && !ignore_errors (RFID > Zoho) */
  excessOnHand: number
  excessRfid: number

  // ── Gauge stats (quantity-based, mirrors old percentage/totalErrors) ────
  /**
   * floor(((tOnHand - errors) / tOnHand) × 100) where tOnHand is the
   * sum of stock_on_hand for synced && !ignore_errors items and errors is
   * the total absolute quantity mismatch across all non-ignored mismatches.
   */
  gaugePct: number
  /** Total absolute quantity mismatch (sum of |diff| for non-ignored mismatches) */
  gaugeMismatches: number
  /** tOnHand − gaugeMismatches */
  gaugeCorrect: number
  /** Sum of stock_on_hand for all synced items (gauge table "On Hand" row) */
  gaugeOnHand: number
  /** Sum of senitron_qty for all synced items (gauge table "RFID Count" row) */
  gaugeRfidCount: number

  /** Pie chart slices: items bucketed by per-item match % */
  pieSlices: PieSlice[]
  /** Last 20 timeline events across all items */
  timeline: Awaited<ReturnType<typeof getRecentTimeline>>
  /**
   * Full enriched item list, serialized to the client so modal filtering
   * can happen without an additional network round-trip.
   */
  items: ItemWithSenitron[]
}

const PIE_BUCKETS: { label: string; color: string; test: (pct: number) => boolean }[] = [
  { label: "100%",   color: "#22c55e", test: (p) => p === 100 },
  { label: "90–99%", color: "#4ade80", test: (p) => p >= 90 && p < 100 },
  { label: "80–89%", color: "#38bdf8", test: (p) => p >= 80 && p < 90 },
  { label: "70–79%", color: "#818cf8", test: (p) => p >= 70 && p < 80 },
  { label: "60–69%", color: "#facc15", test: (p) => p >= 60 && p < 70 },
  { label: "50–59%", color: "#fb923c", test: (p) => p >= 50 && p < 60 },
  { label: "<50%",   color: "#f87171", test: (p) => p >= 0  && p < 50 },
]

export async function getAnalyticsPageData(): Promise<AnalyticsPageData> {
  const [items, timeline] = await Promise.all([
    getItemsWithSenitron(),
    getRecentTimeline(20),
  ])

  const trackedItems  = items.filter((i) => i.synced_with_senitron)
  const matchedItems  = trackedItems.filter((i) => i.difference === 0)
  // diff < 0 → Zoho > RFID → RFID is "missing" relative to Zoho records
  const missingItems  = trackedItems.filter(
    (i) => i.difference !== null && i.difference < 0 && !i.ignore_errors
  )
  // diff > 0 → RFID > Zoho → RFID has "excess" compared to Zoho records
  const excessItems   = trackedItems.filter(
    (i) => i.difference !== null && i.difference > 0 && !i.ignore_errors
  )

  // ── Per-card quantity sums ──────────────────────────────────────────────
  const sum = (arr: ItemWithSenitron[], fn: (i: ItemWithSenitron) => number) =>
    arr.reduce((s, i) => s + fn(i), 0)

  const trackedOnHand  = sum(trackedItems, (i) => i.stock_on_hand)
  const trackedRfid    = sum(trackedItems, (i) => i.senitron_qty ?? 0)
  const matchedOnHand  = sum(matchedItems, (i) => i.stock_on_hand)
  const matchedRfid    = sum(matchedItems, (i) => i.senitron_qty ?? 0)
  const missingOnHand  = sum(missingItems, (i) => i.stock_on_hand)
  const missingRfid    = sum(missingItems, (i) => i.senitron_qty ?? 0)
  const excessOnHand   = sum(excessItems,  (i) => i.stock_on_hand)
  const excessRfid     = sum(excessItems,  (i) => i.senitron_qty ?? 0)

  // ── Gauge: quantity-based percentage (mirrors old percentage/totalErrors) ─
  // errors = |zoho - rfid| for items where zoho > rfid  +  |rfid - zoho| for items where rfid > zoho
  // For missingItems (diff<0): stock_on_hand > senitron_qty → missingOnHand - missingRfid
  // For excessItems  (diff>0): senitron_qty > stock_on_hand → excessRfid - excessOnHand
  const gaugeMismatches = (missingOnHand - missingRfid) + (excessRfid - excessOnHand)
  // tOnHand = sum of stock_on_hand for synced && !ignore_errors items
  const noIgnoreItems   = trackedItems.filter((i) => !i.ignore_errors)
  const tOnHand         = sum(noIgnoreItems, (i) => i.stock_on_hand)
  const gaugeCorrect    = tOnHand - gaugeMismatches
  const gaugePct        = tOnHand > 0
    ? Math.floor(((tOnHand - gaugeMismatches) / tOnHand) * 100)
    : 0

  // ── Pie slices ─────────────────────────────────────────────────────────
  const bucketCounts = PIE_BUCKETS.map((b) => ({
    label: b.label,
    color: b.color,
    count: trackedItems.filter((i) => b.test(computeMatchPct(i))).length,
  })).filter((b) => b.count > 0)

  return {
    tracked: trackedItems.length,
    matched: matchedItems.length,
    missing: missingItems.length,
    excess:  excessItems.length,
    trackedOnHand,
    trackedRfid,
    matchedOnHand,
    matchedRfid,
    missingOnHand,
    missingRfid,
    excessOnHand,
    excessRfid,
    gaugePct,
    gaugeMismatches,
    gaugeCorrect,
    gaugeOnHand:    trackedOnHand,
    gaugeRfidCount: trackedRfid,
    pieSlices: bucketCounts,
    timeline,
    items,
  }
}

// ---------------------------------------------------------------------------
// Lightweight lost-today count for sidebar badge
// ---------------------------------------------------------------------------

/**
 * Returns today's lost-item count for the sidebar badge.
 * Shares logic with getDailyAssetActivity but skips the full item enrichment.
 */
export async function getLostTodayCount(): Promise<number> {
  const today = new Date().toISOString().slice(0, 10)
  const result = await getDailyAssetActivity(today)
  return result.lostCount
}
