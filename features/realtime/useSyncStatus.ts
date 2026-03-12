"use client"

import { useRouter } from "next/navigation"
import { useCallback } from "react"
import { useTableSubscription } from "./useTableSubscription"
import { DB_TABLES } from "@/types/database"

/**
 * Subscribes to sync state tables and calls router.refresh() on any change.
 *
 * Watches:
 *   - api_zoho_jobsupdatingtimes  → last successful sync timestamp
 *   - api_zoho_manualupdatingjobs → is_running flag (sync lock)
 *
 * router.refresh() re-runs the nearest Server Component data fetch so the
 * dashboard reflects the new state without a full page reload.
 *
 * RLS prerequisite (run in Supabase SQL editor):
 *   ALTER TABLE api_zoho_jobsupdatingtimes ENABLE ROW LEVEL SECURITY;
 *   ALTER TABLE api_zoho_manualupdatingjobs ENABLE ROW LEVEL SECURITY;
 *   CREATE POLICY "authenticated_select" ON api_zoho_jobsupdatingtimes FOR SELECT TO authenticated USING (true);
 *   CREATE POLICY "authenticated_select" ON api_zoho_manualupdatingjobs FOR SELECT TO authenticated USING (true);
 *   ALTER PUBLICATION supabase_realtime ADD TABLE api_zoho_jobsupdatingtimes, api_zoho_manualupdatingjobs;
 */
export function useSyncStatus() {
  const router = useRouter()
  const refresh = useCallback(() => router.refresh(), [router])

  useTableSubscription({
    table: DB_TABLES.zohoJobsUpdatingTimes,
    onchange: refresh,
  })

  useTableSubscription({
    table: DB_TABLES.zohoManualUpdatingJobs,
    onchange: refresh,
  })
}
