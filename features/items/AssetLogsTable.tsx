import { DataTable } from "@/components/ui/DataTable"
import type { SenitronItemAssetLog } from "@/types/database"

const COLUMNS = [
  { key: "date", header: "Date" },
  { key: "serial", header: "Serial" },
  { key: "from", header: "From Status" },
  { key: "to", header: "To Status" },
  { key: "zone", header: "Zone" },
  { key: "user", header: "Changed By" },
  { key: "reason", header: "Reason" },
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
  logs: Partial<SenitronItemAssetLog>[]
}

export function AssetLogsTable({ logs }: Props) {
  return (
    <DataTable columns={COLUMNS} empty="No status log entries found for this item.">
      {logs.map((log) => (
        <tr key={log.id} className="bg-white hover:bg-gray-50 transition-colors">
          <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">
            {fmt(log.created_time)}
          </td>
          <td className="px-4 py-3 text-xs font-mono text-gray-700 whitespace-nowrap">
            {log.serial_number ?? <span className="text-gray-400">—</span>}
          </td>
          <td className="px-4 py-3 text-sm whitespace-nowrap">
            {log.last_status_name ? (
              <span className="text-gray-500">{log.last_status_name}</span>
            ) : (
              <span className="text-gray-400">—</span>
            )}
          </td>
          <td className="px-4 py-3 text-sm whitespace-nowrap">
            {log.current_status_name ? (
              <span className="font-medium text-gray-900">{log.current_status_name}</span>
            ) : (
              <span className="text-gray-400">—</span>
            )}
          </td>
          <td className="px-4 py-3 text-sm text-gray-700 whitespace-nowrap">
            {log.last_zone ?? <span className="text-gray-400">—</span>}
          </td>
          <td className="px-4 py-3 text-sm text-gray-700 whitespace-nowrap">
            {log.user ?? <span className="text-gray-400">—</span>}
          </td>
          <td className="px-4 py-3 text-sm text-gray-600 max-w-xs truncate">
            {log.reason ?? <span className="text-gray-400">—</span>}
          </td>
        </tr>
      ))}
    </DataTable>
  )
}
