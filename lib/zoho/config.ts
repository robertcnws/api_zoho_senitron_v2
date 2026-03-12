/**
 * Zoho API configuration, read from environment variables.
 *
 * Required env vars:
 *   ZOHO_CLIENT_ID        — OAuth client ID from Zoho API Console
 *   ZOHO_CLIENT_SECRET    — OAuth client secret
 *   ZOHO_REFRESH_TOKEN    — Long-lived refresh token (never expires unless revoked)
 *   ZOHO_ORG_ID           — Zoho Inventory organization ID
 *
 * Optional env vars (with defaults matching the old backend):
 *   ZOHO_RPS              — max requests per second (default: 2)
 *   ZOHO_MAX_PAGES_PER_RUN — max pages fetched per sync run (default: 4)
 *   ZOHO_PAGE_SLEEP_MS    — ms to sleep between pages (default: 250)
 *
 * API base URLs (can be overridden if Zoho changes them):
 *   ZOHO_ITEMS_URL
 *   ZOHO_SALES_ORDERS_URL
 *   ZOHO_SHIPMENTS_URL
 *   ZOHO_PACKAGES_URL
 */

function requireEnv(name: string): string {
  const v = process.env[name]
  if (!v) throw new Error(`Missing required env var: ${name}`)
  return v
}

export const zohoConfig = {
  get clientId() { return requireEnv("ZOHO_CLIENT_ID") },
  get clientSecret() { return requireEnv("ZOHO_CLIENT_SECRET") },
  get refreshToken() { return requireEnv("ZOHO_REFRESH_TOKEN") },
  get orgId() { return requireEnv("ZOHO_ORG_ID") },

  rps: parseInt(process.env.ZOHO_RPS ?? "2", 10),
  maxPagesPerRun: parseInt(process.env.ZOHO_MAX_PAGES_PER_RUN ?? "4", 10),
  pageSleepMs: parseInt(process.env.ZOHO_PAGE_SLEEP_MS ?? "250", 10),

  urls: {
    items: process.env.ZOHO_ITEMS_URL ?? "https://www.zohoapis.com/inventory/v1/items",
    salesOrders: process.env.ZOHO_SALES_ORDERS_URL ?? "https://www.zohoapis.com/inventory/v1/salesorders",
    shipments: process.env.ZOHO_SHIPMENTS_URL ?? "https://www.zohoapis.com/inventory/v1/shipmentorders",
    packages: process.env.ZOHO_PACKAGES_URL ?? "https://www.zohoapis.com/inventory/v1/packages",
    token: "https://accounts.zoho.com/oauth/v2/token",
  },
} as const
