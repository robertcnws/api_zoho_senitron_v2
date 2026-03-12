import { Badge } from "@/components/ui/Badge"
import { DetailSection } from "@/components/ui/DetailSection"
import type { ItemDetail } from "@/lib/data/itemDetail"

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fmt(ts: string | null | undefined) {
  if (!ts) return "—"
  return new Date(ts).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

function statusVariant(status: string): "green" | "yellow" | "red" | "gray" {
  if (status === "active") return "green"
  if (status === "confirmation_pending") return "yellow"
  if (status === "inactive") return "red"
  return "gray"
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    active: "Active",
    confirmation_pending: "Pending",
    inactive: "Inactive",
  }
  return labels[status] ?? status
}

function DifferenceChip({ difference }: { difference: number | null }) {
  if (difference === null) return <span className="text-sm text-gray-400">Not tracked</span>
  if (difference === 0)
    return <Badge variant="green">Matched</Badge>
  if (difference > 0)
    return <Badge variant="yellow">+{difference} (missing in Zoho)</Badge>
  return <Badge variant="red">{difference} (excess in Senitron)</Badge>
}

// ---------------------------------------------------------------------------
// Stat cell used in both columns
// ---------------------------------------------------------------------------

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-gray-500 mb-0.5">{label}</dt>
      <dd className="text-sm text-gray-900">{children}</dd>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

type Props = Pick<ItemDetail, "zohoItem" | "senitronItem" | "difference">

export function ItemDetailHeader({ zohoItem, senitronItem, difference }: Props) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Zoho side */}
      <DetailSection title="Zoho Inventory">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 px-5 py-4">
          <Stat label="Item ID">
            <code className="text-xs font-mono bg-gray-50 px-1.5 py-0.5 rounded border border-gray-200">
              {zohoItem.item_id}
            </code>
          </Stat>

          <Stat label="SKU">
            {zohoItem.sku ? (
              <code className="text-xs font-mono">{zohoItem.sku}</code>
            ) : (
              <span className="text-gray-400">—</span>
            )}
          </Stat>

          <Stat label="Status">
            <Badge variant={statusVariant(zohoItem.status)}>
              {statusLabel(zohoItem.status)}
            </Badge>
          </Stat>

          <Stat label="Stock on Hand">
            <span className="tabular-nums font-medium">
              {zohoItem.stock_on_hand.toLocaleString()}
            </span>
          </Stat>

          <Stat label="Available Stock">
            <span className="tabular-nums">
              {zohoItem.available_stock.toLocaleString()}
            </span>
          </Stat>

          <Stat label="Last Modified">
            <span className="text-xs">{fmt(zohoItem.last_modified_time)}</span>
          </Stat>

          {zohoItem.description && (
            <div className="col-span-2">
              <dt className="text-xs text-gray-500 mb-0.5">Description</dt>
              <dd className="text-sm text-gray-700 leading-relaxed">{zohoItem.description}</dd>
            </div>
          )}
        </dl>
      </DetailSection>

      {/* Senitron side */}
      <DetailSection title="Senitron RFID">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 px-5 py-4">
          <Stat label="Tracked">
            {zohoItem.synced_with_senitron ? (
              <Badge variant="blue">Yes</Badge>
            ) : (
              <span className="text-sm text-gray-400">No</span>
            )}
          </Stat>

          <Stat label="Ignore Errors">
            {zohoItem.ignore_errors ? (
              <Badge variant="yellow">Yes</Badge>
            ) : (
              <span className="text-sm text-gray-400">No</span>
            )}
          </Stat>

          <Stat label="RFID Quantity">
            {senitronItem !== null ? (
              <span className="tabular-nums font-medium">
                {senitronItem.qty.toLocaleString()}
              </span>
            ) : (
              <span className="text-gray-400">—</span>
            )}
          </Stat>

          <Stat label="Tags Count">
            {senitronItem !== null ? (
              <span className="tabular-nums">{senitronItem.tags_count.toLocaleString()}</span>
            ) : (
              <span className="text-gray-400">—</span>
            )}
          </Stat>

          <div className="col-span-2">
            <dt className="text-xs text-gray-500 mb-1">Difference (RFID vs Zoho)</dt>
            <dd>
              <DifferenceChip difference={difference} />
            </dd>
          </div>
        </dl>
      </DetailSection>
    </div>
  )
}
