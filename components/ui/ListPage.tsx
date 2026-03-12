import type { ReactNode } from "react"

type Props = {
  header: ReactNode
  filters: ReactNode
  table: ReactNode
  pagination: ReactNode
}

export function ListPage({ header, filters, table, pagination }: Props) {
  return (
    <div className="flex flex-col h-full">
      {header}
      <div className="px-6 py-3 border-b bg-white flex items-center gap-4 flex-wrap">
        {filters}
      </div>
      <div className="flex-1 overflow-auto">
        {table}
      </div>
      {pagination}
    </div>
  )
}
