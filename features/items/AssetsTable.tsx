import { DataTable } from "@/components/ui/DataTable"
import type { SenitronItemAsset } from "@/types/database"

const COLUMNS = [
  { key: "serial", header: "Serial" },
  { key: "epc", header: "EPC" },
  { key: "last_zone", header: "Last Zone" },
  { key: "last_seen", header: "Last Seen" },
  { key: "updated_at", header: "Updated" },
  { key: "read", header: "Read" },
]

function fmt(ts: string | null | undefined) {
  if (!ts) return <span className="text-gray-400">—</span>
  return new Date(ts).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

type Props = {
  assets: Partial<SenitronItemAsset>[]
}

export function AssetsTable({ assets }: Props) {
  return (
    <DataTable columns={COLUMNS} empty="No RFID assets found for this item.">
      {assets.map((asset) => (
        <tr key={asset.id} className="bg-white hover:bg-gray-50 transition-colors">
          <td className="px-4 py-3 text-xs font-mono text-gray-700 whitespace-nowrap">
            {asset.serial_number ?? <span className="text-gray-400">—</span>}
          </td>
          <td className="px-4 py-3 text-xs font-mono text-gray-500 whitespace-nowrap">
            {asset.epc ?? <span className="text-gray-400">—</span>}
          </td>
          <td className="px-4 py-3 text-sm text-gray-700 whitespace-nowrap">
            {asset.last_zone ?? <span className="text-gray-400">—</span>}
          </td>
          <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">
            {fmt(asset.last_seen)}
          </td>
          <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">
            {fmt(asset.updated_at)}
          </td>
          <td className="px-4 py-3 whitespace-nowrap">
            {asset.read ? (
              <span className="inline-block px-2 py-0.5 rounded text-xs font-medium bg-green-50 text-green-700">
                Yes
              </span>
            ) : (
              <span className="text-xs text-gray-400">No</span>
            )}
          </td>
        </tr>
      ))}
    </DataTable>
  )
}
