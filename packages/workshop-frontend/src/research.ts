/**
 * Research runs data model + pure helpers (a NEW Resources panel). Research is a first-class NORTH-STAR
 * primitive ("Research · Computers · Tools · Skills · MCP-Apps…") modeled on the Manus pattern the docs call
 * out: "decompose → parallel research/exec → synthesize to ACTIONS". A research RUN takes an objective, fans
 * out across PARALLEL sources, then synthesizes findings you can promote to actions. DISTINCT from /agents
 * (the autonomous workers that LAUNCH research), /tasks (the generic work tracker) and /knowledge-context
 * (the curated library): this is the live parallel-research-run view — objective, depth, model, sources
 * gathered, findings synthesized, status. The route is a thin view; the derived logic (counts, filtering,
 * averages, the cancel action) is pure + unit-proven in research.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE runs ("Preview · sample data"); the live binding (real research runs the
 * account's agents launch) is a later slice. Models shown reflect the DeepSeek-default routing direction
 * (most runs → DeepSeek; deep/judgement runs → Claude).
 */

export type ResearchStatus = 'researching' | 'synthesizing' | 'done' | 'failed'
export const STATUS_META: Record<ResearchStatus, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  researching: { label: 'Researching', dot: 'bg-kumo-brand' },
  synthesizing: { label: 'Synthesizing', dot: 'bg-kumo-warning' },
  done: { label: 'Done', dot: 'bg-kumo-success' },
  failed: { label: 'Failed', dot: 'bg-kumo-danger' },
}
export const STATUSES: ResearchStatus[] = ['researching', 'synthesizing', 'done', 'failed']

export type ResearchDepth = 'quick' | 'standard' | 'deep'
export const DEPTH_META: Record<ResearchDepth, { label: string; dot: string }> = {
  quick: { label: 'Quick', dot: 'bg-kumo-inactive' },
  standard: { label: 'Standard', dot: 'bg-kumo-brand' },
  deep: { label: 'Deep', dot: 'bg-kumo-success' },
}

/** A single parallel source a run fanned out to, with its fetch status (revealed in the expand-row). */
export type SourceStatus = 'responded' | 'pending' | 'failed'
export const SOURCE_STATUS_META: Record<SourceStatus, { label: string; dot: string }> = {
  // Accent on the DOT (graphical) only; the source name renders in neutral text (AA both themes).
  responded: { label: 'Responded', dot: 'bg-kumo-success' },
  pending: { label: 'Pending', dot: 'bg-kumo-brand' },
  failed: { label: 'No response', dot: 'bg-kumo-danger' },
}
export type ResearchSource = { name: string; status: SourceStatus }

export type ResearchRun = {
  id: string
  question: string // the objective
  status: ResearchStatus
  depth: ResearchDepth // how broadly it fans out
  model: string // which model ran it (DeepSeek-default routing)
  sources: number // parallel sources gathered (kept === sourceList.length)
  findings: number // synthesized findings, 0 until synthesis (kept === findingsList.length)
  durationMin: number
  startedAgo: string
  sourceList: ResearchSource[] // the parallel sources, revealed in the expand-row
  findingsList: string[] // the synthesized findings, revealed in the expand-row
}

const ACTIVE: ResearchStatus[] = ['researching', 'synthesizing']

/** Count runs by status (filter counts + stat strip). Pure. */
export function statusCounts(runs: ResearchRun[]): Record<ResearchStatus, number> {
  const c: Record<ResearchStatus, number> = { researching: 0, synthesizing: 0, done: 0, failed: 0 }
  for (const r of runs) c[r.status]++
  return c
}

/**
 * Filter by status ('all' = no status filter) + a free-text query (case-insensitive over question + model).
 * Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterRuns(runs: ResearchRun[], status: ResearchStatus | 'all', query: string): ResearchRun[] {
  const q = query.trim().toLowerCase()
  return runs.filter((r) => {
    if (status !== 'all' && r.status !== status) return false
    if (!q) return true
    return `${r.question} ${r.model}`.toLowerCase().includes(q)
  })
}

/** Count of in-flight runs (researching + synthesizing) — the stat strip "Active". Pure. */
export function activeCount(runs: ResearchRun[]): number {
  return runs.filter((r) => ACTIVE.includes(r.status)).length
}

/** Total synthesized findings across all runs (stat strip). Pure. */
export function totalFindings(runs: ResearchRun[]): number {
  return runs.reduce((sum, r) => sum + r.findings, 0)
}

/**
 * Tally a run's parallel sources by fetch status — powers the expand-row summary
 * ("4 responded · 1 pending"). Zero-fills every status. Pure.
 */
export function sourceStatusCounts(sources: ResearchSource[]): Record<SourceStatus, number> {
  const c: Record<SourceStatus, number> = { responded: 0, pending: 0, failed: 0 }
  for (const s of sources) c[s.status]++
  return c
}

/** Mean run duration (minutes), rounded (0 for an empty list). Pure. */
export function avgDurationMin(runs: ResearchRun[]): number {
  if (runs.length === 0) return 0
  return Math.round(runs.reduce((sum, r) => sum + r.durationMin, 0) / runs.length)
}

/**
 * Apply a cancel: any ACTIVE run (researching/synthesizing) whose id is in `ids` transitions to 'failed'.
 * Non-active runs are untouched. Pure — the per-run Cancel button runs through this (mirrors /sandboxes Kill).
 */
export function applyCancel(runs: ResearchRun[], ids: string[]): ResearchRun[] {
  const cancel = new Set(ids)
  return runs.map((r) =>
    cancel.has(r.id) && ACTIVE.includes(r.status) ? { ...r, status: 'failed' as ResearchStatus } : r,
  )
}

export const SAMPLE_RUNS: ResearchRun[] = [
  {
    id: 'rr1', question: 'Top 10 competitors for a boutique coffee roaster', status: 'done', depth: 'deep', model: 'Claude',
    sources: 6, findings: 6, durationMin: 8, startedAgo: '2h ago',
    sourceList: [
      { name: 'Yelp — local roasters', status: 'responded' },
      { name: 'Google Maps — "coffee roaster" radius', status: 'responded' },
      { name: 'Instagram — #specialtycoffee', status: 'responded' },
      { name: 'Competitor sites (12 crawled)', status: 'responded' },
      { name: 'Coffee Review ratings', status: 'responded' },
      { name: 'Reddit — r/coffee threads', status: 'responded' },
    ],
    findingsList: [
      'Blue Bottle and Verve lead on brand; both lean wholesale-first.',
      'Four of ten rivals publish origin/traceability pages — a table-stakes trust signal.',
      'Subscription is the dominant DTC model (7 of 10 offer it).',
      'Price band clusters $16–$22 per 12oz; outliers justify $28+ with single-origin lots.',
      'Only two run a loyalty program — a gap worth exploiting.',
      'Most under-invest in "near me" SEO; local pages are thin.',
    ],
  },
  {
    id: 'rr2', question: 'Best-converting email subject lines for SaaS onboarding', status: 'done', depth: 'standard', model: 'DeepSeek',
    sources: 4, findings: 4, durationMin: 3, startedAgo: '5h ago',
    sourceList: [
      { name: 'Really Good Emails — onboarding', status: 'responded' },
      { name: 'Mailchimp benchmark report', status: 'responded' },
      { name: 'GrowthHackers case studies', status: 'responded' },
      { name: 'Our own campaign history (D1)', status: 'responded' },
    ],
    findingsList: [
      'Personalized first-name subjects lift open rate ~14% in the sampled set.',
      'Curiosity-gap lines beat benefit-led lines on day-1 sends.',
      'Emoji in subject is net-neutral for B2B SaaS — skip it.',
      'Shorter wins: 3–5 word subjects outperformed 7+ word ones.',
    ],
  },
  {
    id: 'rr3', question: 'Pricing benchmarks for project-management tools', status: 'researching', depth: 'deep', model: 'Claude',
    sources: 5, findings: 0, durationMin: 2, startedAgo: 'just now',
    sourceList: [
      { name: 'G2 — pricing pages', status: 'responded' },
      { name: 'Capterra — category', status: 'responded' },
      { name: 'Vendor pricing pages (crawling)', status: 'pending' },
      { name: 'Reddit — r/projectmanagement', status: 'pending' },
      { name: 'Analyst reports', status: 'pending' },
    ],
    findingsList: [],
  },
  {
    id: 'rr4', question: 'Keyword gaps vs our top 3 SEO competitors', status: 'synthesizing', depth: 'standard', model: 'DeepSeek',
    sources: 6, findings: 3, durationMin: 4, startedAgo: '1m ago',
    sourceList: [
      { name: 'DataForSEO — ranked keywords', status: 'responded' },
      { name: 'Competitor sitemaps (3)', status: 'responded' },
      { name: 'Search Console export', status: 'responded' },
      { name: 'Ahrefs — backlink gaps', status: 'responded' },
      { name: 'SERP-features scan', status: 'responded' },
      { name: 'Content-depth scorer', status: 'pending' },
    ],
    findingsList: [
      'Competitors rank for 240+ "how-to" keywords we have zero coverage on.',
      'Three high-volume comparison queries ("X vs Y") are wide open.',
      'Our blog out-ranks on brand terms but loses every informational term.',
    ],
  },
  {
    id: 'rr5', question: 'Regulatory requirements for CA mobile food vendors', status: 'done', depth: 'standard', model: 'DeepSeek',
    sources: 5, findings: 5, durationMin: 5, startedAgo: '1d ago',
    sourceList: [
      { name: 'CA Dept of Public Health', status: 'responded' },
      { name: 'County health-permit portals', status: 'responded' },
      { name: 'CA DMV — commercial vehicle', status: 'responded' },
      { name: 'City business-license portals', status: 'responded' },
      { name: 'Legal-aid vendor guides', status: 'responded' },
    ],
    findingsList: [
      'A county health permit + a valid food-handler card are mandatory statewide.',
      'A commissary agreement is required — street prep alone is non-compliant.',
      'Fire-marshal inspection applies once propane is on board.',
      'Permits are county-scoped; crossing county lines needs each county’s permit.',
      'A seller’s permit (CDTFA) is required to collect sales tax.',
    ],
  },
  {
    id: 'rr6', question: 'Which CRM integrates best with our current stack', status: 'failed', depth: 'quick', model: 'DeepSeek',
    sources: 3, findings: 0, durationMin: 1, startedAgo: '6h ago',
    sourceList: [
      { name: 'Vendor API docs', status: 'responded' },
      { name: 'Integration marketplace', status: 'failed' },
      { name: 'Stack-compatibility matrix', status: 'failed' },
    ],
    findingsList: [],
  },
  {
    id: 'rr7', question: 'Social-proof patterns on fintech landing pages', status: 'researching', depth: 'standard', model: 'DeepSeek',
    sources: 4, findings: 0, durationMin: 1, startedAgo: 'just now',
    sourceList: [
      { name: 'Top-50 fintech landing pages', status: 'pending' },
      { name: 'Trust-badge taxonomy', status: 'pending' },
      { name: 'Teardown archives', status: 'responded' },
      { name: 'App-store review mining', status: 'pending' },
    ],
    findingsList: [],
  },
]
