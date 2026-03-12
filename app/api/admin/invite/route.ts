/**
 * Admin: Send a user invite.
 *
 * POST /api/admin/invite
 * Body: { email, isStaff? }
 *
 * Authorization: caller must be authenticated staff or superuser.
 *
 * Flow:
 *   1. Verify caller is staff/superuser.
 *   2. Call supabase.auth.admin.inviteUserByEmail() with a redirectTo
 *      pointing to /auth/callback?next=/complete-invite.
 *      Supabase creates the auth.users row immediately.
 *   3. The DB trigger (handle_new_auth_user) fires synchronously on the
 *      auth.users INSERT and creates the api_zoho_loginuser row with
 *      placeholder first_name='', last_name=''.
 *   4. If isStaff is true, update the loginuser row immediately.
 *
 * The invited user receives an email. When they click the link they land
 * on /complete-invite where they set their name and password.
 *
 * Returns: { ok: true, email }
 */

import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { createClient as createServerClient } from "@/lib/supabase/server"
import { createClient as createServiceClient } from "@/lib/supabase/service"
import { getProfileByAuthUuid } from "@/lib/auth/profile"
import { DB_TABLES } from "@/types/database"

const InviteSchema = z.object({
  email: z.string().email("Valid email required"),
  isStaff: z.boolean().optional().default(false),
})

export async function POST(req: NextRequest) {
  // 1. Verify caller is authenticated staff/superuser
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const callerProfile = await getProfileByAuthUuid(user.id)
  if (!callerProfile?.isStaff && !callerProfile?.isSuperuser) {
    return NextResponse.json({ error: "Forbidden: staff access required" }, { status: 403 })
  }

  // 2. Parse body
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = InviteSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 422 }
    )
  }

  const { email, isStaff } = parsed.data

  // 3. Send invite — Supabase creates auth.users row and fires the DB trigger
  const service = createServiceClient()

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? ""
  const redirectTo = `${siteUrl}/auth/callback?next=/complete-invite`

  const { data: inviteData, error: inviteError } = await service.auth.admin.inviteUserByEmail(
    email,
    { redirectTo }
  )

  if (inviteError || !inviteData.user) {
    return NextResponse.json(
      { error: inviteError?.message ?? "Failed to send invite" },
      { status: 400 }
    )
  }

  // 4. If isStaff, update the loginuser row the trigger just created
  if (isStaff) {
    await service
      .from(DB_TABLES.loginUser)
      .update({ is_staff: true })
      .eq("auth_uuid", inviteData.user.id)
  }

  return NextResponse.json({ ok: true, email: inviteData.user.email }, { status: 200 })
}
