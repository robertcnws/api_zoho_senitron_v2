/**
 * HTTP client for the main-load middleware API.
 *
 * The old backend never calls Zoho directly — it calls a private Django REST
 * Framework service at main-load-data.newwindowsystem.net which proxies and
 * caches Zoho data. Auth is a static DRF token (not OAuth).
 *
 * Auth header format: "Authorization: Token {MAIN_LOAD_BEARER_TOKEN}"
 * (Django Token auth — note "Token", not "Bearer")
 *
 * All paginated endpoints follow DRF pagination:
 *   response.items | response.results | response.data  → current page rows
 *   response.next                                      → next page URL or null
 *   response.count                                     → total row count
 *
 * Pagination params: page (1-based), page_size
 * Date filter params: start_last_modified_time, end_last_modified_time (YYYY-MM-DD)
 */

export type MainLoadPage<T> = {
  items?: T[]
  results?: T[]
  data?: T[]
  next?: string | null
  count?: number
}

/** Reads rows from the current page response, trying all known key names. */
export function pageRows<T>(page: MainLoadPage<T>): T[] {
  return page.items ?? page.results ?? page.data ?? []
}

/**
 * Fetches all pages from a main-load endpoint, following `next` until exhausted
 * or `maxPages` is reached.
 *
 * @param baseUrl   Full endpoint URL (e.g. https://main-load-data.../api/consume/zoho/items/)
 * @param params    Extra query params (e.g. start_last_modified_time)
 * @param maxPages  Safety cap — defaults to ZOHO_MAX_PAGES_PER_RUN env var (or 4)
 */
export async function fetchAllPages<T>(
  baseUrl: string,
  params: Record<string, string> = {},
  maxPages = parseInt(process.env.ZOHO_MAX_PAGES_PER_RUN ?? "4", 10)
): Promise<T[]> {
  const token = process.env.MAIN_LOAD_BEARER_TOKEN
  if (!token) throw new Error("MAIN_LOAD_BEARER_TOKEN is not set")

  const headers = { Authorization: `Token ${token}` }
  const allRows: T[] = []
  let page = 1

  while (page <= maxPages) {
    const qs = new URLSearchParams({
      ...params,
      page: String(page),
      page_size: "200",
    })

    const url = `${baseUrl}?${qs.toString()}`
    console.log(`[main-load] GET ${url} (page ${page}/${maxPages})`)

    const resp = await fetch(url, { headers })

    if (!resp.ok) {
      const text = await resp.text().catch(() => "")
      throw new Error(`Main-load API error ${resp.status} on ${url}: ${text}`)
    }

    const body = (await resp.json()) as MainLoadPage<T>
    const rows = pageRows(body)

    console.log(`[main-load] page ${page}: ${rows.length} rows (total count=${body.count ?? "?"})`)
    allRows.push(...rows)

    if (!body.next) break
    page++
  }

  console.log(`[main-load] fetched ${allRows.length} total rows from ${baseUrl}`)
  return allRows
}
