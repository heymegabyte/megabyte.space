/**
 * Search data model + pure helpers (universal CONTENT search — one box over everything your workspace
 * holds: customers · forms · posts · knowledge · tasks · outputs). DISTINCT from ⌘K (which navigates
 * ACTIONS/routes): this searches the CONTENT itself and ranks by relevance, the way a D1 FTS5 index
 * does. The route (routes/search.tsx) is a thin view; the derived logic (tokenize, title-weighted
 * scoring, rank+filter, per-type counts, match highlighting, top hit) is pure + unit-proven in
 * search.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE records (clearly labeled "Preview · sample data"); the live bridge — a D1
 * FTS5 virtual table (`CREATE VIRTUAL TABLE … USING fts5`) with BM25 ranking over real workspace rows,
 * incrementally indexed — is a later slice. The ranking here mirrors FTS5's intuition (a title hit
 * weighs far more than a body hit; every term must appear — AND semantics, FTS5's default).
 */

export type ResultType = 'customer' | 'form' | 'post' | 'knowledge' | 'task' | 'output'

// The surfaces each content type lives in (the "Open →" jump). A precise union so navigate({to}) stays
// type-checked against the route tree.
export type SearchTo = '/customers' | '/forms' | '/social' | '/knowledge' | '/tasks' | '/outputs'

// Per-type label + a graphical brand-family dot + the owning surface. Dots are GRAPHICAL (AA-exempt);
// the label carries the meaning in neutral text (small colored text fails light-mode AA — see memory
// kumo-accent-text-not-aa-in-light).
export const TYPE_META: Record<ResultType, { label: string; dot: string; to: SearchTo }> = {
  customer: { label: 'Customer', dot: 'bg-sky-400', to: '/customers' },
  form: { label: 'Form', dot: 'bg-violet-400', to: '/forms' },
  post: { label: 'Post', dot: 'bg-cyan-400', to: '/social' },
  knowledge: { label: 'Knowledge', dot: 'bg-teal-400', to: '/knowledge' },
  task: { label: 'Task', dot: 'bg-amber-400', to: '/tasks' },
  output: { label: 'Output', dot: 'bg-indigo-400', to: '/outputs' },
}

export const RESULT_TYPES: ResultType[] = ['customer', 'form', 'post', 'knowledge', 'task', 'output']

export type SearchResult = {
  id: string
  title: string
  snippet: string
  type: ResultType
  source: string // where it lives, e.g. "Customers"
  updated: string // display label: "2h ago" · "Yesterday"
  updatedMs: number // recency sort key in minutes-ago (negative = past; nearer 0 = more recent)
}

/** The longest query we tokenize (bounded client input, per the bound-keys lesson). */
export const MAX_QUERY_LENGTH = 100
/** The most terms we score on (a pathological query can't blow up scoring). */
export const MAX_TOKENS = 8

/**
 * Split a query into normalized search terms: lowercased, trimmed, de-duped, non-empty, bounded in both
 * length and count. Pure — the FTS-style matcher + the highlighter both run off this.
 */
export function tokenize(query: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of query.slice(0, MAX_QUERY_LENGTH).toLowerCase().split(/\s+/)) {
    const t = raw.trim()
    if (!t || seen.has(t)) continue
    seen.add(t)
    out.push(t)
    if (out.length >= MAX_TOKENS) break
  }
  return out
}

/** Count non-overlapping occurrences of `term` in `text` (both already lowercased). */
function occurrences(text: string, term: string): number {
  if (!term) return 0
  let n = 0
  let i = text.indexOf(term)
  while (i !== -1) {
    n++
    i = text.indexOf(term, i + term.length)
  }
  return n
}

/**
 * Relevance score for a result against pre-tokenized terms, mirroring FTS5/BM25's intuition: a hit in
 * the TITLE weighs ×3 over the body, and EVERY term must appear somewhere (AND semantics, FTS5's
 * default) or the row is excluded (score 0). Pure + deterministic.
 */
export function scoreResult(r: SearchResult, terms: string[]): number {
  if (terms.length === 0) return 0
  const title = r.title.toLowerCase()
  const haystack = `${r.title} ${r.snippet} ${r.source}`.toLowerCase()
  let score = 0
  for (const t of terms) {
    if (!haystack.includes(t)) return 0 // AND: a missing term disqualifies the row
    score += occurrences(title, t) * 3 + occurrences(haystack, t) // title-weighted over body
  }
  return score
}

/**
 * The search itself: filter by type ('all' = every type), then — WITH a query — keep only scoring rows,
 * ranked by score desc with recency (updatedMs desc) as the tiebreak; with an EMPTY query, show every
 * (type-filtered) row by recency (the "browse the index" state). Pure; stable, non-mutating.
 */
export function searchResults(results: SearchResult[], type: ResultType | 'all', query: string): SearchResult[] {
  const terms = tokenize(query)
  const byType = type === 'all' ? results : results.filter((r) => r.type === type)
  if (terms.length === 0) return [...byType].sort((a, b) => b.updatedMs - a.updatedMs)
  return byType
    .map((r) => ({ r, s: scoreResult(r, terms) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || b.r.updatedMs - a.r.updatedMs)
    .map((x) => x.r)
}

/** Count results per type (for the filter-chip counts). Pure. */
export function typeCounts(results: SearchResult[]): Record<ResultType, number> {
  const counts = { customer: 0, form: 0, post: 0, knowledge: 0, task: 0, output: 0 } as Record<ResultType, number>
  for (const r of results) counts[r.type]++
  return counts
}

/** The title of the single top-ranked hit for a query+type, or '—' if none (the "Top match" stat). Pure. */
export function topMatch(results: SearchResult[], type: ResultType | 'all', query: string): string {
  const hits = searchResults(results, type, query)
  return hits.length ? hits[0].title : '—'
}

export type HighlightSegment = { text: string; match: boolean }

/**
 * Split `text` into segments, marking the spans that match any search term so the view can <mark> them
 * (the FTS "snippet highlight"). Case-insensitive, non-overlapping, order-preserving, longest-term-first
 * so "launch" wins over "la". Pure — no DOM.
 */
export function splitHighlight(text: string, terms: string[]): HighlightSegment[] {
  if (terms.length === 0) return [{ text, match: false }]
  const escaped = [...terms]
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const re = new RegExp(`(${escaped.join('|')})`, 'ig')
  const out: HighlightSegment[] = []
  let last = 0
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0
    if (i > last) out.push({ text: text.slice(last, i), match: false })
    out.push({ text: m[0], match: true })
    last = i + m[0].length
  }
  if (last < text.length) out.push({ text: text.slice(last), match: false })
  return out
}

/**
 * Total UN-weighted occurrences of every term across a result's title + snippet + source — the honest
 * "N matches" count shown on each hit. Distinct from `scoreResult` (which weights title hits ×3 for
 * ranking); this is the plain hit count a reader expects behind a highlight. Pure.
 */
export function countMatches(r: SearchResult, terms: string[]): number {
  if (terms.length === 0) return 0
  const haystack = `${r.title} ${r.snippet} ${r.source}`.toLowerCase()
  let n = 0
  for (const t of terms) n += occurrences(haystack, t)
  return n
}

/**
 * Normalize a relevance score to 0-100 relative to the top hit's score, so the #1 result reads 100% and
 * the rest scale beneath it (the per-result relevance chip + bar). Clamped to [0,100]; a non-positive
 * top or score → 0. Pure.
 */
export function relevancePercent(score: number, topScore: number): number {
  if (topScore <= 0 || score <= 0) return 0
  return Math.max(0, Math.min(100, Math.round((score / topScore) * 100)))
}

export type ResultGroup = { type: ResultType; results: SearchResult[] }

/**
 * Group an already-ranked result list by content type for the "Grouped" view. Within-group order is the
 * incoming (ranked) order; groups are ordered by their FIRST appearance in the flat list, so the group
 * holding the top hit leads. Empty-type groups are omitted. Pure; non-mutating.
 */
export function groupByType(results: SearchResult[]): ResultGroup[] {
  const order: ResultType[] = []
  const byType = new Map<ResultType, SearchResult[]>()
  for (const r of results) {
    let bucket = byType.get(r.type)
    if (!bucket) {
      bucket = []
      byType.set(r.type, bucket)
      order.push(r.type)
    }
    bucket.push(r)
  }
  return order.map((type) => ({ type, results: byType.get(type)! }))
}

export const SAMPLE_RESULTS: SearchResult[] = [
  { id: 'r1', type: 'customer', title: 'Acme Corporation', snippet: 'Enterprise plan · 42 seats · renewed last week · primary contact Dana Okoye', source: 'Customers', updated: '2h ago', updatedMs: -120 },
  { id: 'r2', type: 'customer', title: 'Starlight Dental', snippet: 'Booked 40% more appointments after an agent took the phones', source: 'Customers', updated: 'Yesterday', updatedMs: -1440 },
  { id: 'r3', type: 'form', title: 'Contact — enterprise demo request', snippet: 'Lead from acme.com · scored 92 · routed to Sales · wants a security review', source: 'Forms', updated: '35m ago', updatedMs: -35 },
  { id: 'r4', type: 'form', title: 'Newsletter signup', snippet: 'Spam-filtered submission · subscribed to the launch list', source: 'Forms', updated: '4h ago', updatedMs: -240 },
  { id: 'r5', type: 'post', title: 'We just shipped Megabyte OS', snippet: 'One human + a fleet of agents. Here’s the 60-second tour 🧵 — scheduled to X', source: 'Social', updated: 'in 35m', updatedMs: -5 },
  { id: 'r6', type: 'post', title: 'Opportunity Engine thread', snippet: 'How our autonomous business OS turns a goal into shipped work — a LinkedIn thread', source: 'Social', updated: '2h ago', updatedMs: -120 },
  { id: 'r7', type: 'knowledge', title: 'Durable Workflows vs. Queues', snippet: 'When to reach for a Workflow (resumable, gated) vs. a Queue (async, batched)', source: 'Knowledge', updated: '3d ago', updatedMs: -4320 },
  { id: 'r8', type: 'knowledge', title: 'Edge-native architecture guide', snippet: 'Cloudflare Workers · D1 · Durable Objects · R2 — the estate’s load-bearing primitives', source: 'Knowledge', updated: '1w ago', updatedMs: -10080 },
  { id: 'r9', type: 'task', title: 'Publish the launch thread', snippet: 'Content Agent · scheduled · waiting on the diagram · due today', source: 'Tasks', updated: '1h ago', updatedMs: -60 },
  { id: 'r10', type: 'task', title: 'Security review for Acme', snippet: 'Routed from the enterprise demo form · assigned to the Review Agent', source: 'Tasks', updated: '30m ago', updatedMs: -30 },
  { id: 'r11', type: 'output', title: 'Q3 launch recap (PDF)', snippet: '12 new surfaces, 0 regressions — generated artifact with 3 variants', source: 'Outputs', updated: '5h ago', updatedMs: -300 },
  { id: 'r12', type: 'output', title: 'Weekly ship log dataset', snippet: 'Exported CSV of every shipped surface + its verifier status', source: 'Outputs', updated: 'Yesterday', updatedMs: -1440 },
]
