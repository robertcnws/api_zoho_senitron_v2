import type { ReactNode } from "react"
import { Children } from "react"

type Column = {
  key: string
  header: string
  className?: string
}

type Props = {
  columns: Column[]
  children: ReactNode
  empty?: ReactNode
}

export function DataTable({ columns, children, empty }: Props) {
  const isEmpty = Children.count(children) === 0

  return (
    <table className="w-full text-left">
      <thead className="sticky top-0 bg-gray-50 border-b border-gray-200 z-10">
        <tr>
          {columns.map((col) => (
            <th
              key={col.key}
              className={`px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap ${col.className ?? ""}`}
            >
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100">
        {children}
        {isEmpty && empty && (
          <tr>
            <td colSpan={columns.length} className="px-4 py-12 text-center text-sm text-gray-400">
              {empty}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  )
}
