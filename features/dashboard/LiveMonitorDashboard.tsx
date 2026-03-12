"use client"

/**
 * Client wrapper for the Live Monitor page.
 *
 * Mirrors the AnalyticsDashboard pattern: server page fetches data,
 * passes it here, this component owns all interactive state — modal open/close,
 * which item is selected for serial detail.
 *
 * Renders:
 *   Row 1: ShippedLogsStub (8/12) + right column widgets (4/12)
 *   Row 2: DailyActivitySection + DailyActivityTable (equal halves)
 *   Modals: ItemsSummaryModal + SerialDetailModal
 */

import { useState, useCallback } from "react"
import type { DailyActivityResult, ReconciliationStats, DailyItemActivity } from "@/lib/data/dashboard"

import { ShippedLogsStub }        from "./ShippedLogsStub"
import { ItemsReadWidget }        from "./ItemsReadWidget"
import { ItemsTotalsWidget }      from "./ItemsTotalsWidget"
import { ReconciliationWidget }   from "./ReconciliationWidget"
import { DailyActivitySection }   from "./DailyActivitySection"
import { DailyActivityTable }     from "./DailyActivityTable"
import { ItemsSummaryModal }      from "./ItemsSummaryModal"
import { SerialDetailModal }      from "./SerialDetailModal"

type Props = {
  dailyActivity: DailyActivityResult
  reconStats: ReconciliationStats
  selectedDate: string
}

type SummaryModal = { open: boolean; mode: "received" | "shipped" }
type SerialModal  = { open: boolean; item: DailyItemActivity | null }

const SUMMARY_CLOSED: SummaryModal = { open: false, mode: "received" }
const SERIAL_CLOSED:  SerialModal  = { open: false, item: null }

export function LiveMonitorDashboard({ dailyActivity, reconStats, selectedDate }: Props) {
  const [summaryModal, setSummaryModal] = useState<SummaryModal>(SUMMARY_CLOSED)
  const [serialModal,  setSerialModal]  = useState<SerialModal>(SERIAL_CLOSED)

  const openSerialModal = useCallback((item: DailyItemActivity) => {
    setSerialModal({ open: true, item })
  }, [])

  const closeSummaryModal = useCallback(() => setSummaryModal(SUMMARY_CLOSED), [])
  const closeSerialModal  = useCallback(() => setSerialModal(SERIAL_CLOSED),  [])

  return (
    <>
      {/* Main two-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

        {/* Left 8/12: Shipped Logs (stub until shipment sync is live) */}
        <div className="lg:col-span-8">
          <ShippedLogsStub />
        </div>

        {/* Right 4/12: Widgets stack */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <ItemsReadWidget date={selectedDate} total={dailyActivity.rawRead} />
          <ItemsTotalsWidget
            received={dailyActivity.rawNewsTrack}
            shipped={dailyActivity.rawLostsTrack}
            onReceivedClick={() => setSummaryModal({ open: true, mode: "received" })}
            onShippedClick={() => setSummaryModal({ open: true, mode: "shipped" })}
          />
          <ReconciliationWidget {...reconStats} />
        </div>
      </div>

      {/* Bottom row: per-SKU activity card + searchable serial table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <DailyActivitySection
          items={dailyActivity.items}
          lastLogTime={dailyActivity.lastLogTime}
          onDetailsClick={openSerialModal}
        />
        <DailyActivityTable
          items={dailyActivity.items}
          date={selectedDate}
        />
      </div>

      {/* Modals */}
      <ItemsSummaryModal
        open={summaryModal.open}
        onClose={closeSummaryModal}
        mode={summaryModal.mode}
        items={dailyActivity.items}
        lastLogTime={dailyActivity.lastLogTime}
        onDetailsClick={openSerialModal}
      />
      <SerialDetailModal
        open={serialModal.open}
        onClose={closeSerialModal}
        item={serialModal.item}
        date={selectedDate}
      />
    </>
  )
}
