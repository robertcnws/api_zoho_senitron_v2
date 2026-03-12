import { getItemsWithSenitron } from "@/lib/data/items"
import { PageHeader } from "@/components/ui/PageHeader"
import { ItemsTable } from "@/features/items/ItemsTable"

export default async function ItemsPage() {
  const items = await getItemsWithSenitron()

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Inventory Items"
        subtitle={`${items.length} items`}
      />
      <ItemsTable initialItems={items} />
    </div>
  )
}
