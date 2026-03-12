/**
 * Server-side user profile helpers.
 *
 * Loads the api_zoho_loginuser row linked to the currently authenticated
 * Supabase Auth user. This is the source of truth for roles and permissions
 * (is_staff, is_superuser).
 *
 * Usage (Server Component or Route Handler):
 *   const profile = await getCurrentUserProfile()
 *   if (!profile?.isStaff) redirect("/dashboard")
 */

import { createClient as createServerClient } from "@/lib/supabase/server"
import { createClient as createServiceClient } from "@/lib/supabase/service"
import { DB_TABLES } from "@/types/database"

export type UserProfile = {
  /** api_zoho_loginuser.id (integer PK) */
  id: number
  /** auth.users.id (UUID) */
  authUuid: string
  username: string
  email: string
  firstName: string
  lastName: string
  isStaff: boolean
  isSuperuser: boolean
  phoneNumber: string | null
}

/**
 * Returns the profile for the currently authenticated user, or null if
 * - not logged in
 * - no matching loginuser row (auth_uuid not yet linked — run migration 001)
 *
 * Uses the SSR client (cookie session) — safe to call in Server Components
 * and Route Handlers.
 */
export async function getCurrentUserProfile(): Promise<UserProfile | null> {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  return getProfileByAuthUuid(user.id)
}

/**
 * Returns a profile by auth UUID using the service-role client.
 * Use in Route Handlers that already validated the user separately.
 */
export async function getProfileByAuthUuid(authUuid: string): Promise<UserProfile | null> {
  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from(DB_TABLES.loginUser)
    .select("id, auth_uuid, username, email, first_name, last_name, is_staff, is_superuser, phone_number")
    .eq("auth_uuid", authUuid)
    .single()

  if (error || !data) return null

  return {
    id: data.id as number,
    authUuid: data.auth_uuid as string,
    username: data.username as string,
    email: data.email as string,
    firstName: data.first_name as string,
    lastName: data.last_name as string,
    isStaff: data.is_staff as boolean,
    isSuperuser: data.is_superuser as boolean,
    phoneNumber: data.phone_number as string | null,
  }
}
