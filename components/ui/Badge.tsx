import type { ReactNode } from "react"

type Variant = "green" | "yellow" | "red" | "blue" | "gray"

const variantClasses: Record<Variant, string> = {
  green: "bg-green-50 text-green-700",
  yellow: "bg-yellow-50 text-yellow-700",
  red: "bg-red-50 text-red-700",
  blue: "bg-blue-50 text-blue-700",
  gray: "bg-gray-100 text-gray-600",
}

type Props = {
  variant: Variant
  children: ReactNode
}

export function Badge({ variant, children }: Props) {
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${variantClasses[variant]}`}
    >
      {children}
    </span>
  )
}
