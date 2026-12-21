// The live Megabyte Labs service directory — the data behind the public homepage's searchable
// masonry. Source of truth is home.megabyte.space/api/catalog (CORS `*`, 5-min edge cache). We fetch
// it LIVE at runtime and fail SOFT to a bundled snapshot so the homepage is never empty/offline.
import snapshot from './catalog-snapshot.json'

/** One managed property in the Megabyte Labs directory. */
export interface CatalogItem {
  readonly id: string
  readonly title: string
  readonly url: string
  readonly description: string
  readonly tags: readonly string[]
  readonly source: string
  readonly access: 'public' | 'sso' | string
  readonly updatedAt?: string
}

export interface CatalogMetric {
  readonly id: string
  readonly label: string
  readonly status?: string
  readonly summary?: string
}

export interface Catalog {
  readonly items: readonly CatalogItem[]
  readonly metrics?: readonly CatalogMetric[]
  readonly totals?: Record<string, number>
  readonly updatedAt?: string
}

export const CATALOG_ENDPOINT = 'https://home.megabyte.space/api/catalog'

/** The bundled fallback — always a complete, believable directory even with no network. */
export const CATALOG_SNAPSHOT = snapshot as unknown as Catalog

/** Trust boundary: the directory is our own data, but validate the shape and fail soft. */
function isCatalog(value: unknown): value is Catalog {
  if (!value || typeof value !== 'object') return false
  const items = (value as { items?: unknown }).items
  if (!Array.isArray(items) || items.length === 0) return false
  return items.every(
    (it) =>
      it &&
      typeof it === 'object' &&
      typeof (it as CatalogItem).title === 'string' &&
      typeof (it as CatalogItem).url === 'string',
  )
}

/**
 * Fetch the live directory, failing soft to the bundled snapshot on any error, timeout, or
 * malformed response — the homepage directory is never empty.
 *
 * @param timeoutMs abort budget for the live fetch (default 4500ms).
 * @returns the live catalog when reachable + valid, else the bundled snapshot.
 * @example const { items } = await fetchCatalog()
 */
export async function fetchCatalog(timeoutMs = 4500): Promise<Catalog> {
  try {
    const res = await fetch(CATALOG_ENDPOINT, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!res.ok) return CATALOG_SNAPSHOT
    const data: unknown = await res.json()
    return isCatalog(data) ? data : CATALOG_SNAPSHOT
  } catch {
    return CATALOG_SNAPSHOT
  }
}

/** Stable facet lists derived from a catalog — drive the directory filter chips. */
export function catalogFacets(items: readonly CatalogItem[]): {
  tags: readonly string[]
  sources: readonly string[]
} {
  const tagCounts = new Map<string, number>()
  const sources = new Set<string>()
  for (const it of items) {
    for (const t of it.tags ?? []) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1)
    if (it.source) sources.add(it.source)
  }
  const tags = [...tagCounts.entries()]
    .filter(([, n]) => n >= 2) // only facets worth filtering by
    .sort((a, b) => b[1] - a[1])
    .map(([t]) => t)
  return { tags, sources: [...sources].sort() }
}
