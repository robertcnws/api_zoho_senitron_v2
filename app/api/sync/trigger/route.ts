/**
 * POST /api/sync/trigger
 *
 * Auth-gated manual sync trigger. Validates config eagerly, then fires the
 * zoho-items cron endpoint in the background (fire-and-forget) so the
 * response returns immediately.
 *
 * The `api_zoho_manualupdatingjobs.is_running` flag is managed by the
 * cron job itself. The dashboard's SyncStatusBanner picks up the state
 * change via Supabase Realtime and refreshes automatically.
 *
 * Security: requires an active Supabase Auth session (SSR cookie).
 *
 * Error responses:
 *   401 — no authenticated session
 *   503 — required env vars not configured (CRON_SECRET or ZOHO_*)
 *   202 — trigger accepted, cron job running in background
 */

import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(req: NextRequest) {
  // 1. Auth check
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    console.error("[sync/trigger] Unauthenticated request")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // 2. Validate CRON_SECRET
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) {
    console.error("[sync/trigger] CRON_SECRET is not set — cannot trigger sync")
    return NextResponse.json(
      { error: "Sync is not configured: CRON_SECRET is missing from .env" },
      { status: 503 }
    )
  }

  // 3. Validate main-load bearer token
  if (!process.env.MAIN_LOAD_BEARER_TOKEN) {
    console.error("[sync/trigger] MAIN_LOAD_BEARER_TOKEN is not set")
    return NextResponse.json(
      { error: "Sync is not configured: MAIN_LOAD_BEARER_TOKEN is missing from .env" },
      { status: 503 }
    )
  }

  // 4. Build self-call URL from the incoming request's host header.
  //    This is more reliable than NEXT_PUBLIC_SITE_URL which may have a
  //    stale port in development (e.g. 3000 when the server is on 3001).
  const host = req.headers.get("host") ?? "localhost:3000"
  const proto = req.headers.get("x-forwarded-proto") ?? "http"
  const cronUrl = `${proto}://${host}/api/cron/zoho-items`

  console.log(`[sync/trigger] Firing cron job: ${cronUrl} (user: ${user.email})`)

  // 5. Fire-and-forget — the cron job is long-running; don't await it
  fetch(cronUrl, {
    method: "GET",
    headers: { Authorization: `Bearer ${cronSecret}` },
  }).catch((err) =>
    console.error("[sync/trigger] Fire-and-forget fetch failed:", err)
  )

  return NextResponse.json({ ok: true }, { status: 202 })
}
