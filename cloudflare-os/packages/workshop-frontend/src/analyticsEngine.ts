/**
 * Analytics Engine data model + pure helpers (a NEW Resources panel). Cloudflare Analytics Engine is the
 * OS's RAW telemetry layer — write custom time-series events with `writeDataPoint()`, query them with SQL
 * (PROJECTSITES-ABSORPTION: "Native CF Analytics Engine sampling, HTTP cache ratio, bot traffic filter" +
 * "Analytics Engine default for metrics"). DISTINCT from /analytics (the visitor/conversion FUNNEL) and
 * /metrics (per-gadget request/latency) — this is the DATASET + SAMPLING + SQL-over-events primitive those
 * dashboards are built ON. The route is a thin view; the derived logic (counts, filtering, totals, avg
 * sampling, formatting) is pure + unit-proven in analyticsEngine.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE datasets + a sample SQL query ("Preview · sample data"); the live bridge (the
 * real Analytics Engine SQL API over the account's datasets) is a later slice.
 */

export type DatasetCategory = 'http' | 'custom' | 'bot' | 'perf'
// Accent on the DOT (graphical); labels render in neutral text (AA both themes).
export const CATEGORY_META: Record<DatasetCategory, { label: string; dot: string }> = {
  http: { label: 'HTTP', dot: 'bg-kumo-brand' },
  custom: { label: 'Custom', dot: 'bg-kumo-success' },
  bot: { label: 'Bot', dot: 'bg-kumo-danger' },
  perf: { label: 'Perf', dot: 'bg-kumo-warning' },
}
export const CATEGORIES: DatasetCategory[] = ['http', 'custom', 'bot', 'perf']

export type AnalyticsDataset = {
  id: string
  name: string // the dataset name (the "table" writeDataPoint targets)
  category: DatasetCategory
  dataPoints24h: number // data points written in the last 24h
  samplingPct: number // the dataset's sampling rate (100 = unsampled)
  retentionDays: number
  lastWrite: string // relative time
}

/** Count datasets by category (stat strip + per-category filter counts). Pure. */
export function categoryCounts(datasets: AnalyticsDataset[]): Record<DatasetCategory, number> {
  const c: Record<DatasetCategory, number> = { http: 0, custom: 0, bot: 0, perf: 0 }
  for (const d of datasets) c[d.category]++
  return c
}

/**
 * Filter by category ('all' = no category filter) + a free-text query (case-insensitive over name +
 * category label). Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterDatasets(datasets: AnalyticsDataset[], category: DatasetCategory | 'all', query: string): AnalyticsDataset[] {
  const q = query.trim().toLowerCase()
  return datasets.filter((d) => {
    if (category !== 'all' && d.category !== category) return false
    if (!q) return true
    return `${d.name} ${CATEGORY_META[d.category].label}`.toLowerCase().includes(q)
  })
}

/** Total data points written across all datasets in the last 24h. Pure. */
export function totalDataPoints(datasets: AnalyticsDataset[]): number {
  return datasets.reduce((sum, d) => sum + d.dataPoints24h, 0)
}

/** Mean sampling rate across datasets, rounded (0 for an empty list). Pure. */
export function avgSamplingPct(datasets: AnalyticsDataset[]): number {
  if (datasets.length === 0) return 0
  return Math.round(datasets.reduce((sum, d) => sum + d.samplingPct, 0) / datasets.length)
}

/** Format a count compactly: 4_200_000 → "4.2M", 38_000 → "38.0K", 420 → "420". Pure. */
export function fmtCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return String(n)
}

/** Buckets in a dataset's 24h write-volume sparkline (12 × 2-hour buckets over the last day). */
export const VOLUME_TREND_POINTS = 12

/**
 * A tiny deterministic 0..1 sequence seeded by a string (FNV-1a hash → mulberry32). Stable across renders,
 * non-cryptographic — just enough to shape a believable, non-flat volume curve. Pure. (Same primitive as
 * budgets.spendTrajectory, kept local to avoid a cross-route private import.)
 */
function seededFloats(seed: string, n: number): number[] {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  let a = h >>> 0
  const out: number[] = []
  for (let i = 0; i < n; i++) {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    out.push(((t ^ (t >>> 14)) >>> 0) / 4294967296)
  }
  return out
}

/**
 * A deterministic illustrative 24h write-volume series for a dataset's mini sparkline — `points` buckets
 * (2-hour each) whose mean tracks dataPoints24h/points, seeded by the dataset id so the shape is stable
 * (never jitters) and unit-testable. Every bucket is a non-negative integer; a zero-volume dataset returns
 * a flat zero series; points ≤ 0 returns []. Pure — illustrative under the "Preview · sample data" banner
 * (the live Analytics Engine SQL rollup is a later slice). Per the pure-logic-unit-test lesson.
 */
export function datasetVolumeTrend(ds: AnalyticsDataset, points = VOLUME_TREND_POINTS): number[] {
  if (points <= 0) return []
  if (ds.dataPoints24h <= 0) return new Array(points).fill(0)
  const base = ds.dataPoints24h / points
  // factor ∈ [0.45, 1.55) with mean ≈ 1.0 → the series averages the per-bucket base with believable peaks.
  return seededFloats(ds.id, points).map((f) => Math.round(base * (0.45 + f * 1.1)))
}

export const SAMPLE_DATASETS: AnalyticsDataset[] = [
  { id: 'ds1', name: 'http_requests', category: 'http', dataPoints24h: 4_200_000, samplingPct: 10, retentionDays: 90, lastWrite: 'now' },
  { id: 'ds2', name: 'worker_events', category: 'custom', dataPoints24h: 1_800_000, samplingPct: 100, retentionDays: 30, lastWrite: 'now' },
  { id: 'ds3', name: 'ai_inference', category: 'custom', dataPoints24h: 142_000, samplingPct: 100, retentionDays: 90, lastWrite: '2m ago' },
  { id: 'ds4', name: 'bot_detections', category: 'bot', dataPoints24h: 38_000, samplingPct: 100, retentionDays: 90, lastWrite: 'now' },
  { id: 'ds5', name: 'cache_analytics', category: 'perf', dataPoints24h: 2_100_000, samplingPct: 10, retentionDays: 30, lastWrite: 'now' },
  { id: 'ds6', name: 'lead_events', category: 'custom', dataPoints24h: 24_000, samplingPct: 100, retentionDays: 90, lastWrite: '5m ago' },
  { id: 'ds7', name: 'page_perf', category: 'perf', dataPoints24h: 890_000, samplingPct: 25, retentionDays: 30, lastWrite: 'now' },
]

/** A CF-signature metric Analytics Engine surfaces (HTTP cache hit ratio over the http dataset). Sample. */
export const CACHE_HIT_PCT = 94.2

/** A sample Analytics Engine SQL query (the SQL-over-events API) + its result rows — the signature view. */
export const SAMPLE_QUERY = `SELECT
  blob1 AS route,
  COUNT() AS requests,
  SUM(_sample_interval) AS est_total
FROM http_requests
WHERE timestamp > NOW() - INTERVAL '24' HOUR
GROUP BY route
ORDER BY est_total DESC
LIMIT 5`

export const SAMPLE_QUERY_ROWS: { route: string; requests: number; estTotal: number }[] = [
  { route: '/', requests: 142_000, estTotal: 1_420_000 },
  { route: '/signin', requests: 38_400, estTotal: 384_000 },
  { route: '/api/auth/ok', requests: 29_100, estTotal: 291_000 },
  { route: '/pulse', requests: 12_800, estTotal: 128_000 },
  { route: '/gadgets', requests: 9_600, estTotal: 96_000 },
]
