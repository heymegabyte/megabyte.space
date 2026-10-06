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

export type ResearchRun = {
  id: string
  question: string // the objective
  status: ResearchStatus
  depth: ResearchDepth // how broadly it fans out
  model: string // which model ran it (DeepSeek-default routing)
  sources: number // parallel sources gathered
  findings: number // synthesized findings (0 until synthesis)
  durationMin: number
  startedAgo: string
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
  { id: 'rr1', question: 'Top 10 competitors for a boutique coffee roaster', status: 'done', depth: 'deep', model: 'Claude', sources: 24, findings: 11, durationMin: 8, startedAgo: '2h ago' },
  { id: 'rr2', question: 'Best-converting email subject lines for SaaS onboarding', status: 'done', depth: 'standard', model: 'DeepSeek', sources: 12, findings: 6, durationMin: 3, startedAgo: '5h ago' },
  { id: 'rr3', question: 'Pricing benchmarks for project-management tools', status: 'researching', depth: 'deep', model: 'Claude', sources: 9, findings: 0, durationMin: 2, startedAgo: 'just now' },
  { id: 'rr4', question: 'Keyword gaps vs our top 3 SEO competitors', status: 'synthesizing', depth: 'standard', model: 'DeepSeek', sources: 18, findings: 4, durationMin: 4, startedAgo: '1m ago' },
  { id: 'rr5', question: 'Regulatory requirements for CA mobile food vendors', status: 'done', depth: 'standard', model: 'DeepSeek', sources: 15, findings: 8, durationMin: 5, startedAgo: '1d ago' },
  { id: 'rr6', question: 'Which CRM integrates best with our current stack', status: 'failed', depth: 'quick', model: 'DeepSeek', sources: 3, findings: 0, durationMin: 1, startedAgo: '6h ago' },
  { id: 'rr7', question: 'Social-proof patterns on fintech landing pages', status: 'researching', depth: 'standard', model: 'DeepSeek', sources: 7, findings: 0, durationMin: 1, startedAgo: 'just now' },
]
