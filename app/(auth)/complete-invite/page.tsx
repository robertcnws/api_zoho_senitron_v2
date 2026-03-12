/**
 * Complete Invite page.
 *
 * The user arrives here after:
 *   invite email → Supabase verify → /auth/callback?next=/complete-invite → here
 *
 * Guards:
 *   - No session → redirect to /login (link may have expired or already used)
 *   - Profile already complete (first_name set) → redirect to /dashboard
 *     (prevents showing the form to existing users who land here by mistake)
 */

import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getCurrentUserProfile } from "@/lib/auth/profile"
import { CompleteInviteForm } from "@/features/auth/CompleteInviteForm"

export const metadata = { title: "Complete your account" }

export default async function CompleteInvitePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    // Invite link expired or already used
    redirect("/login?error=invite_expired")
  }

  const profile = await getCurrentUserProfile()

  if (profile?.firstName) {
    // User already completed setup — send to dashboard
    redirect("/dashboard")
  }

  const invitedEmail = user.email ?? ""

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold text-gray-900">Complete your account</h1>
          <p className="mt-1 text-sm text-gray-500">
            You were invited as <span className="font-medium text-gray-700">{invitedEmail}</span>
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
          <CompleteInviteForm />
        </div>
      </div>
    </main>
  )
}
