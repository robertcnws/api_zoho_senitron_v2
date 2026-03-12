"use client"

import { useEffect, useRef } from "react"
import { createClient } from "@/lib/supabase/client"
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js"

export type TableChangePayload = RealtimePostgresChangesPayload<Record<string, unknown>>

type Options = {
  /** Table name exactly as it appears in Supabase (e.g. DB_TABLES.zohoJobsUpdatingTimes) */
  table: string
  schema?: string
  /** Optional PostgREST filter string, e.g. "username=eq.alice" */
  filter?: string
  onchange: (payload: TableChangePayload) => void
  /** Set to false to disable the subscription without unmounting the component */
  enabled?: boolean
}

/**
 * Subscribes to INSERT/UPDATE/DELETE events on a single Supabase table.
 *
 * - The subscription is created once and only re-created if table/schema/filter change.
 * - The onchange callback is stored in a ref so callers don't need to memoize it.
 * - Requires RLS + the table added to the supabase_realtime publication.
 */
export function useTableSubscription({
  table,
  schema = "public",
  filter,
  onchange,
  enabled = true,
}: Options) {
  // Store latest callback in a ref so we never re-subscribe just because the
  // callback reference changed (e.g. inline arrow functions in the caller).
  const callbackRef = useRef(onchange)
  useEffect(() => {
    callbackRef.current = onchange
  })

  useEffect(() => {
    if (!enabled) return

    const supabase = createClient()
    const channelName = `realtime:${schema}:${table}${filter ? `:${filter}` : ""}`

    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema,
          table,
          ...(filter ? { filter } : {}),
        },
        (payload) => callbackRef.current(payload)
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [table, schema, filter, enabled]) // onchange intentionally excluded — handled via ref
}
