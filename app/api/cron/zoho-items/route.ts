/**
 * Cron: Sync Zoho Inventory Items via main-load middleware API.
 *
 * Vercel Cron invokes this via GET with the Authorization header.
 * Schedule defined in vercel.json (Mon-Sat every 5 min, Sun every 2 hours).
 *
 * Data source: main-load-data.newwindowsystem.net (not Zoho directly).
 * Auth: MAIN_LOAD_BEARER_TOKEN static token (set in .env).
 *
 * Behavior:
 * - Reads last sync cursor from api_zoho_jobsupdatingtimes
 * - Fetches items modified since that cursor date (incremental sync)
 * - If no cursor exists (first run), performs a full sync (all pages)
 * - Upserts items and creates timeline rows in Supabase
 *
 * Security: requires Authorization: Bearer <CRON_SECRET>
 */

import { NextRequest, NextResponse } from "next/server"
import { syncZohoItems } from "@/lib/zoho/sync/items"
import { createClient } from "@/lib/supabase/service"
import { DB_TABLES } from "@/types/database"

export const runtime = "nodejs"
export const maxDuration = 300

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const auth = req.headers.get("authorization")
  return auth === `Bearer ${secret}`
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    // Read last sync cursor
    const supabase = createClient()
    const { data: lastJob } = await supabase
      .from(DB_TABLES.zohoJobsUpdatingTimes)
      .select("last_updated")
      .order("last_updated", { ascending: false })
      .limit(1)
      .single()

    const updatedSince = lastJob?.last_updated
      ? new Date(lastJob.last_updated)
      : undefined

    console.log(`[cron/zoho-items] starting sync, updatedSince=${updatedSince?.toISOString() ?? "full"}`)

    // Run sync — calls main-load API, no Zoho OAuth needed
    const result = await syncZohoItems({ updatedSince })

    return NextResponse.json({
      ok: true,
      changed: result.changed,
      itemsProcessed: result.itemsProcessed,
      updatedSince: updatedSince?.toISOString() ?? null,
      error: result.error ?? null,
    })
  } catch (err) {
    console.error("[cron/zoho-items]", err)
    return NextResponse.json(
      { ok: false, error: String(err) },
      { status: 500 }
    )
  }
}
