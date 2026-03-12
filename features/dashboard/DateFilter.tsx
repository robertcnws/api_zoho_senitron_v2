"use client"

import { useRouter, usePathname } from "next/navigation"

type Props = {
  selectedDate: string
}

/**
 * Date picker that updates the URL's `?date=YYYY-MM-DD` param.
 * The server page reads this param and passes it to getDailyAssetActivity().
 * All date-sensitive sections re-render server-side on change.
 */
export function DateFilter({ selectedDate }: Props) {
  const router = useRouter()
  const pathname = usePathname()

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const newDate = e.target.value
    if (!newDate) return
    router.push(`${pathname}?date=${newDate}`)
  }

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="date-filter" className="text-xs text-gray-500 font-medium">
        Viewing date:
      </label>
      <input
        id="date-filter"
        type="date"
        value={selectedDate}
        onChange={handleChange}
        className="text-sm border border-gray-200 rounded-md px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      />
    </div>
  )
}
