"use client"

import { useEffect, useRef, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { DB_TABLES } from "@/types/database"
import type { ItemWithSenitron } from "@/lib/data/items"
import { DataTable } from "@/components/ui/DataTable"
import { Pagination } from "@/components/ui/Pagination"
import { ItemTableRow } from "@/features/items/ItemTableRow"
import { ItemFilters } from "@/features/items/ItemFilters"

const PAGE_SIZE = 50

type Tab = "all" | "tracked" | "matched" | "missing" | "excess"

const COLUMNS = [
  { key: "sku", header: "SKU" },
  { key: "name", header: "Name" },
  { key: "status", header: "Status" },
  { key: "on_hand", header: "On Hand", className: "text-right" },
  { key: "rfid", header: "RFID Count", className: "text-right" },
  { key: "difference", header: "Difference", className: "text-right" },
  { key: "tracked", header: "Tracked" },
]

function applyFilters(items: ItemWithSenitron[], tab: Tab, search: string): ItemWithSenitron[] {
  let result = items

  if (tab === "tracked") result = result.filter((i) => i.synced_with_senitron)
  else if (tab === "matched") result = result.filter((i) => i.difference === 0)
  else if (tab === "missing") result = result.filter((i) => i.difference !== null && i.difference > 0)
  else if (tab === "excess") result = result.filter((i) => i.difference !== null && i.difference < 0)

  if (search.trim()) {
    const q = search.trim().toLowerCase()
    result = result.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        (i.sku?.toLowerCase().includes(q) ?? false)
    )
  }

  return result
}

type Props = {
  initialItems: ItemWithSenitron[]
}

export function ItemsTable({ initialItems }: Props) {
  const [items, setItems] = useState<ItemWithSenitron[]>(initialItems)
  const [activeTab, setActiveTab] = useState<Tab>("all")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)

  const supabase = createClient()

  // Keep a ref so the realtime handler always sees the latest state
  const itemsRef = useRef(items)
  itemsRef.current = items

  useEffect(() => {
    const channel = supabase
      .channel("items-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: DB_TABLES.zohoInventoryItem },
        (payload) => {
          if (payload.eventType === "DELETE") {
            setItems((prev) => prev.filter((i) => i.id !== (payload.old as { id: number }).id))
          } else if (payload.eventType === "INSERT") {
            const row = payload.new as ItemWithSenitron
            setItems((prev) => [...prev, row])
          } else if (payload.eventType === "UPDATE") {
            const row = payload.new as ItemWithSenitron
            setItems((prev) => prev.map((i) => (i.id === row.id ? { ...i, ...row } : i)))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Reset to page 1 when filters change
  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab)
    setPage(1)
  }
  const handleSearchChange = (s: string) => {
    setSearch(s)
    setPage(1)
  }

  const filtered = applyFilters(items, activeTab, search)
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <>
      <div className="px-6 py-3 border-b bg-white flex items-center gap-4 flex-wrap">
        <ItemFilters
          items={items}
          activeTab={activeTab}
          search={search}
          onTabChange={handleTabChange}
          onSearchChange={handleSearchChange}
        />
      </div>
      <div className="flex-1 overflow-auto">
        <DataTable columns={COLUMNS} empty="No items found.">
          {pageItems.map((item) => (
            <ItemTableRow key={item.id} item={item} />
          ))}
        </DataTable>
      </div>
      <Pagination
        page={page}
        pageSize={PAGE_SIZE}
        total={filtered.length}
        onPageChange={setPage}
      />
    </>
  )
}
