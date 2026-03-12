type Variant = "default" | "green" | "yellow" | "red" | "blue"

const valueColors: Record<Variant, string> = {
  default: "text-gray-900",
  green: "text-green-700",
  yellow: "text-yellow-700",
  red: "text-red-700",
  blue: "text-blue-700",
}

type Props = {
  label: string
  value: string | number
  variant?: Variant
  /** Optional small text shown below the value */
  sub?: string
}

export function StatCard({ label, value, variant = "default", sub }: Props) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-semibold tabular-nums ${valueColors[variant]}`}>
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}
