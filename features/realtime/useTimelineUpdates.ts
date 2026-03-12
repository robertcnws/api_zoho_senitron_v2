"use client"

import { useTableSubscription, type TableChangePayload } from "./useTableSubscription"
import { DB_TABLES } from "@/types/database"

type Options = {
  onchange: (payload: TableChangePayload) => void
  /** Optional PostgREST filter, e.g. "item_number=eq.3154577000000464977" */
  filter?: string
  enabled?: boolean
}

/**
 * Subscribes to api_senitron_timelineitem and calls onchange on any event.
 *
 * Intentionally callback-based rather than opinionated about refresh vs local
 * state — the caller decides. A timeline list view would likely append the new
 * row to local state; a summary count would call router.refresh().
 *
 * Not wired to any page yet. Use when a timeline view is built.
 */
export function useTimelineUpdates({ onchange, filter, enabled = true }: Options) {
  useTableSubscription({
    table: DB_TABLES.timelineItem,
    onchange,
    filter,
    enabled,
  })
}
