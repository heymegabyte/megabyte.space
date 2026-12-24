/**
 * Workflows data model + pure helpers (durable multi-step automation — Cloudflare Workflows; a NEW
 * Resources panel + route, ULTIMATE-REQUIREMENTS §8 + §44 "Resource Center"). Distinct from
 * /automations (Cron/event triggers) and /queues (async messages): a Workflow is a DURABLE, resumable
 * multi-step orchestration with per-step retries + approval gates. The route is a thin view; the
 * derived logic (status counts, totals, step progress, filtering) is pure + unit-proven in
 * workflows.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE workflows (clearly labeled "Preview · sample data"); the live bridge
 * (the Workflows API — instances, step state, retries) is a later slice.
 */

export type WorkflowStatus = 'active' | 'paused' | 'failed'

// Accent on the DOT (graphical); labels render in neutral text (AA both themes — small colored text
// fails light-mode contrast, see memory kumo-accent-text-not-aa-in-light).
export const STATUS_META: Record<WorkflowStatus, { label: string; dot: string; rank: number }> = {
  active: { label: 'Active', dot: 'bg-kumo-success', rank: 0 },
  paused: { label: 'Paused', dot: 'bg-kumo-inactive', rank: 1 },
  failed: { label: 'Failed', dot: 'bg-kumo-danger', rank: 2 },
}

export const STATUSES: WorkflowStatus[] = ['active', 'paused', 'failed']

export type StepStatus = 'done' | 'running' | 'waiting' | 'failed' | 'pending'

export const STEP_META: Record<StepStatus, { label: string; dot: string }> = {
  done: { label: 'Done', dot: 'bg-kumo-success' },
  running: { label: 'Running', dot: 'bg-kumo-brand' },
  waiting: { label: 'Waiting', dot: 'bg-kumo-warning' },
  failed: { label: 'Failed', dot: 'bg-kumo-danger' },
  pending: { label: 'Pending', dot: 'bg-kumo-inactive' },
}

export type WorkflowStep = {
  name: string
  status: StepStatus
  duration?: string
  retries?: number
}

export type Workflow = {
  id: string
  name: string
  trigger: string // what starts it
  status: WorkflowStatus
  instances24h: number
  successRate: number // percent
  lastRun: string
  steps: WorkflowStep[]
}

/** Count workflows by status (for the stat strip + per-status filter counts). Pure. */
export function statusCounts(workflows: Workflow[]): Record<WorkflowStatus, number> {
  const counts: Record<WorkflowStatus, number> = { active: 0, paused: 0, failed: 0 }
  for (const w of workflows) counts[w.status]++
  return counts
}

/** Total instances (runs) across all workflows in 24h. Pure. */
export function totalInstances(workflows: Workflow[]): number {
  return workflows.reduce((n, w) => n + w.instances24h, 0)
}

/** Mean success rate across workflows, 1 decimal (0 for an empty list). Pure. */
export function avgSuccessRate(workflows: Workflow[]): number {
  if (workflows.length === 0) return 0
  return Math.round((workflows.reduce((n, w) => n + w.successRate, 0) / workflows.length) * 10) / 10
}

/** Step progress for a workflow: completed steps out of total. Pure. */
export function stepProgress(w: Workflow): { done: number; total: number } {
  return { done: w.steps.filter((s) => s.status === 'done').length, total: w.steps.length }
}

/**
 * Filter by status ('all' = no status filter) + a free-text query (case-insensitive substring over
 * name + trigger). Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterWorkflows(workflows: Workflow[], status: WorkflowStatus | 'all', query: string): Workflow[] {
  const q = query.trim().toLowerCase()
  return workflows.filter((w) => {
    if (status !== 'all' && w.status !== status) return false
    if (!q) return true
    return `${w.name} ${w.trigger}`.toLowerCase().includes(q)
  })
}

export const SAMPLE_WORKFLOWS: Workflow[] = [
  {
    id: 'wf1', name: 'lead-onboarding', trigger: 'on form submit', status: 'active', instances24h: 1_280, successRate: 99.2, lastRun: '2m ago',
    steps: [
      { name: 'Validate submission', status: 'done', duration: '40ms' },
      { name: 'Enrich (Clearbit)', status: 'done', duration: '820ms', retries: 1 },
      { name: 'Score lead', status: 'done', duration: '1.1s' },
      { name: 'Create CRM record', status: 'running', duration: '—' },
      { name: 'Send welcome email', status: 'pending' },
    ],
  },
  {
    id: 'wf2', name: 'invoice-dunning', trigger: 'on schedule · daily 09:00', status: 'active', instances24h: 1, successRate: 100, lastRun: '6h ago',
    steps: [
      { name: 'Find overdue invoices', status: 'done', duration: '210ms' },
      { name: 'Send reminder (SES)', status: 'done', duration: '3.4s' },
      { name: 'Wait 3 days', status: 'waiting' },
      { name: 'Escalate to human', status: 'pending' },
    ],
  },
  {
    id: 'wf3', name: 'media-pipeline', trigger: 'on R2 upload', status: 'active', instances24h: 412, successRate: 97.8, lastRun: '30s ago',
    steps: [
      { name: 'Transcode (ffmpeg)', status: 'done', duration: '8.2s' },
      { name: 'Generate thumbnails', status: 'done', duration: '1.9s' },
      { name: 'Write to R2', status: 'done', duration: '420ms' },
      { name: 'Notify gadget', status: 'done', duration: '55ms' },
    ],
  },
  {
    id: 'wf4', name: 'nightly-export', trigger: 'on schedule · daily 02:00', status: 'failed', instances24h: 1, successRate: 62, lastRun: '1h ago',
    steps: [
      { name: 'Query D1', status: 'done', duration: '1.3s' },
      { name: 'Build CSV', status: 'done', duration: '2.1s' },
      { name: 'Upload to S3', status: 'failed', duration: '—', retries: 3 },
      { name: 'Notify owner', status: 'pending' },
    ],
  },
  {
    id: 'wf5', name: 'churn-winback', trigger: 'on event · subscription.canceled', status: 'paused', instances24h: 0, successRate: 94, lastRun: '2d ago',
    steps: [
      { name: 'Segment user', status: 'pending' },
      { name: 'Draft offer (AI)', status: 'pending' },
      { name: 'Require approval', status: 'pending' },
      { name: 'Send offer', status: 'pending' },
    ],
  },
]
