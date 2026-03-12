"use client"

import { FilterTabs } from "@/components/ui/FilterTabs"
import { SearchInput } from "@/components/ui/SearchInput"
import type { ItemWithSenitron } from "@/lib/data/items"

type Tab = "all" | "tracked" | "matched" | "missing" | "excess"

type Props = {
  items: ItemWithSenitron[]
  activeTab: Tab
  search: string
  onTabChange: (tab: Tab) => void
  onSearchChange: (search: string) => void
}

export function ItemFilters({ items, activeTab, search, onTabChange, onSearchChange }: Props) {
  const tabs = [
    { key: "all" as Tab, label: "All", count: items.length },
    { key: "tracked" as Tab, label: "Tracked", count: items.filter((i) => i.synced_with_senitron).length },
    { key: "matched" as Tab, label: "Matched", count: items.filter((i) => i.difference === 0).length },
    { key: "missing" as Tab, label: "Missing", count: items.filter((i) => i.difference !== null && i.difference > 0).length },
    { key: "excess" as Tab, label: "Excess", count: items.filter((i) => i.difference !== null && i.difference < 0).length },
  ]

  return (
    <>
      <FilterTabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={(key) => onTabChange(key as Tab)}
      />
      <SearchInput
        value={search}
        onChange={onSearchChange}
        placeholder="Search by name or SKU…"
      />
    </>
  )
}
