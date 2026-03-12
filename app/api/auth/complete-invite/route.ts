/**
 * Complete invite: save profile data and set password.
 *
 * POST /api/auth/complete-invite
 * Body: { firstName, lastName, password }
 *
 * Authorization: caller must have an active Supabase session (invite session
 * established when the user clicked the invite link and the callback route
 * exchanged the code).
 *
 * Actions:
 *   1. Verify the user has a valid session.
 *   2. Set their password in Supabase Auth via admin.updateUserById()
 *      (service role — avoids requiring the old password since they have none).
 *   3. UPDATE api_zoho_loginuser SET first_name, last_name WHERE auth_uuid = userId.
 *      The row was created by the DB trigger when the admin sent the invite.
 *
 * Returns: { ok: true }
 */

import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { createClient as createServerClient } from "@/lib/supabase/server"
import { createClient as createServiceClient } from "@/lib/supabase/service"
import { DB_TABLES } from "@/types/database"

const CompleteInviteSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(30),
  lastName: z.string().min(1, "Last name is required").max(30),
  password: z.string().min(8, "Password must be at least 8 characters"),
})

export async function POST(req: NextRequest) {
  // 1. Verify session (set by auth/callback after invite link click)
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized: no active session" }, { status: 401 })
  }

  // 2. Parse and validate body
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = CompleteInviteSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 422 }
    )
  }

  const { firstName, lastName, password } = parsed.data
  const service = createServiceClient()

  // 3. Set password in Supabase Auth (service role bypasses old-password requirement)
  const { error: pwError } = await service.auth.admin.updateUserById(user.id, { password })
  if (pwError) {
    return NextResponse.json(
      { error: `Failed to set password: ${pwError.message}` },
      { status: 400 }
    )
  }

  // 4. Update api_zoho_loginuser with name fields
  const { error: profileError } = await service
    .from(DB_TABLES.loginUser)
    .update({ first_name: firstName, last_name: lastName })
    .eq("auth_uuid", user.id)

  if (profileError) {
    return NextResponse.json(
      { error: `Failed to save profile: ${profileError.message}` },
      { status: 500 }
    )
  }

  return NextResponse.json({ ok: true })
}
