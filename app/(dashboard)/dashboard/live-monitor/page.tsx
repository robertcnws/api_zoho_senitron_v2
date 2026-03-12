import { getSyncStatus } from "@/lib/data/sync"
import { getDailyAssetActivity, getReconciliationStats } from "@/lib/data/dashboard"

import { SyncStatusBanner }      from "@/features/sync/SyncStatusBanner"
import { DateFilter }            from "@/features/dashboard/DateFilter"
import { LostItemsAlert }        from "@/features/dashboard/LostItemsAlert"
import { LiveMonitorDashboard }  from "@/features/dashboard/LiveMonitorDashboard"
import { PageHeader }            from "@/components/ui/PageHeader"

export const metadata = { title: "Live Monitor" }

type Props = {
  searchParams: Promise<{ date?: string }>
}

function todayUTC(): string {
  return new Date().toISOString().slice(0, 10)
}

export default async function LiveMonitorPage({ searchParams }: Props) {
  const { date } = await searchParams
  const selectedDate = date ?? todayUTC()

  const [sync, dailyActivity, reconStats] = await Promise.all([
    getSyncStatus(),
    getDailyAssetActivity(selectedDate),
    getReconciliationStats(),
  ])

  return (
    <main className="p-4 sm:p-6 space-y-4 sm:space-y-6">

      <div className="flex items-start justify-between gap-6 flex-wrap">
        <PageHeader
          title="Live Monitor"
          subtitle="Daily RFID activity and shipment reconciliation"
        />
        <LostItemsAlert count={dailyActivity.lostCount} />
      </div>

      {/* Date picker — filters all daily sections */}
      <DateFilter selectedDate={selectedDate} />

      {/* Interactive dashboard — main grid + bottom tables + modals */}
      <LiveMonitorDashboard
        dailyActivity={dailyActivity}
        reconStats={reconStats}
        selectedDate={selectedDate}
      />

      <SyncStatusBanner
        lastSyncTime={sync.lastSyncTime}
        isRunning={sync.isRunning}
      />

    </main>
  )
}
