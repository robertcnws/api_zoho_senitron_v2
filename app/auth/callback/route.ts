/**
 * Supabase Auth callback handler.
 *
 * Supabase redirects here after:
 *   - Invite link click   (type=invite)
 *   - Password reset link (type=recovery)
 *   - Magic link          (type=magiclink)
 *
 * The URL contains a one-time `code` query parameter (PKCE flow).
 * This route exchanges the code for a session, sets the session cookie,
 * and redirects to the `next` query parameter (default: /dashboard).
 *
 * Invite flow:
 *   Admin calls POST /api/admin/invite with redirectTo pointing here:
 *     {NEXT_PUBLIC_SITE_URL}/auth/callback?next=/complete-invite
 *   After successful exchange the user lands on /complete-invite to set
 *   their first_name, last_name, and password.
 *
 * Note: we build the Supabase client inline here (not via lib/supabase/server)
 * because we need direct access to the response object to set cookies on it.
 * The lib/supabase/server helper is designed for Server Components where
 * next/headers handles cookie mutation automatically.
 */

import { createServerClient } from "@supabase/ssr"
import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const next = searchParams.get("next") ?? "/dashboard"

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`)
  }

  // Build a redirect response up front so we can attach cookies to it.
  const redirectResponse = NextResponse.redirect(`${origin}${next}`)

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        // Read from the incoming request cookies
        getAll() {
          return request.cookies.getAll()
        },
        // Write to the outgoing redirect response
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            redirectResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    console.error("[auth/callback] exchangeCodeForSession error:", error.message)
    return NextResponse.redirect(`${origin}/login?error=invalid_invite_link`)
  }

  return redirectResponse
}
