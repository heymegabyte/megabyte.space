/**
 * Tasks data model + pure helpers — the unified WORK/JOB tracker (a NEW Resources panel). "Tasks" is a
 * named North-Star PRIMITIVE (Goals / Opportunities / Agents / Tasks / Loops / Knowledge / …): every unit
 * of async work the OS runs — an agent run, a workflow, a scheduled job, a browser run, a deploy — rolled
 * up with status + duration + cost (the §45 observability pattern "43 tasks · 37 succeeded · 2 failed ·
 * $3.71"). DISTINCT from /activity (the chronological ACTION log), /workflows (durable step PIPELINES) and
 * /automations (schedules/triggers): this is the aggregated "what work is in flight / what failed" queue.
 * The route is a thin view; the derived logic (counts, filtering, success rate, retry) is pure + unit-proven.
 *
 * DEMO-LEVEL + HONEST: SAMPLE tasks (clearly labeled "Preview · sample data"); the live bridge (a durable
 * task store the agents/workflows write into) is a later slice.
 */

export type TaskStatus = 'running' | 'queued' | 'succeeded' | 'failed' | 'blocked'
// Accent on the DOT (graphical); labels render in neutral text (AA both themes).
export const STATUS_META: Record<TaskStatus, { label: string; dot: string }> = {
  running: { label: 'Running', dot: 'bg-kumo-brand' },
  queued: { label: 'Queued', dot: 'bg-kumo-inactive' },
  succeeded: { label: 'Succeeded', dot: 'bg-kumo-success' },
  failed: { label: 'Failed', dot: 'bg-kumo-danger' },
  blocked: { label: 'Blocked', dot: 'bg-kumo-warning' },
}
export const STATUSES: TaskStatus[] = ['running', 'queued', 'succeeded', 'failed', 'blocked']

// Where the task came from — interconnects with the other surfaces.
export type TaskType = 'agent' | 'workflow' | 'automation' | 'browser' | 'deploy'
export const TYPE_LABEL: Record<TaskType, string> = {
  agent: 'Agent',
  workflow: 'Workflow',
  automation: 'Automation',
  browser: 'Browser',
  deploy: 'Deploy',
}

export type TaskItem = {
  id: string
  title: string
  type: TaskType
  status: TaskStatus
  owner: string // the agent / automation that ran it
  durationMs: number | null // null = not started / no duration
  cost: number // USD
  steps?: string // e.g. "3/5" for in-flight multi-step work
  note?: string // failure reason or blocked-on context
}

/** Count tasks by status (stat strip + per-status filter counts). Pure. */
export function statusCounts(items: TaskItem[]): Record<TaskStatus, number> {
  const c: Record<TaskStatus, number> = { running: 0, queued: 0, succeeded: 0, failed: 0, blocked: 0 }
  for (const i of items) c[i.status]++
  return c
}

/**
 * Filter by status ('all' = no status filter) + a free-text query (case-insensitive over title + owner +
 * type). Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterTasks(items: TaskItem[], status: TaskStatus | 'all', query: string): TaskItem[] {
  const q = query.trim().toLowerCase()
  return items.filter((i) => {
    if (status !== 'all' && i.status !== status) return false
    if (!q) return true
    return `${i.title} ${i.owner} ${TYPE_LABEL[i.type]}`.toLowerCase().includes(q)
  })
}

/** Total spend across all tasks (USD), rounded to cents. Pure. */
export function totalCost(items: TaskItem[]): number {
  return Math.round(items.reduce((sum, i) => sum + i.cost, 0) * 100) / 100
}

/** The ids of FAILED tasks — the ones a retry can re-queue (stat + the bulk "Retry failed" action). Pure. */
export function failedIds(items: TaskItem[]): string[] {
  return items.filter((i) => i.status === 'failed').map((i) => i.id)
}

/**
 * Success rate = succeeded / (succeeded + failed), as a rounded %. Only RESOLVED tasks count (running /
 * queued / blocked are excluded). Div-0-safe (no resolved tasks → 0). Pure.
 */
export function successRate(items: TaskItem[]): number {
  const s = items.filter((i) => i.status === 'succeeded').length
  const f = items.filter((i) => i.status === 'failed').length
  if (s + f === 0) return 0
  return Math.round((s / (s + f)) * 100)
}

/**
 * Apply a retry: any FAILED task whose id is in `ids` is re-queued (status → 'queued', its failure note
 * cleared). Non-failed tasks are untouched. Pure — the per-row Retry + the bulk "Retry failed" run through this.
 */
export function applyRetry(items: TaskItem[], ids: string[]): TaskItem[] {
  const retry = new Set(ids)
  return items.map((i) =>
    retry.has(i.id) && i.status === 'failed' ? { ...i, status: 'queued' as TaskStatus, note: undefined } : i,
  )
}

/** Format a duration (ms) as "1m 20s" / "45s" / "—" for null. Pure. */
export function fmtDuration(ms: number | null): string {
  if (ms === null || ms < 0) return '—'
  const totalSec = Math.round(ms / 1000)
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

/** Format a USD amount for display ($1,234.50). Pure. */
export function fmtUsd(n: number): string {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

// DEPTH: the live "results" band. A task's whole point is to PRODUCE something, and the user's real
// outputs (AuthenticatedApi.listOutputs) are exactly those produced results — so surfacing them above
// the sample run-history deepens the "Succeeded" count with real data (augment-not-replace). Distinct
// from /outputs (the full output BROWSER): here it's a proof-of-work band on the job tracker. Minimal
// shape mirrors compute.ts GadgetLike so the route maps the RPC result to it.
export type OutputLike = { title: string; workspaceTitle: string }
export type TaskResultsSummary = {
  headline: string
  sub: string
  state: 'loading' | 'unavailable' | 'empty' | 'active'
}

/**
 * Summarize the user's real outputs into the live "results" band. Mirrors compute.ts
 * summarizeComputeWorkers / permissions.ts summarizeAccess. Fail-soft: loading while the fetch is in
 * flight, unavailable if it failed (outputs === null), empty if the index has nothing yet, else the
 * count + up-to-4 titles. Honest for every account — a fresh workspace simply reads "empty". Pure.
 */
export function summarizeTaskResults(outputs: OutputLike[] | null, loaded: boolean): TaskResultsSummary {
  if (!loaded) return { headline: 'Checking your results…', sub: 'Reading the outputs your work has produced', state: 'loading' }
  if (!outputs) return { headline: 'Results unavailable', sub: 'Could not read your outputs right now', state: 'unavailable' }
  if (outputs.length === 0) return { headline: 'No results produced yet', sub: 'Finished work shows up here as outputs you can open', state: 'empty' }
  const titles = outputs.map((o) => o.title || o.workspaceTitle).filter(Boolean)
  const shown = titles.slice(0, 4).join(' · ')
  const extra = titles.length > 4 ? ` +${titles.length - 4} more` : ''
  const noun = outputs.length === 1 ? 'result' : 'results'
  return { headline: `${outputs.length} ${noun} produced`, sub: `${shown}${extra}` || 'Outputs your work has produced', state: 'active' }
}

export const SAMPLE_TASKS: TaskItem[] = [
  { id: 't1', title: 'Score 1,240 inbound leads', type: 'agent', status: 'running', owner: 'Lead Agent', durationMs: 132000, cost: 0.42, steps: '3/5' },
  { id: 't2', title: 'Churn-winback sequence', type: 'workflow', status: 'running', owner: 'Retention Automation', durationMs: 840000, cost: 1.1, steps: '2/4' },
  { id: 't3', title: 'Generate the Q3 board summary', type: 'agent', status: 'succeeded', owner: 'Research Agent', durationMs: 80000, cost: 0.88 },
  { id: 't4', title: 'Deploy lead-scorer v24', type: 'deploy', status: 'succeeded', owner: 'Deploy Agent', durationMs: 45000, cost: 0 },
  { id: 't5', title: 'Scrape competitor pricing', type: 'browser', status: 'failed', owner: 'Browser Agent', durationMs: 30000, cost: 0.05, note: 'Target site returned 403 — needs a proxy or Turnstile bypass.' },
  { id: 't6', title: 'Enrich 50 CRM contacts', type: 'agent', status: 'failed', owner: 'Data Agent', durationMs: 61000, cost: 0.21, note: 'Rate limit on the enrichment provider (Clearbit).' },
  { id: 't7', title: 'Monthly invoice run', type: 'automation', status: 'queued', owner: 'Billing Automation', durationMs: null, cost: 0 },
  { id: 't8', title: 'Summarize 12 support tickets', type: 'agent', status: 'succeeded', owner: 'Support Agent', durationMs: 50000, cost: 0.31 },
  { id: 't9', title: 'Publish the updated pricing page', type: 'agent', status: 'blocked', owner: 'Content Agent', durationMs: null, cost: 0, note: 'Awaiting human approval (see Approvals).' },
]
