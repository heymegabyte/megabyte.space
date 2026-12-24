/**
 * Browser Runs data model + pure helpers (the browser-agentic surface, ULTIMATE-REQUIREMENTS §35).
 * Agents drive real browser sessions (Cloudflare Browser Rendering / Playwright) to do work on sites
 * that have no API — with a human-in-the-loop pause for MFA / CAPTCHA, a step-by-step trace, and a
 * recording. The route (routes/browser-runs.tsx) renders a "browser-use-grade" inline animated browser
 * over this data: each step carries a FRAME SCENE (what the agent's browser showed) so the detail pane
 * can replay the run action-by-action with a highlighted target + a synchronized scrubber. The derived
 * logic (stats, progress, scrub positioning, HITL detection) is pure + unit-proven in browserRuns.test.ts.
 *
 * DEMO-LEVEL: SAMPLE sessions + reconstructed scenes; the live bridge (real Browser Rendering sessions +
 * a CDP live-view + resume) is a later, prod-mutating slice. Inspiration: github.com/browser-use/browser-use
 * (memory browser-use-inline-browser-inspiration) — show the agent driving a browser watchably + inline.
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

/** The human verb shown on the inline action-annotation chip for each step kind. */
export const STEP_VERB: Record<StepKind, string> = {
  navigate: 'Navigating',
  click: 'Clicking',
  fill: 'Typing',
  extract: 'Reading',
  wait: 'Waiting',
  verify: 'Verifying',
}

/** A wireframe element the agent's browser showed at a step — the inline frame renders these as a page. */
export type FrameElementKind = 'heading' | 'text' | 'input' | 'button' | 'row' | 'banner' | 'image' | 'badge'
export type FrameElement = {
  kind: FrameElementKind
  label?: string
  /** The element the current step's action is operating on — highlighted + cursored in the frame. */
  target?: boolean
  /** For an input the agent has typed into: the (masked where sensitive) value to show. */
  value?: string
  /** Tints a badge/banner as an error state (e.g. a 503). */
  error?: boolean
}
/** What the agent's browser displayed at one step — a reconstructed scene the frame replays. */
export type FrameScene = {
  url: string
  title: string
  elements: FrameElement[]
}

export type Step = {
  kind: StepKind
  label: string
  status: StepStatus
  /** The reconstructed browser scene at this step — drives the inline animated frame. */
  scene: FrameScene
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

/**
 * The default scrub position when a run opens: the step the agent is on NOW (the `active` step), else
 * the last completed step, else the first. So a running/needs-input run opens on the live action and a
 * finished run opens on its last frame — then the human can scrub back/forward to replay it.
 */
export function activeStepIndex(run: BrowserRun): number {
  const active = run.steps.findIndex((s) => s.status === 'active')
  if (active >= 0) return active
  let lastDone = -1
  run.steps.forEach((s, i) => {
    if (s.status === 'done') lastDone = i
  })
  return lastDone >= 0 ? lastDone : 0
}

/** Clamp a scrub index into the valid range for a step list of length `len`. */
export function clampStep(i: number, len: number): number {
  if (len <= 0) return 0
  if (i < 0) return 0
  if (i > len - 1) return len - 1
  return i
}

/** Index of the element the current action highlights in a scene, or -1 when the action targets no element. */
export function targetElementIndex(scene: FrameScene): number {
  return scene.elements.findIndex((e) => e.target)
}

/**
 * Whether the scrubbed step is the human-in-the-loop pause — a needs-input run sitting on its active
 * `wait` step with a prompt. The inline frame overlays the 2FA/CAPTCHA resolver here, so the human
 * clears it WITHOUT leaving the row and then scrubs forward to watch the run continue.
 */
export function isHitlStep(run: BrowserRun, i: number): boolean {
  if (run.status !== 'needs-input' || !run.hitlPrompt) return false
  const step = run.steps[i]
  return !!step && step.status === 'active' && step.kind === 'wait'
}

export const SAMPLE_RUNS: BrowserRun[] = [
  {
    id: 'br1', task: 'Download last month’s invoices', site: 'portal.vendor.com', status: 'needs-input',
    agent: 'Ops Agent', time: '1m ago', durationSec: null,
    hitlPrompt: 'The vendor portal is asking for a 2FA code sent to your phone.',
    steps: [
      {
        kind: 'navigate', label: 'Open portal.vendor.com/login', status: 'done',
        scene: {
          url: 'portal.vendor.com/login', title: 'Vendor Portal — Sign in',
          elements: [
            { kind: 'heading', label: 'Sign in to Vendor Portal' },
            { kind: 'input', label: 'Email address' },
            { kind: 'input', label: 'Password' },
            { kind: 'button', label: 'Sign in' },
          ],
        },
      },
      {
        kind: 'fill', label: 'Enter the saved credentials', status: 'done',
        scene: {
          url: 'portal.vendor.com/login', title: 'Vendor Portal — Sign in',
          elements: [
            { kind: 'heading', label: 'Sign in to Vendor Portal' },
            { kind: 'input', label: 'Email address', value: 'ops@acme.co', target: true },
            { kind: 'input', label: 'Password', value: '••••••••••' },
            { kind: 'button', label: 'Sign in' },
          ],
        },
      },
      {
        kind: 'click', label: 'Submit the login form', status: 'done',
        scene: {
          url: 'portal.vendor.com/login', title: 'Vendor Portal — Sign in',
          elements: [
            { kind: 'heading', label: 'Sign in to Vendor Portal' },
            { kind: 'input', label: 'Email address', value: 'ops@acme.co' },
            { kind: 'input', label: 'Password', value: '••••••••••' },
            { kind: 'button', label: 'Sign in', target: true },
          ],
        },
      },
      {
        kind: 'wait', label: 'Waiting on 2FA — needs your code', status: 'active',
        scene: {
          url: 'portal.vendor.com/mfa', title: 'Two-factor verification',
          elements: [
            { kind: 'heading', label: 'Verify it’s you' },
            { kind: 'text', label: 'We sent a 6-digit code to •••-•••-4821.' },
            { kind: 'input', label: 'Verification code' },
            { kind: 'button', label: 'Verify' },
          ],
        },
      },
      {
        kind: 'navigate', label: 'Go to Billing → Invoices', status: 'pending',
        scene: {
          url: 'portal.vendor.com/billing/invoices', title: 'Billing · Invoices',
          elements: [
            { kind: 'heading', label: 'Invoices' },
            { kind: 'row', label: 'March 2026 — $1,204.00' },
            { kind: 'row', label: 'February 2026 — $980.50' },
            { kind: 'row', label: 'January 2026 — $1,330.75' },
          ],
        },
      },
      {
        kind: 'extract', label: 'Download each invoice PDF', status: 'pending',
        scene: {
          url: 'portal.vendor.com/billing/invoices', title: 'Billing · Invoices',
          elements: [
            { kind: 'heading', label: 'Invoices' },
            { kind: 'row', label: 'March 2026 — $1,204.00', target: true },
            { kind: 'row', label: 'February 2026 — $980.50' },
            { kind: 'row', label: 'January 2026 — $1,330.75' },
            { kind: 'badge', label: '3 PDFs ready' },
          ],
        },
      },
    ],
  },
  {
    id: 'br2', task: 'Check competitor pricing', site: 'competitor.example', status: 'running',
    agent: 'Research Assistant', time: '3m ago', durationSec: null,
    steps: [
      {
        kind: 'navigate', label: 'Open competitor.example/pricing', status: 'done',
        scene: {
          url: 'competitor.example/pricing', title: 'Pricing — Competitor',
          elements: [
            { kind: 'banner', label: 'We use cookies 🍪  ·  Accept all' },
            { kind: 'heading', label: 'Simple, transparent pricing' },
            { kind: 'row', label: 'Starter — $19/mo' },
            { kind: 'row', label: 'Growth — $49/mo' },
            { kind: 'row', label: 'Scale — $99/mo' },
          ],
        },
      },
      {
        kind: 'wait', label: 'Dismiss the cookie banner', status: 'done',
        scene: {
          url: 'competitor.example/pricing', title: 'Pricing — Competitor',
          elements: [
            { kind: 'banner', label: 'We use cookies 🍪  ·  Accept all', target: true },
            { kind: 'heading', label: 'Simple, transparent pricing' },
            { kind: 'row', label: 'Starter — $19/mo' },
            { kind: 'row', label: 'Growth — $49/mo' },
            { kind: 'row', label: 'Scale — $99/mo' },
          ],
        },
      },
      {
        kind: 'extract', label: 'Read the three plan tiers + prices', status: 'active',
        scene: {
          url: 'competitor.example/pricing', title: 'Pricing — Competitor',
          elements: [
            { kind: 'heading', label: 'Simple, transparent pricing' },
            { kind: 'row', label: 'Starter — $19/mo', target: true },
            { kind: 'row', label: 'Growth — $49/mo' },
            { kind: 'row', label: 'Scale — $99/mo' },
          ],
        },
      },
      {
        kind: 'verify', label: 'Cross-check against last week’s snapshot', status: 'pending',
        scene: {
          url: 'competitor.example/pricing', title: 'Price check',
          elements: [
            { kind: 'heading', label: 'Compared to last snapshot' },
            { kind: 'row', label: 'Growth $49 → $49 · unchanged', target: true },
            { kind: 'text', label: 'Starter +$0 · Scale +$0 · last seen 7d ago' },
          ],
        },
      },
    ],
  },
  {
    id: 'br3', task: 'Submit the directory listing', site: 'listings.localgov.us', status: 'completed',
    agent: 'Growth Operator', time: '2h ago', durationSec: 184,
    steps: [
      {
        kind: 'navigate', label: 'Open the business-listing form', status: 'done',
        scene: {
          url: 'listings.localgov.us/new', title: 'New business listing',
          elements: [
            { kind: 'heading', label: 'Add your business' },
            { kind: 'input', label: 'Business name' },
            { kind: 'input', label: 'Address' },
            { kind: 'input', label: 'Hours' },
            { kind: 'button', label: 'Submit listing' },
          ],
        },
      },
      {
        kind: 'fill', label: 'Fill name, address, hours, category', status: 'done',
        scene: {
          url: 'listings.localgov.us/new', title: 'New business listing',
          elements: [
            { kind: 'heading', label: 'Add your business' },
            { kind: 'input', label: 'Business name', value: 'Acme Coffee Co.', target: true },
            { kind: 'input', label: 'Address', value: '12 Main St, Springfield' },
            { kind: 'input', label: 'Hours', value: 'Mon–Sat · 7am–6pm' },
            { kind: 'button', label: 'Submit listing' },
          ],
        },
      },
      {
        kind: 'click', label: 'Upload the logo', status: 'done',
        scene: {
          url: 'listings.localgov.us/new', title: 'New business listing',
          elements: [
            { kind: 'heading', label: 'Add your business' },
            { kind: 'button', label: 'Upload logo', target: true },
            { kind: 'image', label: 'acme-logo.png' },
            { kind: 'button', label: 'Submit listing' },
          ],
        },
      },
      {
        kind: 'click', label: 'Submit', status: 'done',
        scene: {
          url: 'listings.localgov.us/new', title: 'New business listing',
          elements: [
            { kind: 'heading', label: 'Add your business' },
            { kind: 'text', label: 'All required fields complete.' },
            { kind: 'button', label: 'Submit listing', target: true },
          ],
        },
      },
      {
        kind: 'verify', label: 'Confirm the success page', status: 'done',
        scene: {
          url: 'listings.localgov.us/success', title: 'Listing submitted',
          elements: [
            { kind: 'badge', label: 'Success' },
            { kind: 'heading', label: 'Your listing is live 🎉', target: true },
            { kind: 'text', label: 'Reference #LG-20394 · indexed within 24h' },
          ],
        },
      },
    ],
  },
  {
    id: 'br4', task: 'Reconcile the shipping tracker', site: 'track.carrier.com', status: 'failed',
    agent: 'Ops Agent', time: '5h ago', durationSec: 61,
    steps: [
      {
        kind: 'navigate', label: 'Open track.carrier.com', status: 'done',
        scene: {
          url: 'track.carrier.com', title: 'Track a shipment',
          elements: [
            { kind: 'heading', label: 'Track your shipment' },
            { kind: 'input', label: 'Tracking numbers' },
            { kind: 'button', label: 'Track' },
          ],
        },
      },
      {
        kind: 'fill', label: 'Enter the tracking numbers', status: 'done',
        scene: {
          url: 'track.carrier.com', title: 'Track a shipment',
          elements: [
            { kind: 'heading', label: 'Track your shipment' },
            { kind: 'input', label: 'Tracking numbers', value: '1Z99A… , 1Z99B… , 1Z99C…', target: true },
            { kind: 'button', label: 'Track' },
          ],
        },
      },
      {
        kind: 'wait', label: 'Site returned a 503 — retried 3×, gave up', status: 'done',
        scene: {
          url: 'track.carrier.com/track', title: 'Service unavailable',
          elements: [
            { kind: 'badge', label: 'HTTP 503', error: true },
            { kind: 'heading', label: 'Service temporarily unavailable', target: true },
            { kind: 'text', label: 'The server is busy. The agent retried 3× and stopped.' },
          ],
        },
      },
    ],
  },
]
