/**
 * Supabase service-role client.
 *
 * Uses SUPABASE_SERVICE_ROLE_KEY which bypasses Row Level Security.
 * Use ONLY in server-side code: Route Handlers, cron jobs, server actions.
 * NEVER expose this client to the browser.
 *
 * Unlike the SSR client (lib/supabase/server.ts), this does not manage
 * cookies or user sessions — it acts as a superuser for backend operations.
 */

import { createClient as createSupabaseClient } from "@supabase/supabase-js"

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !key) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
  }

  return createSupabaseClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
