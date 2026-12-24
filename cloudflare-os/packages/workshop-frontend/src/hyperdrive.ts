/**
 * Hyperdrive data model + pure helpers (a NEW Resources panel). Cloudflare Hyperdrive makes EXTERNAL
 * databases (Postgres / MySQL — e.g. Neon, Supabase, RDS, PlanetScale) fast from Workers by POOLING
 * connections + CACHING queries at the edge (PROJECTSITES-ABSORPTION: "Neon Postgres (escape hatch) — D1
 * primary, Neon via Hyperdrive — large-scale analytics"). DISTINCT from /storage (CF-native D1/KV/R2),
 * /database (the D1 schema viewer) + /connections (integration accounts): this is the pooled+cached edge
 * PROXY to your own external DBs. The route is a thin view; the derived logic (counts, filtering, totals,
 * avg cache hit, the caching toggle) is pure + unit-proven in hyperdrive.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE configs with MASKED hosts ("Preview · sample data"); the live binding (the
 * account's real Hyperdrive configs + query analytics) is a later slice.
 */

export type DbEngine = 'postgres' | 'mysql'
// Accent on the DOT (graphical); labels render in neutral text (AA both themes).
export const ENGINE_META: Record<DbEngine, { label: string; dot: string }> = {
  postgres: { label: 'Postgres', dot: 'bg-kumo-brand' },
  mysql: { label: 'MySQL', dot: 'bg-kumo-warning' },
}
export const ENGINES: DbEngine[] = ['postgres', 'mysql']

export type HyperdriveStatus = 'healthy' | 'degraded' | 'caching-off'
export const STATUS_META: Record<HyperdriveStatus, { label: string; dot: string }> = {
  healthy: { label: 'Healthy', dot: 'bg-kumo-success' },
  degraded: { label: 'Degraded', dot: 'bg-kumo-warning' },
  'caching-off': { label: 'Caching off', dot: 'bg-kumo-inactive' },
}

export type HyperdriveConfig = {
  id: string
  name: string
  engine: DbEngine
  host: string // MASKED (db.••••.host) — never leak a real connection string
  poolSize: number // pooled connections
  cacheHitPct: number // query cache hit rate
  queries24h: number
  p50Ms: number // edge p50 — query round-trip THROUGH Hyperdrive (pooled + cached)
  directP50Ms: number // direct-origin p50 — the same query WITHOUT Hyperdrive (the value-story baseline)
  p99Ms: number
  status: HyperdriveStatus
  cachingEnabled: boolean
}

/**
 * Hyperdrive's value story as an integer "N× faster": the direct-origin p50 ÷ the edge p50. Returns 0 when
 * there is nothing honest to claim — caching is off, the edge p50 is unknown (0), or the direct baseline is
 * no slower than the edge (no real gain). Pure — drives the per-config comparison bar's speedup chip.
 */
export function speedupFactor(c: HyperdriveConfig): number {
  if (!c.cachingEnabled || c.p50Ms <= 0 || c.directP50Ms <= c.p50Ms) return 0
  return Math.round(c.directP50Ms / c.p50Ms)
}

/**
 * The edge (cached) bar's width as a percentage of the full direct-origin track: p50 ÷ directP50, rounded
 * and clamped to a visible 2..100 band (a tiny latency still shows a sliver; a degenerate case caps at
 * full). Falls back to a full bar (100) when there is no direct baseline. Pure — the bar geometry. */
export function cachedBarPct(c: HyperdriveConfig): number {
  if (c.directP50Ms <= 0) return 100
  return Math.max(2, Math.min(100, Math.round((c.p50Ms / c.directP50Ms) * 100)))
}

/** Count configs by engine (stat strip + per-engine filter counts). Pure. */
export function engineCounts(configs: HyperdriveConfig[]): Record<DbEngine, number> {
  const c: Record<DbEngine, number> = { postgres: 0, mysql: 0 }
  for (const h of configs) c[h.engine]++
  return c
}

/**
 * Filter by engine ('all' = no engine filter) + a free-text query (case-insensitive over name + host +
 * engine label). Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterConfigs(configs: HyperdriveConfig[], engine: DbEngine | 'all', query: string): HyperdriveConfig[] {
  const q = query.trim().toLowerCase()
  return configs.filter((h) => {
    if (engine !== 'all' && h.engine !== engine) return false
    if (!q) return true
    return `${h.name} ${h.host} ${ENGINE_META[h.engine].label}`.toLowerCase().includes(q)
  })
}

/** Total queries routed through Hyperdrive in the last 24h. Pure. */
export function totalQueries(configs: HyperdriveConfig[]): number {
  return configs.reduce((sum, h) => sum + h.queries24h, 0)
}

/** Mean cache hit rate across configs, rounded (0 for an empty list). Pure. */
export function avgCacheHit(configs: HyperdriveConfig[]): number {
  if (configs.length === 0) return 0
  return Math.round(configs.reduce((sum, h) => sum + h.cacheHitPct, 0) / configs.length)
}

/** Total pooled connections across all configs. Pure. */
export function totalPooled(configs: HyperdriveConfig[]): number {
  return configs.reduce((sum, h) => sum + h.poolSize, 0)
}

/**
 * Apply caching on/off toggles: any config whose id maps to a boolean takes that cachingEnabled state;
 * disabling caching also drops its effective status to 'caching-off'. The rest are untouched. Pure — the
 * per-row Enable/Disable control runs through this.
 */
export function applyCacheToggles(configs: HyperdriveConfig[], toggles: Record<string, boolean>): HyperdriveConfig[] {
  return configs.map((h) => {
    if (!(h.id in toggles)) return h
    const cachingEnabled = toggles[h.id]
    return { ...h, cachingEnabled, status: cachingEnabled ? (h.status === 'caching-off' ? 'healthy' : h.status) : 'caching-off' }
  })
}

/** Format a count compactly: 2_400_000 → "2.4M", 480_000 → "480.0K", 90 → "90". Pure. */
export function fmtCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return String(n)
}

export const SAMPLE_CONFIGS: HyperdriveConfig[] = [
  { id: 'hd1', name: 'analytics-primary', engine: 'postgres', host: 'db.••••.neon.tech', poolSize: 40, cacheHitPct: 88, queries24h: 2_400_000, p50Ms: 11, directP50Ms: 176, p99Ms: 48, status: 'healthy', cachingEnabled: true },
  { id: 'hd2', name: 'crm-replica', engine: 'postgres', host: 'pg.••••.supabase.co', poolSize: 20, cacheHitPct: 72, queries24h: 480_000, p50Ms: 14, directP50Ms: 154, p99Ms: 90, status: 'healthy', cachingEnabled: true },
  { id: 'hd3', name: 'billing-ledger', engine: 'postgres', host: 'db.••••.rds.aws', poolSize: 15, cacheHitPct: 94, queries24h: 1_100_000, p50Ms: 8, directP50Ms: 168, p99Ms: 32, status: 'healthy', cachingEnabled: true },
  { id: 'hd4', name: 'legacy-inventory', engine: 'mysql', host: 'mysql.••••.planetscale', poolSize: 10, cacheHitPct: 61, queries24h: 220_000, p50Ms: 18, directP50Ms: 144, p99Ms: 140, status: 'degraded', cachingEnabled: true },
  { id: 'hd5', name: 'events-warehouse', engine: 'postgres', host: 'db.••••.timescale.io', poolSize: 25, cacheHitPct: 0, queries24h: 90_000, p50Ms: 45, directP50Ms: 54, p99Ms: 320, status: 'caching-off', cachingEnabled: false },
  { id: 'hd6', name: 'sessions-cache', engine: 'mysql', host: 'mysql.••••.neon.tech', poolSize: 12, cacheHitPct: 79, queries24h: 640_000, p50Ms: 12, directP50Ms: 120, p99Ms: 55, status: 'healthy', cachingEnabled: true },
]
