"use client"

import { createContext, useContext } from "react"
import type { UserProfile } from "@/lib/auth/profile"

const UserContext = createContext<UserProfile | null>(null)

/**
 * Wraps dashboard children to make the current user profile available
 * via useUserProfile() in any Client Component.
 *
 * The profile is fetched server-side in the layout and passed as a prop —
 * no client-side fetch, no loading state.
 */
export function UserProvider({
  profile,
  children,
}: {
  profile: UserProfile | null
  children: React.ReactNode
}) {
  return <UserContext.Provider value={profile}>{children}</UserContext.Provider>
}

/**
 * Returns the current user's profile and permission flags.
 * Must be called inside a component wrapped by <UserProvider>.
 */
export function useUserProfile(): UserProfile | null {
  return useContext(UserContext)
}

/** Convenience: returns true if the current user is staff or superuser. */
export function useIsStaff(): boolean {
  const profile = useContext(UserContext)
  return profile?.isStaff === true || profile?.isSuperuser === true
}
