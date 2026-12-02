/**
 * Provenance data model + pure helpers (the audit-trail surface — promotes the /admin "Provenance"
 * mock tab to a real route; North-Star § Governance/Provenance). An immutable log of who changed what,
 * when, with the before→after. The route (routes/provenance.tsx) is a thin view over this; the derived
 * logic (action counts, unique actors, filtering) is pure + unit-proven in provenance.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE audit entries (clearly labeled "Preview · sample data"); the live bridge
 * (an append-only audit log keyed to every mutation) is a later slice.
 */

export type ProvenanceAction = 'created' | 'updated' | 'deleted' | 'deployed' | 'access'

// Accent on the DOT (graphical); labels render in neutral text (AA both themes — small colored text
// fails light-mode contrast, see memory kumo-accent-text-not-aa-in-light).
export const ACTION_META: Record<ProvenanceAction, { label: string; dot: string }> = {
  created: { label: 'Created', dot: 'bg-kumo-success' },
  updated: { label: 'Updated', dot: 'bg-kumo-brand' },
  deleted: { label: 'Deleted', dot: 'bg-kumo-danger' },
  deployed: { label: 'Deployed', dot: 'bg-kumo-inactive' },
  access: { label: 'Access', dot: 'bg-kumo-warning' },
}

export const ACTIONS: ProvenanceAction[] = ['created', 'updated', 'deleted', 'deployed', 'access']

export type AuditEntry = {
  id: string
  actor: string
  action: ProvenanceAction
  target: string // the resource that changed
  ts: string
  day: string // grouping label (Today / Yesterday / date)
  before?: string
  after?: string
  detail?: string
}

/** Count entries by action (for the stat strip + per-action filter counts). Pure. */
export function actionCounts(entries: AuditEntry[]): Record<ProvenanceAction, number> {
  const counts: Record<ProvenanceAction, number> = { created: 0, updated: 0, deleted: 0, deployed: 0, access: 0 }
  for (const e of entries) counts[e.action]++
  return counts
}

/** Distinct actors in the trail (for the "Actors" stat). Pure. */
export function uniqueActors(entries: AuditEntry[]): number {
  return new Set(entries.map((e) => e.actor)).size
}

/**
 * Filter by action ('all' = no action filter) + a free-text query (case-insensitive substring over
 * actor + target + detail + before/after). Order preserved. Pure — the interactive trail runs through
 * this.
 */
export function filterAudit(entries: AuditEntry[], action: ProvenanceAction | 'all', query: string): AuditEntry[] {
  const q = query.trim().toLowerCase()
  return entries.filter((e) => {
    if (action !== 'all' && e.action !== action) return false
    if (!q) return true
    return `${e.actor} ${e.target} ${e.detail ?? ''} ${e.before ?? ''} ${e.after ?? ''}`.toLowerCase().includes(q)
  })
}

// ── DEPTH: the live "provenance subjects" band ──────────────────────────────────────────────────
// The user's REAL gadgets (AuthenticatedApi.listWorkspaces) are the subjects whose every change this
// audit trail records — so surfacing them live deepens the (still sample) trail below without
// implying a fake history. This is the GOVERNANCE/PROVENANCE lens on the user's workspaces —
// DISTINCT from /compute's RUNTIME lens + /environments' lifecycle lens on the same gadgets.
// Fail-soft + pure, the same band shape as /compute summarizeComputeWorkers + /sources
// summarizeConnectedSources (augment-not-replace: the sample before→after diffs stay sample).

export type GadgetLike = { title: string }

export type ProvenanceSubjectsSummary = {
  headline: string
  sub: string
  state: 'loading' | 'unavailable' | 'empty' | 'tracked'
}

/**
 * Summarize the user's REAL gadgets into the live DEPTH band atop the audit trail: each gadget is a
 * tracked subject (every create/update/deploy/delete on it is provenance). Fail-soft: loading (not yet
 * resolved) / unavailable (null after load — the RPC failed, never a misleading "0 tracked") / empty
 * (no gadgets yet) / tracked (N + up-to-4 names + "+N more"). Pure.
 */
export function summarizeProvenanceSubjects(gadgets: GadgetLike[] | null, loaded: boolean): ProvenanceSubjectsSummary {
  if (!loaded) return { headline: 'Checking your workspaces…', sub: 'Reading the workspaces whose changes are tracked', state: 'loading' }
  if (!gadgets) return { headline: 'Tracked workspaces unavailable', sub: 'Could not read your tracked workspaces right now', state: 'unavailable' }
  if (gadgets.length === 0) return { headline: 'Nothing tracked yet', sub: 'Build a gadget — every change to it is recorded here', state: 'empty' }
  const names = gadgets.map((g) => g.title).filter(Boolean)
  const shown = names.slice(0, 4).join(' · ')
  const extra = names.length > 4 ? ` +${names.length - 4} more` : ''
  const noun = gadgets.length === 1 ? 'workspace' : 'workspaces'
  return { headline: `${gadgets.length} ${noun} tracked`, sub: `${shown}${extra}` || 'Your workspaces, every change recorded', state: 'tracked' }
}

export const SAMPLE_AUDIT: AuditEntry[] = [
  { id: 'a1', actor: 'Brian Zalewski', action: 'access', target: 'dana@contractor.io', ts: '14:02', day: 'Today', before: 'viewer', after: 'member', detail: 'changed role' },
  { id: 'a2', actor: 'Ava Chen', action: 'deployed', target: 'lead-scorer', ts: '13:48', day: 'Today', before: 'v22', after: 'v23', detail: 'promoted release' },
  { id: 'a3', actor: 'Ava Chen', action: 'updated', target: 'feature flag: beta_editor', ts: '13:20', day: 'Today', before: 'off', after: 'on', detail: 'enabled flag' },
  { id: 'a4', actor: 'Brian Zalewski', action: 'updated', target: 'default model', ts: '11:05', day: 'Today', before: 'kimi-k2', after: 'claude-opus-4', detail: 'changed workspace default' },
  { id: 'a5', actor: 'Marcus Reyes', action: 'created', target: 'gadget: booking-agent', ts: '09:32', day: 'Today', detail: 'from blueprint "Scheduler"' },
  { id: 'a6', actor: 'System', action: 'deployed', target: 'click-counter', ts: '18:40', day: 'Yesterday', before: 'v8', after: 'v8 (rolled back)', detail: 'auto-rollback on error spike' },
  { id: 'a7', actor: 'Priya Natarajan', action: 'updated', target: 'secret: RESEND_API_KEY', ts: '16:12', day: 'Yesterday', detail: 'rotated (value never shown)' },
  { id: 'a8', actor: 'Brian Zalewski', action: 'deleted', target: 'gadget: old-scraper', ts: '15:03', day: 'Yesterday', detail: 'removed unused gadget' },
  { id: 'a9', actor: 'Ava Chen', action: 'access', target: 'sam@newhire.co', ts: '10:20', day: 'Yesterday', after: 'member', detail: 'invited member' },
  { id: 'a10', actor: 'System', action: 'created', target: 'D1 database: leads', ts: '09:00', day: 'Yesterday', detail: 'provisioned for Lead Scorer' },
]
