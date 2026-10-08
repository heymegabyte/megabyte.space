/**
 * AI Search (AutoRAG) data model + pure helpers — Cloudflare's MANAGED retrieval-augmented generation:
 * point an index at a data source (R2 bucket · website crawl · D1 · the knowledge layer), AutoRAG chunks
 * + embeds + keeps it fresh, then you ASK in natural language and get a generated answer WITH citations
 * back to the source chunks. DISTINCT from /vectorize (the raw vector primitive AutoRAG builds ON),
 * /search (keyword FTS over workspace content) and /knowledge (the synced source registry): AutoRAG is
 * the end-to-end ask → cited-answer pipeline. The route (routes/autorag.tsx) is a thin view; the derived
 * logic (status counts, filter, totals, the sample answer lookup) is pure + unit-proven in autorag.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE indexes + SAMPLE answers (clearly "Preview · sample data"); the live bridge
 * — a real AutoRAG instance bound to R2/website, embeddings via Workers AI, hybrid (BM25 + vector)
 * retrieval + a generation model — is a later slice. The status vocabulary + per-row accent reuse the
 * shared surfaceAccent helper, identical to Compute/Queues/Logs, so attention rows pop the same way.
 */
import type { RowAccent } from './surfaceAccent'

export type RagStatus = 'ready' | 'indexing' | 'error'
export type RagSourceKind = 'r2' | 'website' | 'd1' | 'knowledge'

export type RagIndex = {
  id: string
  name: string
  sourceKind: RagSourceKind
  source: string // human source label, e.g. "r2://docs-bucket"
  status: RagStatus
  documents: number // indexed chunks/documents
  embedModel: string // e.g. "@cf/baai/bge-m3"
  lastSynced: string // display label: "12m ago"
  lastSyncedMs: number // recency sort key (negative = minutes-ago)
}

export type Citation = {
  indexId: string
  title: string
  source: string
  chunk: string // the retrieved source excerpt the answer was grounded on (drill-in preview)
  score: number // hybrid-retrieval relevance 0–1 (BM25 + vector), for ranking + a display %
}
export type SampleAnswer = { question: string; answer: string; citations: Citation[] }

export const RAG_STATUSES: RagStatus[] = ['ready', 'indexing', 'error']

// Per-source-kind label + a graphical brand-family dot. Dots are GRAPHICAL (AA-exempt); labels carry the
// meaning in neutral text (small colored text fails light-mode AA — memory kumo-accent-text-not-aa-in-light).
export const SOURCE_META: Record<RagSourceKind, { label: string; dot: string }> = {
  r2: { label: 'R2 bucket', dot: 'bg-cyan-400' },
  website: { label: 'Website', dot: 'bg-sky-400' },
  d1: { label: 'D1', dot: 'bg-violet-400' },
  knowledge: { label: 'Knowledge', dot: 'bg-teal-400' },
}

// Per-status label + a graphical dot + a sort rank + the shared per-row LEFT-BORDER accent
// (surfaceAccent.ts) — identical vocabulary to Compute/Queues so an erroring/indexing index pops.
export const STATUS_META: Record<RagStatus, { label: string; dot: string; rank: number; accent: RowAccent }> = {
  ready: { label: 'Ready', dot: 'bg-kumo-success', rank: 0, accent: 'none' },
  indexing: { label: 'Indexing', dot: 'bg-kumo-warning', rank: 1, accent: 'warning' },
  error: { label: 'Error', dot: 'bg-kumo-danger', rank: 2, accent: 'danger' },
}

/** The shared per-row LEFT-BORDER accent for an index — 'warning' while indexing, 'danger' on error. Pure. */
export function ragAccent(status: RagStatus): RowAccent {
  return STATUS_META[status].accent
}

/** Count indexes per status (for the stat strip + filter-pill counts). Pure. */
export function statusCounts(indexes: RagIndex[]): Record<RagStatus, number> {
  const counts = { ready: 0, indexing: 0, error: 0 } as Record<RagStatus, number>
  for (const i of indexes) counts[i.status]++
  return counts
}

/**
 * Filter by status ('all' = every status), then — with a non-blank query — keep rows whose name OR source
 * contains the (trimmed, lowercased) needle. Pure; stable, non-mutating.
 */
export function filterIndexes(indexes: RagIndex[], status: RagStatus | 'all', query: string): RagIndex[] {
  const byStatus = status === 'all' ? indexes : indexes.filter((i) => i.status === status)
  const needle = query.trim().toLowerCase()
  if (!needle) return byStatus
  return byStatus.filter(
    (i) => i.name.toLowerCase().includes(needle) || i.source.toLowerCase().includes(needle),
  )
}

/** Total indexed documents across every index — the "Documents" stat. Pure. */
export function totalDocuments(indexes: RagIndex[]): number {
  return indexes.reduce((n, i) => n + i.documents, 0)
}

/** How many indexes are query-ready — the "Ready" stat. Pure. */
export function readyCount(indexes: RagIndex[]): number {
  return indexes.filter((i) => i.status === 'ready').length
}

/**
 * Resolve a question to a SAMPLE answer: an exact/substring (either direction) case-insensitive match,
 * else the first sample answer as a graceful fallback (so the demo always shows a cited answer); null only
 * when there are no sample answers at all. Pure — the route calls this when a suggested question is picked.
 */
export function answerFor(question: string, answers: SampleAnswer[]): SampleAnswer | null {
  if (answers.length === 0) return null
  const needle = question.trim().toLowerCase()
  if (!needle) return answers[0]
  const hit = answers.find((a) => {
    const q = a.question.toLowerCase()
    return q.includes(needle) || needle.includes(q)
  })
  return hit ?? answers[0]
}

/**
 * Citations ranked by retrieval relevance (score desc), stable for equal scores — the order a real
 * hybrid (BM25 + vector) retriever would surface them, most-relevant chunk first. Pure, non-mutating.
 */
export function sortedCitations(citations: Citation[]): Citation[] {
  return citations
    .map((c, i) => ({ c, i }))
    .sort((a, b) => b.c.score - a.c.score || a.i - b.i)
    .map(({ c }) => c)
}

/** A citation's retrieval relevance as an integer percent (0–100), clamped. Pure — for the drill-in chip/preview. */
export function relevancePct(score: number): number {
  return Math.round(Math.max(0, Math.min(1, score)) * 100)
}

// ── Stat-card micro-viz derivations (fire-268) — fill the sparse stat cards with honest, graphical-only
// breakdowns of the SAME index set. All pure + non-mutating; the colored meaning lives in the bars/dots
// (AA-exempt graphics) while card captions stay neutral text (memory kumo-accent-text-not-aa-in-light).

/** Count indexes per source KIND — the Sources stat-card breakdown. Pure. */
export function sourceKindCounts(indexes: RagIndex[]): Record<RagSourceKind, number> {
  const counts = { r2: 0, website: 0, d1: 0, knowledge: 0 } as Record<RagSourceKind, number>
  for (const i of indexes) counts[i.sourceKind]++
  return counts
}

/** The source KINDS actually present, in SOURCE_META order — the Sources stat-card legend. Pure. */
export function presentSourceKinds(indexes: RagIndex[]): RagSourceKind[] {
  const counts = sourceKindCounts(indexes)
  return (Object.keys(SOURCE_META) as RagSourceKind[]).filter((k) => counts[k] > 0)
}

/** Percent of indexes that are query-ready (0–100, 0 when empty — never NaN) — the Ready stat-card ratio bar. Pure. */
export function readyPct(indexes: RagIndex[]): number {
  if (indexes.length === 0) return 0
  return Math.round((readyCount(indexes) / indexes.length) * 100)
}

/** Status composition as ordered segments (RAG_STATUSES order) with each status's share — the Indexes stat-card bar. Pure. */
export function statusComposition(indexes: RagIndex[]): { status: RagStatus; count: number; pct: number }[] {
  const counts = statusCounts(indexes)
  const total = indexes.length || 1
  return RAG_STATUSES.map((status) => ({ status, count: counts[status], pct: Math.round((counts[status] / total) * 100) }))
}

/**
 * Per-index document share (documents desc, zero-doc indexes dropped), each tagged with its source kind
 * for a kind-colored distribution bar — the Documents stat-card micro-viz. Pure, non-mutating.
 */
export function documentShares(
  indexes: RagIndex[],
): { id: string; sourceKind: RagSourceKind; documents: number; pct: number }[] {
  const total = totalDocuments(indexes) || 1
  return indexes
    .filter((i) => i.documents > 0)
    .sort((a, b) => b.documents - a.documents)
    .map((i) => ({ id: i.id, sourceKind: i.sourceKind, documents: i.documents, pct: Math.round((i.documents / total) * 100) }))
}

export const SAMPLE_INDEXES: RagIndex[] = [
  { id: 'rag-docs', name: 'Product docs', sourceKind: 'r2', source: 'r2://megabyte-docs', status: 'ready', documents: 1284, embedModel: '@cf/baai/bge-m3', lastSynced: '12m ago', lastSyncedMs: -12 },
  { id: 'rag-site', name: 'Marketing site', sourceKind: 'website', source: 'https://megabyte.space', status: 'ready', documents: 212, embedModel: '@cf/baai/bge-m3', lastSynced: '1h ago', lastSyncedMs: -60 },
  { id: 'rag-handbook', name: 'Team handbook', sourceKind: 'knowledge', source: 'knowledge://handbook', status: 'ready', documents: 468, embedModel: '@cf/baai/bge-large-en-v1.5', lastSynced: '3h ago', lastSyncedMs: -180 },
  { id: 'rag-support', name: 'Support tickets', sourceKind: 'd1', source: 'd1://support_threads', status: 'indexing', documents: 940, embedModel: '@cf/baai/bge-m3', lastSynced: 'syncing now', lastSyncedMs: 0 },
  { id: 'rag-changelog', name: 'Changelog', sourceKind: 'r2', source: 'r2://release-notes', status: 'ready', documents: 96, embedModel: '@cf/baai/bge-m3', lastSynced: 'Yesterday', lastSyncedMs: -1440 },
  { id: 'rag-legacy', name: 'Legacy wiki (v1)', sourceKind: 'website', source: 'https://old.megabyte.space', status: 'error', documents: 0, embedModel: '@cf/baai/bge-m3', lastSynced: '2d ago', lastSyncedMs: -2880 },
]

export const SAMPLE_ANSWERS: SampleAnswer[] = [
  {
    question: 'How do I enable magic-link sign-in?',
    answer:
      'Magic-link is on by default via Better Auth — a user enters their email at /signin and receives a one-time link sent through Amazon SES from hey@megabyte.space. No password or SSO app is required. Google and GitHub SSO sit alongside it on the same screen.',
    citations: [
      {
        indexId: 'rag-docs',
        title: 'Auth · passwordless magic-link',
        source: 'r2://megabyte-docs/auth/magic-link.md',
        chunk:
          'Magic-link sign-in is enabled by default. When a user submits their email at /signin, Better Auth issues a single-use token and Amazon SES delivers the link from hey@megabyte.space. The link expires after a short window; no password is ever stored.',
        score: 0.94,
      },
      {
        indexId: 'rag-handbook',
        title: 'Onboarding — first sign-in',
        source: 'knowledge://handbook/onboarding',
        chunk:
          'New teammates sign in with a magic link — there is no password to set. Google and GitHub SSO appear on the same screen for anyone who prefers an existing identity provider.',
        score: 0.81,
      },
    ],
  },
  {
    question: 'What is the autostop policy for idle environments?',
    answer:
      'Idle governed environments autostop after their inactivity window to stop burning quota, then can be resumed on demand or deleted at end-of-life. Each environment carries its own resource quota + budget cap, so an idle one costs nothing while stopped.',
    citations: [
      {
        indexId: 'rag-handbook',
        title: 'Environments — lifecycle & autostop',
        source: 'knowledge://handbook/environments',
        chunk:
          'Every governed environment has an inactivity window. Once idle past it, the environment autostops and releases its compute so quota is not burned. It can be resumed on demand, or deleted at end-of-life per its lifecycle policy.',
        score: 0.91,
      },
      {
        indexId: 'rag-docs',
        title: 'Governed workspaces',
        source: 'r2://megabyte-docs/workspaces/governance.md',
        chunk:
          'A workspace carries its own resource quota and budget cap. While stopped it costs nothing; spend is metered only against the cap during active sessions, and crossing the cap pauses the workspace.',
        score: 0.86,
      },
    ],
  },
  {
    question: 'Which embedding model does AI Search use?',
    answer:
      'Indexes default to @cf/baai/bge-m3 (multilingual, 1024-dim) via Workers AI, with @cf/baai/bge-large-en-v1.5 available for English-heavy corpora. Retrieval is hybrid — BM25 keyword scoring combined with vector similarity — and every answer cites the source chunks it drew from.',
    citations: [
      {
        indexId: 'rag-docs',
        title: 'AI Search · embedding models',
        source: 'r2://megabyte-docs/ai-search/embeddings.md',
        chunk:
          'The default embedding model is @cf/baai/bge-m3 — multilingual, 1024-dimensional — served keyless through Workers AI. @cf/baai/bge-large-en-v1.5 is available for English-heavy corpora. Retrieval combines BM25 keyword scoring with vector similarity.',
        score: 0.88,
      },
      {
        indexId: 'rag-changelog',
        title: 'Added bge-m3 as the default',
        source: 'r2://release-notes/2026-09.md',
        chunk:
          'bge-m3 is now the default embedding model for new indexes, replacing bge-base. Existing indexes keep their model until re-indexed. Hybrid retrieval cites the exact chunks each answer drew from.',
        score: 0.9,
      },
    ],
  },
]

/** The suggested questions shown before the user asks — each resolves to a SAMPLE_ANSWERS entry. */
export const SUGGESTED_QUESTIONS: string[] = SAMPLE_ANSWERS.map((a) => a.question)
