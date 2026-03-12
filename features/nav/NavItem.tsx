"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

type NavItemProps = {
  href: string
  label: string
  icon: React.ReactNode
  /**
   * exact=true: only active when pathname === href
   * exact=false (default): active when pathname starts with href
   * Use exact=true for top-level items like /dashboard to avoid matching /dashboard/items
   */
  exact?: boolean
  /** Optional badge rendered after the label (e.g. lost-items count) */
  badge?: React.ReactNode
}

export function NavItem({ href, label, icon, exact = false, badge }: NavItemProps) {
  const pathname = usePathname()
  const isActive = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <Link
      href={href}
      className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors ${
        isActive
          ? "bg-gray-100 text-gray-900 font-medium"
          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
      }`}
    >
      <span className={`flex-none ${isActive ? "text-gray-700" : "text-gray-400"}`}>
        {icon}
      </span>
      <span className="flex-1">{label}</span>
      {badge}
    </Link>
  )
}
