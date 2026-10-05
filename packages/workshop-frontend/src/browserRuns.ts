/**
 * Browser Runs data model + pure helpers (the browser-agentic surface, ULTIMATE-REQUIREMENTS §35).
 * Agents drive real browser sessions (Cloudflare Browser Rendering / Playwright) to do work on sites
 * that have no API — with a human-in-the-loop pause for MFA / CAPTCHA, a step-by-step trace, and a
 * recording. The route (routes/browser-runs.tsx) is a thin view over this; the derived logic (stats,
 * progress, formatting) is pure + unit-proven in browserRuns.test.ts.
 *
 * DEMO-LEVEL: SAMPLE sessions; the live bridge (real Browser Rendering sessions + live-view + resume)
 * is a later, prod-mutating slice.
 */

export type RunStatus = 'running' | 'completed' | 'needs-input' | 'failed'

export const STATUS_META: Record<RunStatus, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  running: { label: 'Running', dot: 'bg-kumo-brand' },
  completed: { label: 'Completed', dot: 'bg-kumo-success' },
  'needs-input': { label: 'Needs input', dot: 'bg-kumo-warning' },
  failed: { label: 'Failed', dot: 'bg-kumo-danger' },
}

export type StepKind = 'navigate' | 'click' | 'fill' | 'extract' | 'wait' | 'verify'
export type StepStatus = 'done' | 'active' | 'pending'

export type Step = {
  kind: StepKind
  label: string
  status: StepStatus
}

export type BrowserRun = {
  id: string
  task: string
  site: string
  status: RunStatus
  agent: string
  time: string
  durationSec: number | null
  steps: Step[]
  /** Present only when status is 'needs-input' — what the human must supply. */
  hitlPrompt?: string
}

export function runStats(runs: BrowserRun[]): {
  total: number
  running: number
  completed: number
  needsInput: number
} {
  let running = 0
  let completed = 0
  let needsInput = 0
  for (const r of runs) {
    if (r.status === 'running') running++
    else if (r.status === 'completed') completed++
    else if (r.status === 'needs-input') needsInput++
  }
  return { total: runs.length, running, completed, needsInput }
}

/** Fraction of steps done (0–1). A completed run is always 1; an empty step list is 0. */
export function runProgress(run: BrowserRun): number {
  if (run.status === 'completed') return 1
  if (run.steps.length === 0) return 0
  const done = run.steps.filter((s) => s.status === 'done').length
  return done / run.steps.length
}

export const SAMPLE_RUNS: BrowserRun[] = [
  {
    id: 'br1', task: 'Download last month’s invoices', site: 'portal.vendor.com', status: 'needs-input',
    agent: 'Ops Agent', time: '1m ago', durationSec: null,
    hitlPrompt: 'The vendor portal is asking for a 2FA code sent to your phone.',
    steps: [
      { kind: 'navigate', label: 'Open portal.vendor.com/login', status: 'done' },
      { kind: 'fill', label: 'Enter the saved credentials', status: 'done' },
      { kind: 'click', label: 'Submit the login form', status: 'done' },
      { kind: 'wait', label: 'Waiting on 2FA — needs your code', status: 'active' },
      { kind: 'navigate', label: 'Go to Billing → Invoices', status: 'pending' },
      { kind: 'extract', label: 'Download each invoice PDF', status: 'pending' },
    ],
  },
  {
    id: 'br2', task: 'Check competitor pricing', site: 'competitor.example', status: 'running',
    agent: 'Research Assistant', time: '3m ago', durationSec: null,
    steps: [
      { kind: 'navigate', label: 'Open competitor.example/pricing', status: 'done' },
      { kind: 'wait', label: 'Dismiss the cookie banner', status: 'done' },
      { kind: 'extract', label: 'Read the three plan tiers + prices', status: 'active' },
      { kind: 'verify', label: 'Cross-check against last week’s snapshot', status: 'pending' },
    ],
  },
  {
    id: 'br3', task: 'Submit the directory listing', site: 'listings.localgov.us', status: 'completed',
    agent: 'Growth Operator', time: '2h ago', durationSec: 184,
    steps: [
      { kind: 'navigate', label: 'Open the business-listing form', status: 'done' },
      { kind: 'fill', label: 'Fill name, address, hours, category', status: 'done' },
      { kind: 'click', label: 'Upload the logo', status: 'done' },
      { kind: 'click', label: 'Submit', status: 'done' },
      { kind: 'verify', label: 'Confirm the success page', status: 'done' },
    ],
  },
  {
    id: 'br4', task: 'Reconcile the shipping tracker', site: 'track.carrier.com', status: 'failed',
    agent: 'Ops Agent', time: '5h ago', durationSec: 61,
    steps: [
      { kind: 'navigate', label: 'Open track.carrier.com', status: 'done' },
      { kind: 'fill', label: 'Enter the tracking numbers', status: 'done' },
      { kind: 'wait', label: 'Site returned a 503 — retried 3×, gave up', status: 'done' },
    ],
  },
]
