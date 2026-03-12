"use client"

/**
 * Client wrapper for the analytics overview.
 *
 * Owns all modal state. Receives pre-fetched AnalyticsPageData (including the
 * full ItemWithSenitron list) from the server page and passes onClick handlers
 * down to stat cards and the donut chart.
 *
 * Filtering mirrors old OverviewAnalyticsView onClick handlers exactly:
 *   - SKU Tracked     → synced_with_senitron
 *   - SKU Matched 100%→ synced + difference === 0
 *   - SKU Missing     → synced + difference > 0 + !ignore_errors
 *   - SKU Excess      → synced + difference < 0 + !ignore_errors
 *   - Pie segment N   → synced + per-item matchPct falls in bucket N's range
 */

import { useState, useCallback } from "react"
import type { AnalyticsPageData } from "@/lib/data/dashboard"
import type { ItemWithSenitron } from "@/lib/data/items"

import { AnalyticsStatCards }       from "./AnalyticsStatCards"
import { MatchGaugeCard }           from "./MatchGaugeCard"
import { AnalyticsPieChart }        from "./AnalyticsPieChart"
import { ItemsTimeline }            from "./ItemsTimeline"
import { ItemsModal }               from "./ItemsModal"
import { TrackedInventoryTable }    from "./TrackedInventoryTable"

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Per-item match percentage — mirrors old processingNumbers() */
function matchPct(item: ItemWithSenitron): number {
  if (!item.synced_with_senitron || item.senitron_qty === null) return -1
  const a = item.stock_on_hand
  const b = item.senitron_qty
  const max = Math.max(a, b)
  const min = Math.min(a, b)
  return max !== 0 ? Math.floor((min / max) * 100) : a === 0 && b === 0 ? 100 : 0
}

// Pie bucket definitions keyed by the slice label produced in lib/data/dashboard.ts
// Label → { modal title, filter predicate }
const PIE_BUCKET_MAP: Record<string, { modalTitle: string; test: (pct: number) => boolean }> = {
  "100%":   { modalTitle: "SKUs Matched 100 %",                  test: (p) => p === 100 },
  "90–99%": { modalTitle: "SKUs Matched between 90 % and 100 %", test: (p) => p >= 90 && p < 100 },
  "80–89%": { modalTitle: "SKUs Matched between 80 % and 90 %",  test: (p) => p >= 80 && p < 90 },
  "70–79%": { modalTitle: "SKUs Matched between 70 % and 80 %",  test: (p) => p >= 70 && p < 80 },
  "60–69%": { modalTitle: "SKUs Matched between 60 % and 70 %",  test: (p) => p >= 60 && p < 70 },
  "50–59%": { modalTitle: "SKUs Matched between 50 % and 60 %",  test: (p) => p >= 50 && p < 60 },
  "<50%":   { modalTitle: "SKUs Matched less than 50 %",         test: (p) => p >= 0  && p < 50  },
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

type ModalState = {
  open: boolean
  title: string
  items: ItemWithSenitron[]
}

const CLOSED: ModalState = { open: false, title: "", items: [] }

type Props = {
  data: AnalyticsPageData
}

export function AnalyticsDashboard({ data }: Props) {
  const [modal, setModal] = useState<ModalState>(CLOSED)

  const openModal = useCallback((title: string, items: ItemWithSenitron[]) => {
    setModal({ open: true, title, items })
  }, [])

  const closeModal = useCallback(() => setModal(CLOSED), [])

  // Stat card handlers — filters match old OverviewAnalyticsView onClick handlers
  const onTrackedClick = useCallback(() => {
    openModal(
      "SKUs Tracked",
      data.items.filter((i) => i.synced_with_senitron)
    )
  }, [data.items, openModal])

  const onMatchedClick = useCallback(() => {
    openModal(
      "SKUs Matched 100%",
      data.items.filter((i) => i.synced_with_senitron && i.difference === 0)
    )
  }, [data.items, openModal])

  const onMissingClick = useCallback(() => {
    openModal(
      "SKUs with missing Items",
      data.items.filter(
        (i) => i.synced_with_senitron && i.difference !== null && i.difference > 0 && !i.ignore_errors
      )
    )
  }, [data.items, openModal])

  const onExcessClick = useCallback(() => {
    openModal(
      "SKUs with excess Items",
      data.items.filter(
        (i) => i.synced_with_senitron && i.difference !== null && i.difference < 0 && !i.ignore_errors
      )
    )
  }, [data.items, openModal])

  // Pie segment handler — sliceIndex is the index into data.pieSlices (non-empty
  // buckets only). We look up the bucket definition by the slice's label string.
  const onSegmentClick = useCallback((sliceIndex: number) => {
    const slice = data.pieSlices[sliceIndex]
    if (!slice) return

    const bucket = PIE_BUCKET_MAP[slice.label]
    if (!bucket) return

    const filteredItems = data.items.filter(
      (i) => i.synced_with_senitron && bucket.test(matchPct(i))
    )

    openModal(bucket.modalTitle, filteredItems)
  }, [data.items, data.pieSlices, openModal])

  return (
    <>
      {/* Row 1: 4 stat cards — 2 cols on sm, 4 cols on md+ */}
      <AnalyticsStatCards
        tracked={data.tracked}
        matched={data.matched}
        missing={data.missing}
        excess={data.excess}
        trackedRfid={data.trackedRfid}
        trackedOnHand={data.trackedOnHand}
        matchedRfid={data.matchedRfid}
        matchedOnHand={data.matchedOnHand}
        missingRfid={data.missingRfid}
        missingOnHand={data.missingOnHand}
        excessRfid={data.excessRfid}
        excessOnHand={data.excessOnHand}
        onTrackedClick={onTrackedClick}
        onMatchedClick={onMatchedClick}
        onMissingClick={onMissingClick}
        onExcessClick={onExcessClick}
      />

      {/*
        Row 2: THREE equal columns — matches old_frontend Box flexDirection row.
        MatchGauge card | Pie chart | Items timeline
        All share the row equally on md+; stacked on xs.
      */}
      <div className="flex flex-col xl:flex-row gap-4 items-stretch">
        <div className="flex-1 min-w-0">
          <MatchGaugeCard
            tracked={data.tracked}
            gaugePct={data.gaugePct}
            gaugeMismatches={data.gaugeMismatches}
            gaugeCorrect={data.gaugeCorrect}
            gaugeOnHand={data.gaugeOnHand}
            gaugeRfidCount={data.gaugeRfidCount}
          />
        </div>
        <div className="flex-1 min-w-0">
          <AnalyticsPieChart
            slices={data.pieSlices}
            total={data.tracked}
            onSegmentClick={onSegmentClick}
          />
        </div>
        <div className="flex-1 min-w-0">
          <ItemsTimeline items={data.timeline} />
        </div>
      </div>

      {/* Row 3: Full-width tracked inventory table — matches old ItemListShortView */}
      <TrackedInventoryTable items={data.items} />

      {/* Modal */}
      <ItemsModal
        open={modal.open}
        onClose={closeModal}
        title={modal.title}
        items={modal.items}
      />
    </>
  )
}
