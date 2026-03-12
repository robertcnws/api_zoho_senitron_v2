/**
 * Placeholder for the "Shipped Logs" table.
 *
 * The old dashboard's primary content was a per-day shipment reconciliation
 * table: Zoho shipped quantity vs RFID count, with All / Losts / To Reconcile
 * / Matched tab filters.
 *
 * This section requires data from api_zoho_zohoshipmentorder and
 * api_zoho_zohopackage — both currently empty (0 rows). It will be
 * implemented as Module 5 (Zoho Shipments sync).
 */
export function ShippedLogsStub() {
  return (
    <div className="rounded-lg border border-gray-200 bg-white" style={{ minHeight: 300 }}>
      <div className="px-5 py-4 border-b border-gray-100">
        <h2 className="text-sm font-semibold text-gray-900">Shipped Logs</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          SKU · Date · Qty Shipped · RFID Count · Difference
        </p>
      </div>

      {/* Stub tabs row — visual reference for the future table */}
      <div className="flex gap-1 px-4 py-2 border-b border-gray-100 bg-gray-50">
        {["All", "Losts", "To Reconcile", "Matched"].map((tab) => (
          <span
            key={tab}
            className="px-2.5 py-1 rounded text-xs font-medium text-gray-400 cursor-not-allowed"
          >
            {tab}
          </span>
        ))}
      </div>

      <div className="flex flex-col items-center justify-center h-52 gap-3 text-center px-6">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-8 w-8 text-gray-300"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12"
          />
        </svg>
        <p className="text-sm text-gray-500 font-medium">Shipment data not yet available</p>
        <p className="text-xs text-gray-400 max-w-xs">
          This table will populate once Zoho Shipment sync is enabled (Module 5).
          It shows per-shipment RFID reconciliation: Qty Shipped vs RFID Count with Losts / To Reconcile filters.
        </p>
      </div>
    </div>
  )
}
