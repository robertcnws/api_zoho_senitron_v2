import { createClient } from "@/lib/supabase/server"
import { DB_TABLES, type Notification, type NotificationUser } from "@/types/database"

/**
 * Returns the count of unread notification_user rows.
 *
 * NOTE: Until the user migration (Step 9) maps api_zoho_loginuser.id to
 * Supabase Auth UUIDs, this returns the total unread count across ALL users.
 * After migration, pass the authenticated user's username to filter per-user.
 */
export async function getUnreadNotificationCount(username?: string): Promise<number> {
  const supabase = await createClient()

  let query = supabase
    .from(DB_TABLES.notificationUser)
    .select("id", { count: "exact", head: true })
    .eq("read", false)

  if (username) query = query.eq("username", username)

  const { count, error } = await query
  if (error) throw new Error(`getUnreadNotificationCount: ${error.message}`)
  return count ?? 0
}

export async function getRecentNotifications(limit = 20): Promise<Notification[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from(DB_TABLES.notification)
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit)

  if (error) throw new Error(`getRecentNotifications: ${error.message}`)
  return (data ?? []) as Notification[]
}

export async function getNotificationUsers(
  username: string,
  options: { onlyUnread?: boolean; limit?: number } = {}
): Promise<NotificationUser[]> {
  const { onlyUnread = false, limit = 50 } = options
  const supabase = await createClient()

  let query = supabase
    .from(DB_TABLES.notificationUser)
    .select("*")
    .eq("username", username)
    .order("created_at", { ascending: false })
    .limit(limit)

  if (onlyUnread) query = query.eq("read", false)

  const { data, error } = await query
  if (error) throw new Error(`getNotificationUsers: ${error.message}`)
  return (data ?? []) as NotificationUser[]
}
