/**
 * Conditional red alert shown when lostCount > 0.
 * Matches old dashboard behavior: only visible, never a permanent card.
 * Message: "{n} Item(s) lost — Today at: YYYY-MM-DD HH:mm"
 */

type Props = {
  count: number
}

function fmtNow() {
  return new Date().toLocaleString("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
}

export function LostItemsAlert({ count }: Props) {
  if (count === 0) return null

  return (
    <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700">
      {/* Error icon */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="h-5 w-5 flex-shrink-0 mt-0.5"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path
          fillRule="evenodd"
          d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z"
          clipRule="evenodd"
        />
      </svg>
      <div>
        <p className="text-sm font-semibold">
          <strong>{count}</strong> Item{count !== 1 ? "s" : ""} lost
        </p>
        <p className="text-xs mt-0.5 underline cursor-pointer">
          Today at: {fmtNow()}
        </p>
      </div>
    </div>
  )
}
