"use client"

/**
 * AppShell — client wrapper that owns mobile sidebar state.
 *
 * On md+  the sidebar is always visible as a fixed-width panel.
 * On <md  the sidebar is hidden; a hamburger button in the header opens it
 *         as a full-height overlay drawer. Navigating to a new route closes it.
 */

import { useState, useEffect } from "react"
import { usePathname } from "next/navigation"

type Props = {
  headerSlot: React.ReactNode
  sidebarSlot: React.ReactNode
  children: React.ReactNode
}

export function AppShell({ headerSlot, sidebarSlot, children }: Props) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  // Close drawer on navigation
  useEffect(() => { setOpen(false) }, [pathname])

  return (
    <div className="h-screen flex flex-col">

      {/* ── Header ── */}
      <header className="flex-none z-10 border-b border-gray-200 bg-white px-4 sm:px-6 py-3 flex items-center gap-3">
        {/* Hamburger — mobile only */}
        <button
          onClick={() => setOpen(true)}
          className="md:hidden p-1.5 rounded text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          aria-label="Open navigation"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="3" y1="6"  x2="21" y2="6"  />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        <div className="flex-1 flex items-center justify-between min-w-0">
          {headerSlot}
        </div>
      </header>

      {/* ── Body ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Backdrop — mobile only */}
        {open && (
          <div
            className="fixed inset-0 z-20 bg-black/40 md:hidden"
            onClick={() => setOpen(false)}
            aria-hidden
          />
        )}

        {/* Sidebar — drawer on mobile, static panel on md+ */}
        <div
          className={[
            "fixed inset-y-0 left-0 z-30 h-full",
            "transform transition-transform duration-200 ease-in-out",
            open ? "translate-x-0" : "-translate-x-full",
            "md:relative md:inset-auto md:translate-x-0 md:flex-none md:h-auto",
          ].join(" ")}
        >
          {sidebarSlot}
        </div>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto bg-gray-50 min-w-0">
          {children}
        </main>

      </div>
    </div>
  )
}
