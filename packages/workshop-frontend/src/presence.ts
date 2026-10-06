/**
 * Presence data model + pure helpers — the live "ACTIVE NOW" manifest (a NEW Resources panel; §47
 * presence: collaborators · active agents · browser/sandbox sessions · devices). For an Autonomous
 * Business OS this is the real-time pulse of who + WHAT is working right now — the people in the
 * workspace, the AI agents mid-run, the browser/sandbox sessions in flight, the connected devices.
 * DISTINCT from /activity (the historical LOG), /agents (the agent roster/config) and /tasks (the work
 * queue): presence is the NOW. The route is a thin view; the derived logic (counts, filtering, your own
 * status toggle) is pure + unit-proven in presence.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE presence ("Preview · sample data"); the live bridge (a presence Durable
 * Object the OS heartbeats into) is a later slice.
 */

// What kind of thing is present. KIND is a chip; STATUS carries the live dot (below).
export type PresenceKind = 'person' | 'agent' | 'session' | 'device'
export const KIND_LABEL: Record<PresenceKind, string> = {
  person: 'Person',
  agent: 'Agent',
  session: 'Session',
  device: 'Device',
}
export const KINDS: PresenceKind[] = ['person', 'agent', 'session', 'device']

// The live state — accent on the DOT (graphical); the word is the signal (AA both themes).
export type PresenceStatus = 'active' | 'running' | 'idle' | 'away'
export const STATUS_META: Record<PresenceStatus, { label: string; dot: string }> = {
  active: { label: 'Active', dot: 'bg-kumo-success' },
  running: { label: 'Running', dot: 'bg-kumo-brand' },
  idle: { label: 'Idle', dot: 'bg-kumo-warning' },
  away: { label: 'Away', dot: 'bg-kumo-inactive' },
}

export type PresenceEntry = {
  id: string
  name: string
  kind: PresenceKind
  status: PresenceStatus
  context: string // what they're doing right now
  lastActive: string // relative time
  you?: boolean // the current operator's own row
}

/** Count entries by kind (stat strip + per-kind filter counts). Pure. */
export function kindCounts(entries: PresenceEntry[]): Record<PresenceKind, number> {
  const c: Record<PresenceKind, number> = { person: 0, agent: 0, session: 0, device: 0 }
  for (const e of entries) c[e.kind]++
  return c
}

/** How many are ACTIVE NOW — status active OR running (the headline). Pure. */
export function activeCount(entries: PresenceEntry[]): number {
  return entries.filter((e) => e.status === 'active' || e.status === 'running').length
}

/** How many AGENTS are currently running (the autonomous-OS signal). Pure. */
export function agentsRunning(entries: PresenceEntry[]): number {
  return entries.filter((e) => e.kind === 'agent' && e.status === 'running').length
}

/**
 * Filter by kind ('all' = no kind filter) + a free-text query (case-insensitive over name + context).
 * Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterPresence(entries: PresenceEntry[], kind: PresenceKind | 'all', query: string): PresenceEntry[] {
  const q = query.trim().toLowerCase()
  return entries.filter((e) => {
    if (kind !== 'all' && e.kind !== kind) return false
    if (!q) return true
    return `${e.name} ${e.context}`.toLowerCase().includes(q)
  })
}

/**
 * Set the status of one entry (the operator toggling their OWN presence active ⇄ away). Non-matching
 * entries are untouched. Pure — the self-status toggle runs through this.
 */
export function applyStatus(entries: PresenceEntry[], id: string, status: PresenceStatus): PresenceEntry[] {
  return entries.map((e) => (e.id === id ? { ...e, status } : e))
}

/** A minimal current-user shape — only what the live band reads (from whoami). */
export type PresenceMeLike = { name: string }

export type PresenceSummary = { headline: string; sub: string; state: 'loading' | 'unavailable' | 'active' }

/**
 * Summarize the REAL current user (from AuthenticatedApi.whoami) into the live "active now" band: the user's
 * name + a session line. Fail-soft: loading (not resolved) / unavailable (null, the RPC failed) / active.
 * Pure — the DEPTH band runs entirely through this (same shape as /ai-gateway's deriveGatewayStatus).
 * GUARANTEED non-empty: there is always a logged-in user, so this band shows real data (unlike the fire-202
 * connected-accounts empty case).
 */
export function summarizePresence(me: PresenceMeLike | null, loaded: boolean): PresenceSummary {
  if (!loaded) return { headline: 'Loading…', sub: 'Checking your session', state: 'loading' }
  if (!me) return { headline: 'Unavailable', sub: "Couldn't read your session right now", state: 'unavailable' }
  const name = me.name.trim() || 'You'
  return { headline: name, sub: 'Active now · this session', state: 'active' }
}

export const SAMPLE_PRESENCE: PresenceEntry[] = [
  { id: 'you', name: 'You', kind: 'person', status: 'active', context: 'Editing lead-scorer', lastActive: 'now', you: true },
  { id: 'p2', name: 'Ava Chen', kind: 'person', status: 'active', context: 'Reviewing approvals', lastActive: 'now' },
  { id: 'p3', name: 'Sam Rivera', kind: 'person', status: 'idle', context: 'Billing', lastActive: '6m ago' },
  { id: 'ag1', name: 'Lead Scorer', kind: 'agent', status: 'running', context: 'Scoring 1,240 leads (step 3/5)', lastActive: 'now' },
  { id: 'ag2', name: 'Churn-winback', kind: 'agent', status: 'running', context: 'Running step 2 of 4', lastActive: 'now' },
  { id: 'ag3', name: 'Research Agent', kind: 'agent', status: 'idle', context: 'Queued — awaiting a slot', lastActive: '2m ago' },
  { id: 's1', name: 'Browser run #418', kind: 'session', status: 'running', context: 'Scraping competitor pricing', lastActive: 'now' },
  { id: 's2', name: 'Sandbox: docs-rag', kind: 'session', status: 'running', context: 'Building embeddings', lastActive: 'now' },
  { id: 'd1', name: 'MacBook Pro (Brian)', kind: 'device', status: 'active', context: 'WARP connected · San Juan', lastActive: 'now' },
  { id: 'd2', name: 'iPhone 16', kind: 'device', status: 'away', context: 'Last seen 1h ago', lastActive: '1h ago' },
]
