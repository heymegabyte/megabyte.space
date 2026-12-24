/**
 * Sources data model + pure helpers (a NEW Resources panel). Sources are a first-class NORTH-STAR primitive
 * (the primitive list "Knowledge · Sources · Artifacts" + a searchable resource type in #26). This is the
 * SYNC-CONNECTOR manifest behind the knowledge layer: the external systems the OS continuously pulls from
 * (Notion / GitHub / Zendesk / Drive / PostHog / crawls), each with its ingest HEALTH, sync FREQUENCY,
 * records synced + last-sync time. DISTINCT from /connections (the OAuth ACCOUNT grants — the auth layer)
 * and /knowledge (the synced ENTRIES — the content): this is the ingest-PIPELINE view, one row per connector
 * with sync-ops status. The route is a thin view; the derived logic (counts, filtering, totals, the
 * sync-now action) is pure + unit-proven in sources.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE sources ("Preview · sample data"); the live binding (the account's real synced
 * connectors + ingest metrics) is a later slice.
 */

export type SourceKind = 'docs' | 'code' | 'support' | 'analytics' | 'crawl'
export const KIND_META: Record<SourceKind, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  docs: { label: 'Docs', dot: 'bg-kumo-brand' },
  code: { label: 'Code', dot: 'bg-kumo-success' },
  support: { label: 'Support', dot: 'bg-kumo-warning' },
  analytics: { label: 'Analytics', dot: 'bg-kumo-inactive' },
  crawl: { label: 'Crawl', dot: 'bg-kumo-brand' },
}
export const KINDS: SourceKind[] = ['docs', 'code', 'support', 'analytics', 'crawl']

export type SourceStatus = 'healthy' | 'syncing' | 'degraded' | 'failed'
export const STATUS_META: Record<SourceStatus, { label: string; dot: string }> = {
  healthy: { label: 'Healthy', dot: 'bg-kumo-success' },
  syncing: { label: 'Syncing', dot: 'bg-kumo-brand' },
  degraded: { label: 'Degraded', dot: 'bg-kumo-warning' },
  failed: { label: 'Failed', dot: 'bg-kumo-danger' },
}

/** The outcome of a single sync RUN (revealed in the per-source sync-log expand). */
export type SyncOutcome = 'ok' | 'partial' | 'failed'
export const SYNC_OUTCOME_META: Record<SyncOutcome, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  ok: { label: 'OK', dot: 'bg-kumo-success' },
  partial: { label: 'Partial', dot: 'bg-kumo-warning' },
  failed: { label: 'Failed', dot: 'bg-kumo-danger' },
}
export type SyncRun = { startedAgo: string; outcome: SyncOutcome; records: number; note?: string }

export type Source = {
  id: string
  name: string
  kind: SourceKind
  status: SourceStatus
  records: number // how many docs/records this connector has synced
  lastSync: string
  frequency: 'Realtime' | 'Hourly' | 'Daily' | 'Manual'
  syncLog: SyncRun[] // recent sync runs (records = delta ingested that run), revealed in the expand-row
}

/** Count sources by kind (per-kind filter counts). Pure. */
export function kindCounts(sources: Source[]): Record<SourceKind, number> {
  const c: Record<SourceKind, number> = { docs: 0, code: 0, support: 0, analytics: 0, crawl: 0 }
  for (const s of sources) c[s.kind]++
  return c
}

/** Count sources by status (stat strip: healthy / syncing). Pure. */
export function statusCounts(sources: Source[]): Record<SourceStatus, number> {
  const c: Record<SourceStatus, number> = { healthy: 0, syncing: 0, degraded: 0, failed: 0 }
  for (const s of sources) c[s.status]++
  return c
}

/**
 * Filter by kind ('all' = no kind filter) + a free-text query (case-insensitive over name + kind). Order
 * preserved. Pure — the interactive list runs entirely through this.
 */
export function filterSources(sources: Source[], kind: SourceKind | 'all', query: string): Source[] {
  const q = query.trim().toLowerCase()
  return sources.filter((s) => {
    if (kind !== 'all' && s.kind !== kind) return false
    if (!q) return true
    return `${s.name} ${s.kind}`.toLowerCase().includes(q)
  })
}

/** Total records synced across all sources (stat strip). Pure. */
export function totalRecords(sources: Source[]): number {
  return sources.reduce((sum, s) => sum + s.records, 0)
}

/**
 * Tally a source's recent sync runs by outcome — powers the expand-row summary ("3 ok · 1 partial").
 * Zero-fills every outcome. Pure.
 */
export function syncOutcomeCounts(log: SyncRun[]): Record<SyncOutcome, number> {
  const c: Record<SyncOutcome, number> = { ok: 0, partial: 0, failed: 0 }
  for (const r of log) c[r.outcome]++
  return c
}

/**
 * Apply a sync-now: any NON-syncing source whose id is in `ids` transitions to 'syncing' with lastSync
 * reset to "just now". Already-syncing sources are untouched. Pure — the per-source "Sync now" button runs
 * through this (mirrors /knowledge Resync + /sandboxes Kill).
 */
export function applySyncNow(sources: Source[], ids: string[]): Source[] {
  const sync = new Set(ids)
  return sources.map((s) =>
    sync.has(s.id) && s.status !== 'syncing' ? { ...s, status: 'syncing' as SourceStatus, lastSync: 'just now' } : s,
  )
}

/** Compact count: 760 → "760" · 19_350 → "19.4k". Pure. */
export function fmtCount(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${n}`
}

/** A minimal connected-account shape — only what the live band reads (from listConnectedAccounts). */
export type ConnectedSourceLike = { label: string }

export type ConnectedSourcesSummary = {
  headline: string
  sub: string
  state: 'loading' | 'unavailable' | 'empty' | 'connected'
}

/**
 * Summarize the REAL connected accounts (from AuthenticatedApi.listConnectedAccounts) into the live band: a
 * count headline + the account labels. Fail-soft: loading (not yet resolved) / unavailable (null, the RPC
 * failed) / empty (none connected) / connected (N + labels). Pure — the DEPTH band runs entirely through this
 * (same shape as /ai-gateway's deriveGatewayStatus); the sample sync status below the band stays sample.
 */
export function summarizeConnectedSources(accounts: ConnectedSourceLike[] | null, loaded: boolean): ConnectedSourcesSummary {
  if (!loaded) return { headline: 'Loading…', sub: 'Reading your connected accounts', state: 'loading' }
  if (!accounts) return { headline: 'Unavailable', sub: 'Could not read connected accounts right now', state: 'unavailable' }
  if (accounts.length === 0) return { headline: 'No live sources yet', sub: 'Connect an account to start syncing knowledge', state: 'empty' }
  const labels = accounts.map((a) => a.label).filter(Boolean)
  const shown = labels.slice(0, 4).join(' · ')
  const extra = labels.length > 4 ? ` +${labels.length - 4} more` : ''
  return { headline: `${accounts.length} connected`, sub: `${shown}${extra}` || 'Connected accounts', state: 'connected' }
}

export const SAMPLE_SOURCES: Source[] = [
  {
    id: 'src1', name: 'Notion', kind: 'docs', status: 'healthy', records: 1240, lastSync: '2h ago', frequency: 'Hourly',
    syncLog: [
      { startedAgo: '2h ago', outcome: 'ok', records: 24 },
      { startedAgo: '3h ago', outcome: 'ok', records: 12 },
      { startedAgo: '4h ago', outcome: 'ok', records: 8 },
    ],
  },
  {
    id: 'src2', name: 'GitHub', kind: 'code', status: 'healthy', records: 890, lastSync: '15m ago', frequency: 'Realtime',
    syncLog: [
      { startedAgo: '15m ago', outcome: 'ok', records: 3 },
      { startedAgo: '32m ago', outcome: 'ok', records: 5 },
      { startedAgo: '1h ago', outcome: 'ok', records: 2 },
    ],
  },
  {
    id: 'src3', name: 'Zendesk', kind: 'support', status: 'healthy', records: 3200, lastSync: '1h ago', frequency: 'Hourly',
    syncLog: [
      { startedAgo: '1h ago', outcome: 'ok', records: 40 },
      { startedAgo: '2h ago', outcome: 'ok', records: 55 },
      { startedAgo: '3h ago', outcome: 'partial', records: 12, note: 'rate-limited — retried the remainder' },
    ],
  },
  {
    id: 'src4', name: 'Google Drive', kind: 'docs', status: 'degraded', records: 540, lastSync: '8h ago', frequency: 'Daily',
    syncLog: [
      { startedAgo: '8h ago', outcome: 'partial', records: 20, note: '3 files skipped (permission denied)' },
      { startedAgo: '1d ago', outcome: 'ok', records: 60 },
      { startedAgo: '2d ago', outcome: 'ok', records: 48 },
    ],
  },
  {
    id: 'src5', name: 'PostHog', kind: 'analytics', status: 'healthy', records: 12400, lastSync: '30m ago', frequency: 'Hourly',
    syncLog: [
      { startedAgo: '30m ago', outcome: 'ok', records: 410 },
      { startedAgo: '1h ago', outcome: 'ok', records: 380 },
    ],
  },
  {
    id: 'src6', name: 'Sitemap Crawl', kind: 'crawl', status: 'syncing', records: 320, lastSync: 'just now', frequency: 'Daily',
    syncLog: [
      { startedAgo: '1d ago', outcome: 'ok', records: 120 },
      { startedAgo: '2d ago', outcome: 'ok', records: 95 },
    ],
  },
  {
    id: 'src7', name: 'Slack', kind: 'docs', status: 'failed', records: 0, lastSync: '1d ago', frequency: 'Realtime',
    syncLog: [
      { startedAgo: '1d ago', outcome: 'failed', records: 0, note: 'token expired — reconnect the account' },
      { startedAgo: '2d ago', outcome: 'ok', records: 30 },
    ],
  },
  {
    id: 'src8', name: 'Confluence', kind: 'docs', status: 'healthy', records: 760, lastSync: '3h ago', frequency: 'Daily',
    syncLog: [
      { startedAgo: '3h ago', outcome: 'ok', records: 15 },
      { startedAgo: '1d ago', outcome: 'ok', records: 22 },
    ],
  },
]
