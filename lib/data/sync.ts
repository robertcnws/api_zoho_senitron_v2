import { createClient } from "@/lib/supabase/server"
import { DB_TABLES, type JobsUpdatingTimes, type ManualUpdatingJobs } from "@/types/database"

export async function getLastSyncTime(): Promise<string | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from(DB_TABLES.zohoJobsUpdatingTimes)
    .select("last_updated")
    .order("id", { ascending: false })
    .limit(1)
    .single()

  if (error && error.code !== "PGRST116") throw new Error(`getLastSyncTime: ${error.message}`)
  return (data as JobsUpdatingTimes | null)?.last_updated ?? null
}

export async function getSyncLockState(): Promise<ManualUpdatingJobs | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from(DB_TABLES.zohoManualUpdatingJobs)
    .select("*")
    .limit(1)
    .single()

  if (error && error.code !== "PGRST116") throw new Error(`getSyncLockState: ${error.message}`)
  return (data as ManualUpdatingJobs | null)
}

export async function getSyncStatus() {
  const [lastSyncTime, lockState] = await Promise.all([
    getLastSyncTime(),
    getSyncLockState(),
  ])

  return {
    lastSyncTime,
    isRunning: lockState?.is_running ?? false,
    lockLastUpdated: lockState?.last_updated ?? null,
  }
}
