import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { SignOutButton } from "@/features/auth/SignOutButton"
import { NotificationBell } from "@/features/notifications/NotificationBell"
import { getUnreadNotificationCount } from "@/lib/data/notifications"
import { getCurrentUserProfile } from "@/lib/auth/profile"
import { getLostTodayCount } from "@/lib/data/dashboard"
import { UserProvider } from "@/features/auth/UserProvider"
import { Sidebar } from "@/features/nav/Sidebar"
import { AppShell } from "@/features/nav/AppShell"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const [profile, unreadCount, lostTodayCount] = await Promise.all([
    getCurrentUserProfile(),
    getUnreadNotificationCount(),
    getLostTodayCount(),
  ])

  const displayName = profile?.username ?? user.email ?? "—"

  return (
    <UserProvider profile={profile}>
      <AppShell
        headerSlot={
          <>
            <span className="text-sm font-semibold text-gray-900">
              Zoho · Senitron
            </span>
            <div className="flex items-center gap-2 sm:gap-3">
              <NotificationBell initialCount={unreadCount} />
              {profile?.isStaff && (
                <a
                  href="/admin/users"
                  className="text-xs text-gray-400 hover:text-gray-600 transition-colors hidden sm:inline"
                >
                  Admin
                </a>
              )}
              <span className="text-sm text-gray-500 hidden sm:inline">{displayName}</span>
              <SignOutButton />
            </div>
          </>
        }
        sidebarSlot={<Sidebar profile={profile} lostTodayCount={lostTodayCount} />}
      >
        {children}
      </AppShell>
    </UserProvider>
  )
}
