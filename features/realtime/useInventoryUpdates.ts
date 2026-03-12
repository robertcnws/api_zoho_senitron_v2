"use client"

import { useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useTableSubscription } from "./useTableSubscription"
import { DB_TABLES } from "@/types/database"

/**
 * Subscribes to api_zoho_zohoinventoryitem and triggers a single debounced
 * router.refresh() after a burst of changes settles.
 *
 * Why debounced: sync jobs write many rows in quick succession. Without
 * debouncing, each row insert/update would fire a separate refresh.
 * With a 2s debounce, an entire sync run triggers exactly one refresh.
 *
 * router.refresh() is used (not local state) because the visible data is
 * aggregate counts computed server-side — there is no meaningful way to
 * derive the new totals from a single row change event.
 */
export function useInventoryUpdates(debounceMs = 2000) {
  const router = useRouter()
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const debouncedRefresh = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => router.refresh(), debounceMs)
  }, [router, debounceMs])

  useTableSubscription({
    table: DB_TABLES.zohoInventoryItem,
    onchange: debouncedRefresh,
  })
}
