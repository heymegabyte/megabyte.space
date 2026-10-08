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

export type Citation = { indexId: string; title: string; source: string }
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
      { indexId: 'rag-docs', title: 'Auth · passwordless magic-link', source: 'r2://megabyte-docs' },
      { indexId: 'rag-handbook', title: 'Onboarding — first sign-in', source: 'knowledge://handbook' },
    ],
  },
  {
    question: 'What is the autostop policy for idle environments?',
    answer:
      'Idle governed environments autostop after their inactivity window to stop burning quota, then can be resumed on demand or deleted at end-of-life. Each environment carries its own resource quota + budget cap, so an idle one costs nothing while stopped.',
    citations: [
      { indexId: 'rag-handbook', title: 'Environments — lifecycle & autostop', source: 'knowledge://handbook' },
      { indexId: 'rag-docs', title: 'Governed workspaces', source: 'r2://megabyte-docs' },
    ],
  },
  {
    question: 'Which embedding model does AI Search use?',
    answer:
      'Indexes default to @cf/baai/bge-m3 (multilingual, 1024-dim) via Workers AI, with @cf/baai/bge-large-en-v1.5 available for English-heavy corpora. Retrieval is hybrid — BM25 keyword scoring combined with vector similarity — and every answer cites the source chunks it drew from.',
    citations: [
      { indexId: 'rag-docs', title: 'AI Search · embedding models', source: 'r2://megabyte-docs' },
      { indexId: 'rag-changelog', title: 'Added bge-m3 as the default', source: 'r2://release-notes' },
    ],
  },
]

/** The suggested questions shown before the user asks — each resolves to a SAMPLE_ANSWERS entry. */
export const SUGGESTED_QUESTIONS: string[] = SAMPLE_ANSWERS.map((a) => a.question)
