/**
 * Vectorize data model + pure helpers (the vector-DB surface — a NEW Resources panel). Gadgets that do
 * semantic search / RAG embed content into a Cloudflare Vectorize index + query by similarity. Distinct
 * from /database (structured SQL) and /context (knowledge collections): this is the EMBEDDING + nearest-
 * neighbour layer. The route is a thin view; the derived logic (totals, metric counts, top-matches sort,
 * filtering) is pure + unit-proven in vectorize.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE indexes + a representative similarity query per index (clearly labeled
 * "Preview · sample data"); the live bridge (the Vectorize query/insert API) is a later slice.
 */
import { formatBytes } from './storage'

export { formatBytes }

export type DistanceMetric = 'cosine' | 'euclidean' | 'dot'

// Accent on the DOT (graphical); labels render in neutral text (AA both themes).
export const METRIC_META: Record<DistanceMetric, { label: string; dot: string }> = {
  cosine: { label: 'Cosine', dot: 'bg-kumo-brand' },
  euclidean: { label: 'Euclidean', dot: 'bg-kumo-success' },
  dot: { label: 'Dot product', dot: 'bg-kumo-warning' },
}

export const METRICS: DistanceMetric[] = ['cosine', 'euclidean', 'dot']

export type VectorMatch = {
  id: string
  text: string
  score: number // similarity 0..1
}

export type VectorIndex = {
  id: string
  name: string
  dimensions: number
  metric: DistanceMetric
  vectors: number
  sizeBytes: number
  gadget: string
  queries24h: number
  query: string // a representative query
  matches: VectorMatch[] // its top matches
}

/** Total vectors across all indexes. Pure. */
export function totalVectors(indexes: VectorIndex[]): number {
  return indexes.reduce((n, i) => n + i.vectors, 0)
}

/** Total 24h queries across all indexes. Pure. */
export function totalQueries(indexes: VectorIndex[]): number {
  return indexes.reduce((n, i) => n + i.queries24h, 0)
}

/** Total on-disk size across all indexes (bytes). Pure. */
export function totalSize(indexes: VectorIndex[]): number {
  return indexes.reduce((n, i) => n + i.sizeBytes, 0)
}

/** Count indexes by distance metric (for the stat strip + per-metric filter counts). Pure. */
export function metricCounts(indexes: VectorIndex[]): Record<DistanceMetric, number> {
  const counts: Record<DistanceMetric, number> = { cosine: 0, euclidean: 0, dot: 0 }
  for (const i of indexes) counts[i.metric]++
  return counts
}

/** An index's matches sorted by similarity score, highest first (a copy — does not mutate). Pure. */
export function topMatches(index: VectorIndex): VectorMatch[] {
  return [...index.matches].sort((a, b) => b.score - a.score)
}

/**
 * Filter by metric ('all' = no metric filter) + a free-text query (case-insensitive substring over
 * name + gadget). Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterIndexes(indexes: VectorIndex[], metric: DistanceMetric | 'all', query: string): VectorIndex[] {
  const q = query.trim().toLowerCase()
  return indexes.filter((i) => {
    if (metric !== 'all' && i.metric !== metric) return false
    if (!q) return true
    return `${i.name} ${i.gadget}`.toLowerCase().includes(q)
  })
}

export const SAMPLE_INDEXES: VectorIndex[] = [
  {
    id: 'v1', name: 'docs-embeddings', dimensions: 768, metric: 'cosine', vectors: 48_210, sizeBytes: 162_000_000, gadget: 'Knowledge Agent', queries24h: 3_420, query: 'how do I rotate an API key?',
    matches: [
      { id: 'm1', text: 'Secrets › rotating a key: open the gadget, go to Secrets, press Rotate…', score: 0.91 },
      { id: 'm2', text: 'All secrets are masked; only the last 4 chars are shown after save.', score: 0.84 },
      { id: 'm3', text: 'API keys live in Connections; per-gadget overrides in Secrets.', score: 0.77 },
    ],
  },
  {
    id: 'v2', name: 'support-tickets', dimensions: 1536, metric: 'cosine', vectors: 128_900, sizeBytes: 820_000_000, gadget: 'Inbox Agent', queries24h: 8_900, query: 'customer can’t log in after password reset',
    matches: [
      { id: 'm4', text: 'Ticket #4821 — reset loop fixed by clearing the stale session cookie.', score: 0.88 },
      { id: 'm5', text: 'Known issue: magic-link expiry too short; extended to 15m.', score: 0.74 },
    ],
  },
  {
    id: 'v3', name: 'product-catalog', dimensions: 384, metric: 'dot', vectors: 12_040, sizeBytes: 19_000_000, gadget: 'Lead Scorer', queries24h: 1_210, query: 'lightweight running shoes under $120',
    matches: [
      { id: 'm6', text: 'Aero Trainer 2 — 210g, breathable mesh, $109.', score: 0.82 },
      { id: 'm7', text: 'Dash Lite — minimalist, $95, limited stock.', score: 0.79 },
    ],
  },
  {
    id: 'v4', name: 'face-dedup', dimensions: 512, metric: 'euclidean', vectors: 90_300, sizeBytes: 231_000_000, gadget: 'Media Orchestrator', queries24h: 440, query: 'nearest duplicates of upload 0x9f2a',
    matches: [
      { id: 'm8', text: 'match 0x9f2a ↔ 0x7c10 (distance 0.04) — likely duplicate.', score: 0.96 },
    ],
  },
]
