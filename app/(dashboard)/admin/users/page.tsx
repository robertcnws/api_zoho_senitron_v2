import { redirect } from "next/navigation"
import { getCurrentUserProfile } from "@/lib/auth/profile"
import { InviteUserForm } from "@/features/auth/InviteUserForm"
import { createClient } from "@/lib/supabase/service"
import { DB_TABLES } from "@/types/database"
import type { LoginUser } from "@/types/database"

export const metadata = { title: "User Management" }

export default async function AdminUsersPage() {
  const profile = await getCurrentUserProfile()
  if (!profile?.isStaff && !profile?.isSuperuser) {
    redirect("/dashboard")
  }

  const supabase = createClient()
  const { data: users } = await supabase
    .from(DB_TABLES.loginUser)
    .select("id, username, email, first_name, last_name, is_staff, is_superuser, is_active, date_joined, auth_uuid")
    .order("date_joined", { ascending: true })

  return (
    <main className="p-6 space-y-8 max-w-4xl">
      <div>
        <h1 className="text-lg font-semibold text-gray-900">User Management</h1>
        <p className="text-sm text-gray-500 mt-1">
          Invite new users by email. They will receive a link to set their name and password.
          Permissions are stored in <code className="text-xs bg-gray-100 px-1 py-0.5 rounded">api_zoho_loginuser</code>.
        </p>
      </div>

      {/* Existing users */}
      <section>
        <h2 className="text-sm font-semibold text-gray-700 mb-3">Users</h2>
        <div className="rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-2 font-medium text-gray-600">Name</th>
                <th className="text-left px-4 py-2 font-medium text-gray-600">Email</th>
                <th className="text-left px-4 py-2 font-medium text-gray-600">Username</th>
                <th className="text-left px-4 py-2 font-medium text-gray-600">Role</th>
                <th className="text-left px-4 py-2 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-2 font-medium text-gray-600">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(users as LoginUser[] ?? []).map((u) => {
                const name = [u.first_name, u.last_name].filter(Boolean).join(" ") || "—"
                const isSetupComplete = Boolean(u.auth_uuid && u.first_name)
                return (
                  <tr key={u.id} className="bg-white hover:bg-gray-50">
                    <td className="px-4 py-2 font-medium text-gray-900">{name}</td>
                    <td className="px-4 py-2 text-gray-600">{u.email || "—"}</td>
                    <td className="px-4 py-2 text-gray-500 text-xs font-mono">{u.username}</td>
                    <td className="px-4 py-2">
                      {u.is_superuser ? (
                        <span className="text-xs font-medium text-purple-700 bg-purple-50 px-2 py-0.5 rounded">superuser</span>
                      ) : u.is_staff ? (
                        <span className="text-xs font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded">staff</span>
                      ) : (
                        <span className="text-xs text-gray-400">member</span>
                      )}
                    </td>
                    <td className="px-4 py-2">
                      {!u.auth_uuid ? (
                        <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded">legacy</span>
                      ) : isSetupComplete ? (
                        <span className="text-xs font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded">active</span>
                      ) : (
                        <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">invite pending</span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-gray-500 text-xs">
                      {new Date(u.date_joined).toLocaleDateString()}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Invite new user */}
      <section>
        <h2 className="text-sm font-semibold text-gray-700 mb-3">Invite a new user</h2>
        <div className="rounded-lg border border-gray-200 bg-white p-5">
          <InviteUserForm />
        </div>
      </section>
    </main>
  )
}
