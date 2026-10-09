/**
 * Knowledge layer data model + pure helpers (a NEW Resources panel). Knowledge is a first-class NORTH-STAR
 * primitive. Per ULTIMATE-REQUIREMENTS #33 "Knowledge + Memory = one context layer, TWO VIEWS; scoped
 * (user/org/project/site/agent/team/workflow/customer/run) with provenance, confidence, expiry" + #48
 * "knowledge freshness is first-class" + the Onyx model "continuously-synced, permission-aware, provenance-
 * backed knowledge". This is VIEW 2 — the live OPERATIONAL knowledge layer: individual entries continuously
 * synced FROM sources, each carrying provenance (which source), a confidence score, a scope, and a freshness
 * window (fresh vs STALE — the thing the opportunity engine flags as "stale knowledge"). DISTINCT from
 * /context (VIEW 1 — the "Context & Skills" AUTHORING library of curated collections + reusable skills) and
 * /vectorize (the embedding INDEX those entries are chunked into for RAG). The route is a thin view; the
 * derived logic (counts, filtering, staleness, the resync action) is pure + unit-proven in knowledge.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE entries ("Preview · sample data"); the live binding (the account's real synced
 * knowledge) is a later slice.
 */

export type KnowledgeScope = 'org' | 'project' | 'agent' | 'customer' | 'site'
export const SCOPE_META: Record<KnowledgeScope, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  org: { label: 'Org', dot: 'bg-kumo-brand' },
  project: { label: 'Project', dot: 'bg-kumo-success' },
  agent: { label: 'Agent', dot: 'bg-kumo-warning' },
  customer: { label: 'Customer', dot: 'bg-kumo-inactive' },
  site: { label: 'Site', dot: 'bg-kumo-brand' },
}
export const SCOPES: KnowledgeScope[] = ['org', 'project', 'agent', 'customer', 'site']

/** The outcome of a single sync of a knowledge entry (revealed in the per-entry sync-log expand). */
export type KnowledgeSyncOutcome = 'synced' | 'unchanged' | 'failed'
export const KSYNC_META: Record<KnowledgeSyncOutcome, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  synced: { label: 'Synced', dot: 'bg-kumo-success' },
  unchanged: { label: 'No change', dot: 'bg-kumo-inactive' },
  failed: { label: 'Failed', dot: 'bg-kumo-danger' },
}
export type KnowledgeSyncRun = { at: string; outcome: KnowledgeSyncOutcome; note?: string }

export type KnowledgeEntry = {
  id: string
  title: string
  scope: KnowledgeScope
  source: string // provenance — the connected source it syncs from
  confidence: number // 0-100
  syncedHoursAgo: number
  ttlHours: number // freshness window — stale when syncedHoursAgo > ttlHours
  docs: number // how many documents back this entry (total; `documents` lists a representative sample)
  documents: string[] // the named source documents, revealed in the expand-row (a sample of `docs`)
  syncLog: KnowledgeSyncRun[] // recent syncs of this entry, revealed in the expand-row
}

/** True when the entry is past its freshness window. Pure. */
export function isStale(entry: KnowledgeEntry): boolean {
  return entry.syncedHoursAgo > entry.ttlHours
}

/** Count entries by scope (per-scope filter counts). Pure. */
export function scopeCounts(entries: KnowledgeEntry[]): Record<KnowledgeScope, number> {
  const c: Record<KnowledgeScope, number> = { org: 0, project: 0, agent: 0, customer: 0, site: 0 }
  for (const e of entries) c[e.scope]++
  return c
}

/**
 * Filter by scope ('all' = no scope filter) + a free-text query (case-insensitive over title + source).
 * Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterEntries(entries: KnowledgeEntry[], scope: KnowledgeScope | 'all', query: string): KnowledgeEntry[] {
  const q = query.trim().toLowerCase()
  return entries.filter((e) => {
    if (scope !== 'all' && e.scope !== scope) return false
    if (!q) return true
    return `${e.title} ${e.source}`.toLowerCase().includes(q)
  })
}

/** Count of stale entries (stat strip "Stale"). Pure. */
export function staleCount(entries: KnowledgeEntry[]): number {
  return entries.filter(isStale).length
}

/** Count of distinct sources the knowledge syncs from (stat strip "Sources"). Pure. */
export function sourceCount(entries: KnowledgeEntry[]): number {
  return new Set(entries.map((e) => e.source)).size
}

/**
 * Tally an entry's recent syncs by outcome — powers the expand-row sync-log summary
 * ("2 synced · 1 no change"). Zero-fills every outcome. Pure.
 */
export function knowledgeSyncCounts(log: KnowledgeSyncRun[]): Record<KnowledgeSyncOutcome, number> {
  const c: Record<KnowledgeSyncOutcome, number> = { synced: 0, unchanged: 0, failed: 0 }
  for (const r of log) c[r.outcome]++
  return c
}

/** Mean confidence across entries, rounded (0 for an empty list). Pure. */
export function avgConfidence(entries: KnowledgeEntry[]): number {
  if (entries.length === 0) return 0
  return Math.round(entries.reduce((sum, e) => sum + e.confidence, 0) / entries.length)
}

/**
 * Apply a resync: any STALE entry whose id is in `ids` is refreshed — syncedHoursAgo → 0 (now fresh) and
 * confidence bumped (+3, capped at 100). Fresh entries + non-targeted entries are untouched. Pure — the
 * per-stale Resync button runs through this (mirrors /sandboxes Kill + /research Cancel).
 */
export function applyResync(entries: KnowledgeEntry[], ids: string[]): KnowledgeEntry[] {
  const resync = new Set(ids)
  return entries.map((e) =>
    resync.has(e.id) && isStale(e) ? { ...e, syncedHoursAgo: 0, confidence: Math.min(100, e.confidence + 3) } : e,
  )
}

/** Format freshness: 0 → "just now" · <24 → "Xh ago" · ≥24 → "Xd ago". Pure. */
export function fmtFreshness(syncedHoursAgo: number): string {
  if (syncedHoursAgo === 0) return 'just now'
  if (syncedHoursAgo < 24) return `${syncedHoursAgo}h ago`
  return `${Math.floor(syncedHoursAgo / 24)}d ago`
}

/** A minimal connected-account shape — only what the live DEPTH band reads (from listConnectedAccounts). */
export type ConnectedAccountLike = { label: string }

export type KnowledgeSourcesSummary = {
  headline: string
  sub: string
  state: 'loading' | 'unavailable' | 'empty' | 'connected'
}

/**
 * Summarize the REAL connected accounts (AuthenticatedApi.listConnectedAccounts) into the live DEPTH band that
 * deepens the surface's own "Sources" stat: the accounts actually FEEDING this knowledge layer (vs the sample
 * entries' provenance below). Fail-soft: loading (not yet resolved) / unavailable (null after load — the RPC
 * failed, never a misleading "0 sources") / empty (none connected) / connected (N + up-to-4 labels + "+N more").
 * Pure — the band runs entirely through this (same shape as /sources' summarizeConnectedSources + /models'
 * summarizeModels); the sample entries stay sample (augment-not-replace).
 */
export function summarizeKnowledgeSources(
  accounts: ConnectedAccountLike[] | null,
  loaded: boolean,
): KnowledgeSourcesSummary {
  if (!loaded) return { headline: 'Checking sources…', sub: 'Reading the accounts feeding your knowledge', state: 'loading' }
  if (!accounts) return { headline: 'Sources unavailable', sub: 'Could not read connected sources right now', state: 'unavailable' }
  if (accounts.length === 0) return { headline: 'No live sources yet', sub: 'Connect a source to start syncing knowledge', state: 'empty' }
  const labels = accounts.map((a) => a.label).filter(Boolean)
  const shown = labels.slice(0, 4).join(' · ')
  const extra = labels.length > 4 ? ` +${labels.length - 4} more` : ''
  const noun = accounts.length === 1 ? 'source' : 'sources'
  return { headline: `${accounts.length} ${noun} syncing`, sub: `${shown}${extra}` || 'Feeding your knowledge layer', state: 'connected' }
}

export const SAMPLE_ENTRIES: KnowledgeEntry[] = [
  {
    id: 'k1', title: 'Brand Voice & Style Guide', scope: 'org', source: 'Notion', confidence: 96, syncedHoursAgo: 2, ttlHours: 168, docs: 8,
    documents: ['Tone of voice', 'Logo & color usage', 'Writing principles', 'Do & don’t examples'],
    syncLog: [
      { at: '2h ago', outcome: 'synced' },
      { at: '1d ago', outcome: 'unchanged' },
      { at: '3d ago', outcome: 'synced' },
    ],
  },
  {
    id: 'k2', title: 'Q4 Pricing Sheet', scope: 'project', source: 'Google Drive', confidence: 88, syncedHoursAgo: 320, ttlHours: 72, docs: 3,
    documents: ['Price list Q4', 'Discount matrix', 'Enterprise addendum'],
    syncLog: [
      { at: '13d ago', outcome: 'synced' },
      { at: '20d ago', outcome: 'unchanged' },
    ],
  },
  {
    id: 'k3', title: 'Support Macros & SLAs', scope: 'customer', source: 'Zendesk', confidence: 91, syncedHoursAgo: 6, ttlHours: 48, docs: 24,
    documents: ['Refund macro', 'Escalation SLA', 'Tier-1 responses', 'Outage template'],
    syncLog: [
      { at: '6h ago', outcome: 'synced' },
      { at: '1d ago', outcome: 'synced' },
    ],
  },
  {
    id: 'k4', title: 'API Changelog', scope: 'project', source: 'GitHub', confidence: 99, syncedHoursAgo: 1, ttlHours: 24, docs: 12,
    documents: ['v4 release notes', 'Breaking changes', 'Deprecations', 'Migration guide'],
    syncLog: [
      { at: '1h ago', outcome: 'synced' },
      { at: '5h ago', outcome: 'synced' },
      { at: '1d ago', outcome: 'unchanged' },
    ],
  },
  {
    id: 'k5', title: 'Competitor Teardown', scope: 'org', source: 'Web Research', confidence: 74, syncedHoursAgo: 500, ttlHours: 336, docs: 6,
    documents: ['Competitor A profile', 'Pricing comparison', 'Feature gap matrix', 'Positioning notes'],
    syncLog: [
      { at: '21d ago', outcome: 'synced' },
      { at: '30d ago', outcome: 'failed', note: 'a source page moved — 1 fetch failed' },
    ],
  },
  {
    id: 'k6', title: 'Agent Onboarding Runbook', scope: 'agent', source: 'Notion', confidence: 82, syncedHoursAgo: 240, ttlHours: 168, docs: 5,
    documents: ['Runbook overview', 'Tool setup', 'Escalation paths', 'First-week checklist'],
    syncLog: [
      { at: '10d ago', outcome: 'synced' },
      { at: '17d ago', outcome: 'unchanged' },
    ],
  },
  {
    id: 'k7', title: 'Customer Health Signals', scope: 'customer', source: 'PostHog', confidence: 85, syncedHoursAgo: 3, ttlHours: 24, docs: 9,
    documents: ['Churn signals', 'Engagement score', 'NPS feed', 'Usage anomalies'],
    syncLog: [
      { at: '3h ago', outcome: 'synced' },
      { at: '9h ago', outcome: 'synced' },
    ],
  },
  {
    id: 'k8', title: 'Site Content Index', scope: 'site', source: 'Sitemap Crawl', confidence: 93, syncedHoursAgo: 12, ttlHours: 48, docs: 47,
    documents: ['Home', 'Pricing', 'Docs index', 'Blog archive'],
    syncLog: [
      { at: '12h ago', outcome: 'synced' },
      { at: '1d ago', outcome: 'synced' },
      { at: '2d ago', outcome: 'unchanged' },
    ],
  },
]
