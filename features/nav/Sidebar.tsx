/**
 * Sidebar navigation — server component.
 *
 * Overview section:
 *   • Analytics    → /dashboard        (main overview, exact active match)
 *   • Live Monitor → /dashboard/live-monitor  (with "N Lost today" badge when > 0)
 *
 * Management section:
 *   • Items, Shipments, Notifications
 *   • Admin (staff/superuser only)
 */

import { NavItem } from "./NavItem"
import type { UserProfile } from "@/lib/auth/profile"

// ---------------------------------------------------------------------------
// SVG icons
// ---------------------------------------------------------------------------

const IconAnalytics = (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
    <rect x="1" y="8" width="3" height="6" rx="0.5" stroke="currentColor" strokeWidth="1.5" />
    <rect x="6.5" y="5" width="3" height="9" rx="0.5" stroke="currentColor" strokeWidth="1.5" />
    <rect x="12" y="2" width="3" height="12" rx="0.5" stroke="currentColor" strokeWidth="1.5" />
  </svg>
)

const IconRadar = (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
    <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="8" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.25" />
    <circle cx="8" cy="8" r="1"   fill="currentColor" />
    <line x1="8" y1="8" x2="12" y2="3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
)

const IconItems = (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
    <path d="M2 4h12M2 8h12M2 12h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
)

const IconShipments = (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
    <rect x="1" y="4" width="10" height="9" rx="1" stroke="currentColor" strokeWidth="1.5" />
    <path d="M11 6h2.5a.5.5 0 0 1 .4.2l1.1 1.5V13h-4V6z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <circle cx="4"  cy="13.5" r="1.5" fill="currentColor" />
    <circle cx="12" cy="13.5" r="1.5" fill="currentColor" />
  </svg>
)

const IconNotifications = (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
    <path d="M8 1.5A4.5 4.5 0 0 0 3.5 6v3.5L2 11h12l-1.5-1.5V6A4.5 4.5 0 0 0 8 1.5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M6.5 11v.5a1.5 1.5 0 0 0 3 0V11" stroke="currentColor" strokeWidth="1.5" />
  </svg>
)

const IconAdmin = (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
    <circle cx="8" cy="5.5" r="3" stroke="currentColor" strokeWidth="1.5" />
    <path d="M2 13.5c0-2.485 2.686-4.5 6-4.5s6 2.015 6 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
)

// ---------------------------------------------------------------------------

type SidebarProps = {
  profile: UserProfile | null
  lostTodayCount: number
}

export function Sidebar({ profile, lostTodayCount }: SidebarProps) {
  const isStaffOrAdmin = profile?.isStaff === true || profile?.isSuperuser === true

  const lostBadge =
    lostTodayCount > 0 ? (
      <span className="ml-auto inline-flex items-center rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700 leading-none">
        {lostTodayCount} Lost
      </span>
    ) : undefined

  return (
    <aside className="flex-none w-56 h-full bg-white border-r border-gray-200 overflow-y-auto">
      <nav className="p-3 space-y-5">

        {/* Overview */}
        <div>
          <p className="px-3 mb-1 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
            Overview
          </p>
          <ul className="space-y-0.5">
            <li>
              <NavItem href="/dashboard" label="Analytics" icon={IconAnalytics} exact />
            </li>
            <li>
              <NavItem
                href="/dashboard/live-monitor"
                label="Live Monitor"
                icon={IconRadar}
                badge={lostBadge}
              />
            </li>
          </ul>
        </div>

        {/* Management */}
        <div>
          <p className="px-3 mb-1 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
            Management
          </p>
          <ul className="space-y-0.5">
            <li>
              <NavItem href="/dashboard/items" label="Items" icon={IconItems} />
            </li>
            <li>
              <NavItem href="/dashboard/shipments" label="Shipments" icon={IconShipments} />
            </li>
            <li>
              <NavItem href="/dashboard/notifications" label="Notifications" icon={IconNotifications} />
            </li>
            {isStaffOrAdmin && (
              <li>
                <NavItem href="/admin/users" label="Admin" icon={IconAdmin} />
              </li>
            )}
          </ul>
        </div>

      </nav>
    </aside>
  )
}
