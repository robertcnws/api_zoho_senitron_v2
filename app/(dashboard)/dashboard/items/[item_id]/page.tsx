import { notFound } from "next/navigation"
import Link from "next/link"
import { getItemDetail } from "@/lib/data/itemDetail"
import { PageHeader } from "@/components/ui/PageHeader"
import { DetailSection } from "@/components/ui/DetailSection"
import { ItemDetailHeader } from "@/features/items/ItemDetailHeader"
import { AssetsTable } from "@/features/items/AssetsTable"
import { AssetLogsTable } from "@/features/items/AssetLogsTable"

type Props = {
  params: Promise<{ item_id: string }>
}

export default async function ItemDetailPage({ params }: Props) {
  const { item_id } = await params
  const detail = await getItemDetail(item_id)

  if (!detail) notFound()

  const { zohoItem, senitronItem, difference, assets, assetsTotal, logs, logsTotal } = detail

  const backLink = (
    <Link
      href="/dashboard/items"
      className="text-xs text-gray-500 hover:text-gray-800 transition-colors"
    >
      ← Items
    </Link>
  )

  return (
    <div>
      <PageHeader
        title={zohoItem.name}
        subtitle={zohoItem.sku ? `SKU ${zohoItem.sku}` : `Item ${zohoItem.item_id}`}
        actions={backLink}
      />

      <div className="px-6 py-6 space-y-6">
        {/* Summary: Zoho + Senitron side-by-side */}
        <ItemDetailHeader
          zohoItem={zohoItem}
          senitronItem={senitronItem}
          difference={difference}
        />

        {/* RFID Assets */}
        <DetailSection
          title="RFID Assets"
          subtitle={
            assetsTotal > assets.length
              ? `Showing ${assets.length} of ${assetsTotal.toLocaleString()} tags`
              : `${assetsTotal.toLocaleString()} tag${assetsTotal !== 1 ? "s" : ""}`
          }
        >
          <div className="overflow-x-auto">
            <AssetsTable assets={assets} />
          </div>
        </DetailSection>

        {/* Asset Status Logs */}
        <DetailSection
          title="Asset Status Log"
          subtitle={
            logsTotal > logs.length
              ? `Showing ${logs.length} most recent of ${logsTotal.toLocaleString()} entries`
              : `${logsTotal.toLocaleString()} entr${logsTotal !== 1 ? "ies" : "y"}`
          }
        >
          <div className="overflow-x-auto">
            <AssetLogsTable logs={logs} />
          </div>
        </DetailSection>
      </div>
    </div>
  )
}
