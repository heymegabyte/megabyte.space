/**
 * Approvals data model + pure helpers — the human-in-the-loop (HITL) governance QUEUE (a NEW Resources
 * panel). The Autonomous Business OS acts on its own, but documented policy (ULTIMATE-REQUIREMENTS §34/
 * §36/§41) requires human sign-off before DESTRUCTIVE / FINANCIAL / PUBLIC-COMMS / MASS actions. This
 * surface is that queue: pending decisions an agent or automation is waiting on, each approvable or
 * rejectable — DISTINCT from /activity (the log of what already happened), /pulse (opportunities to act
 * on) and /notifications (FYI alerts). The route is a thin view; the derived logic (counts, filtering,
 * the auto-approve-low-risk policy, applying decisions) is pure + unit-proven in approvals.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE requests (clearly labeled "Preview · sample data"); the live bridge (a
 * durable approval bus agents block on) is a later slice.
 */

// What an agent is asking to do. Accent on the DOT (graphical); labels render in neutral text (AA both themes).
export type ApprovalKind = 'deploy' | 'spend' | 'send' | 'delete' | 'publish'
export const KIND_META: Record<ApprovalKind, { label: string; dot: string }> = {
  deploy: { label: 'Deploy', dot: 'bg-kumo-brand' },
  spend: { label: 'Spend', dot: 'bg-kumo-warning' },
  send: { label: 'Send', dot: 'bg-kumo-success' },
  delete: { label: 'Delete', dot: 'bg-kumo-danger' },
  publish: { label: 'Publish', dot: 'bg-kumo-inactive' },
}
export const KINDS: ApprovalKind[] = ['deploy', 'spend', 'send', 'delete', 'publish']

export type ApprovalRisk = 'low' | 'medium' | 'high'
export const RISK_LABEL: Record<ApprovalRisk, string> = { low: 'Low risk', medium: 'Medium risk', high: 'High risk' }

export type ApprovalStatus = 'pending' | 'approved' | 'rejected'

export type ApprovalItem = {
  id: string
  title: string
  requestedBy: string // the agent / automation blocked on this decision
  kind: ApprovalKind
  risk: ApprovalRisk
  detail: string
  amount?: number // USD, for spend requests
  ts: string
  status: ApprovalStatus
}

/** Count requests by kind (per-kind filter counts). Pure. */
export function kindCounts(items: ApprovalItem[]): Record<ApprovalKind, number> {
  const c: Record<ApprovalKind, number> = { deploy: 0, spend: 0, send: 0, delete: 0, publish: 0 }
  for (const i of items) c[i.kind]++
  return c
}

/** Count requests by status (stat strip: pending vs resolved). Pure. */
export function statusCounts(items: ApprovalItem[]): Record<ApprovalStatus, number> {
  const c: Record<ApprovalStatus, number> = { pending: 0, approved: 0, rejected: 0 }
  for (const i of items) c[i.status]++
  return c
}

/** Pending + high-risk — the decisions that most need a human (stat strip). Pure. */
export function highRiskPendingCount(items: ApprovalItem[]): number {
  return items.filter((i) => i.status === 'pending' && i.risk === 'high').length
}

/**
 * The ids of pending LOW-risk requests — the ones policy can auto-approve ("auto-execute high-confidence
 * low-risk", NORTH-STAR). Drives the stat strip count + the bulk "Auto-approve low-risk" action. Pure.
 */
export function autoApprovableIds(items: ApprovalItem[]): string[] {
  return items.filter((i) => i.status === 'pending' && i.risk === 'low').map((i) => i.id)
}

/** Count of resolved (approved or rejected) requests. Pure. */
export function resolvedCount(items: ApprovalItem[]): number {
  return items.filter((i) => i.status !== 'pending').length
}

/**
 * Filter by kind ('all' = no kind filter) + a free-text query (case-insensitive over title + requestedBy +
 * detail). Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterApprovals(items: ApprovalItem[], kind: ApprovalKind | 'all', query: string): ApprovalItem[] {
  const q = query.trim().toLowerCase()
  return items.filter((i) => {
    if (kind !== 'all' && i.kind !== kind) return false
    if (!q) return true
    return `${i.title} ${i.requestedBy} ${i.detail}`.toLowerCase().includes(q)
  })
}

/**
 * Apply a set of human decisions: any item whose id maps to 'approved'/'rejected' takes that status;
 * everything else is untouched. Pure — the Approve / Reject / Auto-approve controls all run through this.
 */
export function applyDecisions(items: ApprovalItem[], decisions: Record<string, ApprovalStatus>): ApprovalItem[] {
  return items.map((i) => (decisions[i.id] ? { ...i, status: decisions[i.id] } : i))
}

/**
 * Build a decisions map that applies ONE status to many ids — the bulk multi-select Approve/Reject path.
 * Pure; mirrors the auto-approve shape so {@link applyDecisions} resolves a whole selected set in one pass
 * (no new decision mechanism — the same map the single-card controls feed).
 */
export function bulkDecisions(ids: string[], status: Exclude<ApprovalStatus, 'pending'>): Record<string, ApprovalStatus> {
  return Object.fromEntries(ids.map((id) => [id, status]))
}

/**
 * Urgency rank for queue ordering — the decisions that most BLOCK an agent sort first. Pending high-risk
 * (a human must resolve it now) = 0 → pending medium = 1 → pending low = 2 → resolved (done, sinks to the
 * bottom) = 3. Pure.
 */
export function approvalUrgencyRank(item: ApprovalItem): number {
  if (item.status !== 'pending') return 3
  return item.risk === 'high' ? 0 : item.risk === 'medium' ? 1 : 2
}

/**
 * Order a queue by urgency (approvalUrgencyRank ascending), STABLE within a rank (input order preserved
 * via an explicit index tiebreak, so the result is engine-independent). Pure — never mutates the input.
 * Applied to BOTH the live durable band and the sample queue so the agent-blocking high-risk decisions
 * always read first, and resolved requests fall to the end.
 */
export function sortApprovalsByUrgency(items: ApprovalItem[]): ApprovalItem[] {
  return items
    .map((item, i) => ({ item, i }))
    .sort((a, b) => approvalUrgencyRank(a.item) - approvalUrgencyRank(b.item) || a.i - b.i)
    .map(({ item }) => item)
}

/**
 * Index in an urgency-SORTED queue at which the "needs a human" cluster ends — i.e. the number of
 * LEADING pending high-risk requests (rank 0, the decisions an agent is blocked on right now). A
 * separator renders at this index ONLY when the cluster is non-empty AND at least one lower item
 * follows it, so it never appears at the top, the bottom, or in a uniform list. Returns -1 when no
 * divider should render. Assumes the input is already ordered by {@link sortApprovalsByUrgency}. Pure.
 */
export function needsHumanDividerIndex(sortedItems: ApprovalItem[]): number {
  let cluster = 0
  for (const i of sortedItems) {
    if (i.status === 'pending' && i.risk === 'high') cluster++
    else break
  }
  return cluster > 0 && cluster < sortedItems.length ? cluster : -1
}

/**
 * Split selected ids into those belonging to the LIVE durable queue vs the SAMPLE queue, preserving the
 * order of `selected`. The two queues resolve differently (live → decideApproval RPC per id; sample →
 * {@link applyDecisions} + {@link bulkDecisions}), so a bulk action routes each id to its EXISTING path
 * rather than inventing a third. Pure — accepts arrays or Sets.
 */
export function partitionSelection(
  selected: Iterable<string>,
  liveIds: Iterable<string>,
): { live: string[]; sample: string[] } {
  const liveSet = new Set(liveIds)
  const live: string[] = []
  const sample: string[] = []
  for (const id of selected) (liveSet.has(id) ? live : sample).push(id)
  return { live, sample }
}

/**
 * Keep only the ids that are still selectable right now (currently pending + rendered), de-duplicated in
 * first-seen order. Prunes a stale selection after resolves/filters so the bulk action-bar count never
 * lies (a resolved or filtered-out card can't stay "selected"). Pure.
 */
export function pruneSelection(selected: Iterable<string>, selectableIds: Iterable<string>): string[] {
  const ok = new Set(selectableIds)
  const seen = new Set<string>()
  const out: string[] = []
  for (const id of selected) {
    if (ok.has(id) && !seen.has(id)) {
      seen.add(id)
      out.push(id)
    }
  }
  return out
}

export const SAMPLE_APPROVALS: ApprovalItem[] = [
  { id: 'a1', title: 'Promote lead-scorer v24 to production', requestedBy: 'Deploy Agent', kind: 'deploy', risk: 'high', detail: 'Changes the scoring model weights for all inbound leads.', ts: '3m ago', status: 'pending' },
  { id: 'a2', title: 'Raise the monthly AI budget to $750', requestedBy: 'Cost Governor', kind: 'spend', risk: 'medium', detail: 'Current cap $500 is 94% used with 11 days left in the cycle.', amount: 750, ts: '12m ago', status: 'pending' },
  { id: 'a3', title: 'Email the 3 newly-qualified leads', requestedBy: 'Lead Agent', kind: 'send', risk: 'low', detail: 'Personalized follow-ups to Acme, Globex, Initech.', ts: '21m ago', status: 'pending' },
  { id: 'a4', title: 'Delete 4 stale gadget workspaces', requestedBy: 'Cleanup Agent', kind: 'delete', risk: 'high', detail: 'Autostopped > 30 days, no traffic. Storage reclaim ~6 GB.', ts: '38m ago', status: 'pending' },
  { id: 'a5', title: 'Publish the updated pricing page', requestedBy: 'Content Agent', kind: 'publish', risk: 'medium', detail: 'New tier added; copy reviewed by the brand gatekeeper.', ts: '52m ago', status: 'pending' },
  { id: 'a6', title: 'Provision a $12/mo R2 bucket', requestedBy: 'Storage Agent', kind: 'spend', risk: 'low', detail: 'For docs-rag embeddings cache. Within the storage policy.', amount: 12, ts: '1h ago', status: 'pending' },
  { id: 'a7', title: 'Promote docs-rag v8 (patch)', requestedBy: 'Deploy Agent', kind: 'deploy', risk: 'low', detail: 'Dependency bump only; 0 behavior diff in the eval suite.', ts: '2h ago', status: 'pending' },
  { id: 'a8', title: 'Send the launch press release to 48 journalists', requestedBy: 'PR Agent', kind: 'send', risk: 'high', detail: 'Public communications — mass external send. Draft attached.', ts: '3h ago', status: 'pending' },
  { id: 'a9', title: 'Roll back click-counter v8', requestedBy: 'Incident Agent', kind: 'deploy', risk: 'medium', detail: 'Error spike auto-detected; rollback already executed.', ts: '4h ago', status: 'approved' },
]
