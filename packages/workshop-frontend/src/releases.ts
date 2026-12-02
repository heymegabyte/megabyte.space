/**
 * Releases data model + pure helpers (the deploy/rollback surface, ULTIMATE-REQUIREMENTS §41). Every
 * gadget publish is an immutable, versioned release; the OS can promote a staged build or instantly
 * roll back to any prior one (Sentry-style self-heal). The route (routes/releases.tsx) is a thin view
 * over this; the derived logic (stats, current-live, formatting) is pure + unit-proven in
 * releases.test.ts.
 *
 * DEMO-LEVEL: SAMPLE releases shaped like real Workers deploys; the live bridge (real deploy events +
 * wrangler rollback) is a later, prod-mutating slice.
 */

export type ReleaseStatus = 'live' | 'superseded' | 'rolled-back' | 'building' | 'failed'

export const STATUS_META: Record<ReleaseStatus, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  live: { label: 'Live', dot: 'bg-kumo-success' },
  superseded: { label: 'Superseded', dot: 'bg-kumo-inactive' },
  'rolled-back': { label: 'Rolled back', dot: 'bg-kumo-inactive' },
  building: { label: 'Building', dot: 'bg-kumo-brand' },
  failed: { label: 'Failed', dot: 'bg-kumo-danger' },
}

export type Release = {
  id: string
  version: string
  gadget: string
  status: ReleaseStatus
  env: 'production' | 'preview'
  author: string
  time: string
  summary: string
  /** Deploy wall-clock in seconds; null while building/failed before timing. */
  durationSec: number | null
  changes: string[]
}

/** The single live production release, if any. Pure. */
export function currentLive(releases: Release[]): Release | undefined {
  return releases.find((r) => r.status === 'live' && r.env === 'production')
}

export function releaseStats(releases: Release[]): {
  total: number
  live: number
  failed: number
  /** % of releases that reached a good terminal state (live or superseded) of those that finished. */
  successRate: number
} {
  let live = 0
  let failed = 0
  let finished = 0
  let good = 0
  for (const r of releases) {
    if (r.status === 'live') live++
    if (r.status === 'failed') failed++
    if (r.status !== 'building') {
      finished++
      if (r.status === 'live' || r.status === 'superseded' || r.status === 'rolled-back') good++
    }
  }
  const successRate = finished === 0 ? 0 : Math.round((good / finished) * 100)
  return { total: releases.length, live, failed, successRate }
}

/** A superseded production release can be rolled back to; a preview build can be promoted. */
export function canRollback(r: Release): boolean {
  return r.env === 'production' && (r.status === 'superseded' || r.status === 'rolled-back')
}
export function canPromote(r: Release): boolean {
  return r.env === 'preview' && r.status !== 'building' && r.status !== 'failed'
}

/** A minimal gadget shape — only what the live DEPTH band reads (from AuthenticatedApi.listWorkspaces). */
export type GadgetLike = { title: string }

export type ReleaseGadgetsSummary = {
  headline: string
  sub: string
  state: 'loading' | 'unavailable' | 'empty' | 'deployed'
}

/**
 * Summarize the user's REAL deployed gadgets (listWorkspaces) into the live DEPTH band that LEADS the
 * sample release history. Every gadget is a published Worker — the literal subject of this surface —
 * so the band proves the real deploy wiring while the versioned history (rollback / promote / change
 * manifest) stays honest sample (augment-not-replace; listWorkspaces carries no version/rollback data).
 * A third distinct lens on the gadget primitive (runtime=/compute, governance=/environments,
 * release=/releases). Fail-soft: loading → unavailable → empty → deployed. Pure; unit-proven.
 */
export function summarizeReleaseGadgets(gadgets: GadgetLike[] | null, loaded: boolean): ReleaseGadgetsSummary {
  if (!loaded) return { headline: 'Checking your deployments…', sub: 'Reading the gadgets you have published', state: 'loading' }
  if (!gadgets) return { headline: 'Deployments unavailable', sub: 'Could not read your deployed gadgets right now', state: 'unavailable' }
  if (gadgets.length === 0) return { headline: 'Nothing deployed yet', sub: 'Publish a gadget — every deploy becomes a versioned release', state: 'empty' }
  const names = gadgets.map((g) => g.title).filter(Boolean)
  const shown = names.slice(0, 4).join(' · ')
  const extra = names.length > 4 ? ` +${names.length - 4} more` : ''
  const noun = gadgets.length === 1 ? 'gadget' : 'gadgets'
  return { headline: `${gadgets.length} ${noun} deployed`, sub: `${shown}${extra}` || 'Your published workspaces, versioned', state: 'deployed' }
}

export const SAMPLE_RELEASES: Release[] = [
  { id: 'r1', version: 'v24', gadget: 'Marketing Site', status: 'building', env: 'preview', author: 'You', time: 'just now', summary: 'Exit-intent modal + hero A/B winner', durationSec: null, changes: ['Add exit-intent signup modal', 'Swap hero headline to the A/B winner', 'Bump OG image'] },
  { id: 'r2', version: 'v23', gadget: 'Marketing Site', status: 'live', env: 'production', author: 'Growth Operator', time: '2h ago', summary: 'Edge-cache the pricing API', durationSec: 42, changes: ['Cache /api/pricing at the edge (TTL 5m)', 'Add stale-while-revalidate'] },
  { id: 'r3', version: 'v22', gadget: 'Marketing Site', status: 'superseded', env: 'production', author: 'You', time: '1d ago', summary: 'New testimonials section', durationSec: 38, changes: ['Add testimonials carousel', 'Lazy-load avatars'] },
  { id: 'r4', version: 'v9', gadget: 'Billing Agent', status: 'live', env: 'production', author: 'You', time: '3h ago', summary: 'Stripe webhook retry + idempotency', durationSec: 51, changes: ['Idempotency keys on charge', 'Retry failed webhooks x3'] },
  { id: 'r5', version: 'v8', gadget: 'Billing Agent', status: 'rolled-back', env: 'production', author: 'Incident auto-heal', time: '4h ago', summary: 'Reverted — spike in 5xx after deploy', durationSec: 47, changes: ['(auto-rolled back to v7 within 90s of the error spike)'] },
  { id: 'r6', version: 'v3', gadget: 'Research Assistant', status: 'failed', env: 'preview', author: 'You', time: '6h ago', summary: 'Build failed — type error in parser', durationSec: null, changes: ['Add RSS source adapter (build failed: TS2345 in parser.ts)'] },
]
