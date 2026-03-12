/**
 * Main Analytics Overview — the primary dashboard entry point.
 *
 * Server component: fetches data, then delegates interactive rendering
 * (stat card clicks, pie segment clicks, modals) to AnalyticsDashboard.
 */

import { getCurrentUserProfile } from "@/lib/auth/profile"
import { getAnalyticsPageData } from "@/lib/data/dashboard"
import { getSyncStatus } from "@/lib/data/sync"

import { DashboardHeader } from "@/features/dashboard/DashboardHeader"
import { AnalyticsDashboard } from "@/features/dashboard/AnalyticsDashboard"
import { SyncStatusBanner } from "@/features/sync/SyncStatusBanner"

export const metadata = { title: "Analytics" }

export default async function DashboardPage() {
  const [analytics, sync, profile] = await Promise.all([
    getAnalyticsPageData(),
    getSyncStatus(),
    getCurrentUserProfile(),
  ])

  return (
    <main className="p-4 sm:p-6 space-y-4 sm:space-y-6">

      {/* Greeting + sync status header */}
      <DashboardHeader
        firstName={profile?.firstName ?? ""}
        lastName={profile?.lastName ?? ""}
        isRunning={sync.isRunning}
        lastSyncTime={sync.lastSyncTime}
      />

      {/* Interactive analytics section (stat cards + gauge + pie + timeline + modals) */}
      <AnalyticsDashboard data={analytics} />

      {/* Sync status banner */}
      <SyncStatusBanner
        lastSyncTime={sync.lastSyncTime}
        isRunning={sync.isRunning}
      />

    </main>
  )
}
