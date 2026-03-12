"use client"

import { useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useTableSubscription } from "./useTableSubscription"
import { DB_TABLES } from "@/types/database"

type Options = {
  /** Initial unread count fetched server-side — prevents flash on load */
  initialCount: number
}

type Return = {
  unreadCount: number
}

/**
 * Subscribes to notification tables and maintains an unread count in local state.
 *
 * Behaviour:
 * - New notification INSERT  → optimistically increments unreadCount by 1
 * - NotificationUser UPDATE  → calls router.refresh() so the Server Component
 *   re-fetches the accurate count (handles mark-as-read)
 *
 * NOTE: username-level filtering is not yet applied because the user migration
 * (api_zoho_loginuser → Supabase Auth) has not been completed. The count
 * currently reflects all users. Tighten after Step 9.
 *
 * RLS prerequisite:
 *   ALTER TABLE api_senitron_notification ENABLE ROW LEVEL SECURITY;
 *   ALTER TABLE api_senitron_notificationuser ENABLE ROW LEVEL SECURITY;
 *   CREATE POLICY "authenticated_select" ON api_senitron_notification FOR SELECT TO authenticated USING (true);
 *   CREATE POLICY "own_rows_select" ON api_senitron_notificationuser FOR SELECT TO authenticated USING (true);
 *   ALTER PUBLICATION supabase_realtime ADD TABLE api_senitron_notification, api_senitron_notificationuser;
 */
export function useNotifications({ initialCount }: Options): Return {
  const router = useRouter()
  const [unreadCount, setUnreadCount] = useState(initialCount)

  // New notification created → increment badge optimistically
  const onNewNotification = useCallback(() => {
    setUnreadCount((c) => c + 1)
  }, [])

  // Notification read state changed → re-fetch accurate count from server
  const onReadStateChange = useCallback(() => {
    router.refresh()
  }, [router])

  useTableSubscription({
    table: DB_TABLES.notification,
    onchange: (payload) => {
      if (payload.eventType === "INSERT") onNewNotification()
    },
  })

  useTableSubscription({
    table: DB_TABLES.notificationUser,
    onchange: (payload) => {
      if (payload.eventType === "UPDATE") onReadStateChange()
    },
  })

  return { unreadCount }
}
