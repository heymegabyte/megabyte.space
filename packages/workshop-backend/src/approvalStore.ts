// Pure, BOUNDED helpers for the per-user durable APPROVAL BUS — the pending human-in-the-loop (HITL)
// decisions an agent or automation is blocked on. The lifecycle: addApproval raises one (e.g. a Pulse
// opportunity escalated via "Require approval") → listApprovals feeds the /approvals live queue →
// decideApproval removes a resolved request (the decision is terminal; the pending queue holds only
// what's still awaiting a human).
//
// Security note: approval input is CLIENT-SUPPLIED (addApproval takes a title/detail/kind/risk straight
// from the browser). Without bounds, a buggy or hostile client could grow the user's Durable Object
// storage without limit (a self-inflicted but real storage-growth vector) or inject an invalid enum.
// These helpers cap every free-text field LENGTH + the stored COUNT and reject malformed input. Pure +
// exported so the bounds are locked by a deterministic unit test (per the pure-logic-unit-test discipline,
// and the bound-client-supplied-keys lesson that produced opportunityStore.ts — this is its sibling).
import type { NewApprovalInput, PendingApproval } from '@gadgets/workshop-shared/api'

/** Max retained pending approvals per user. Most-recent kept; older trimmed. */
export const MAX_STORED_APPROVALS = 100
/** Field length caps for client-supplied free text. Real requests are short; reject absurd ones. */
export const MAX_APPROVAL_TITLE_LEN = 200
export const MAX_APPROVAL_DETAIL_LEN = 1000
export const MAX_APPROVAL_REQUESTEDBY_LEN = 120
/** Max accepted approval-id length (decideApproval takes an id from the browser). */
export const MAX_APPROVAL_ID_LEN = 128

const APPROVAL_KINDS = ['deploy', 'spend', 'send', 'delete', 'publish'] as const
const APPROVAL_RISKS = ['low', 'medium', 'high'] as const

export function isValidApprovalKind(k: unknown): k is PendingApproval['kind'] {
  return typeof k === 'string' && (APPROVAL_KINDS as readonly string[]).includes(k)
}
export function isValidApprovalRisk(r: unknown): r is PendingApproval['risk'] {
  return typeof r === 'string' && (APPROVAL_RISKS as readonly string[]).includes(r)
}
/** True when `id` is a plausible, safe-to-store/decide approval id (bounds + validates client input). */
export function isStorableApprovalId(id: unknown): id is string {
  return typeof id === 'string' && id.length > 0 && id.length <= MAX_APPROVAL_ID_LEN
}

/** Trim + hard-cap a free-text field to `max` chars. Non-strings → ''. */
function clampText(v: unknown, max: number): string {
  if (typeof v !== 'string') return ''
  const t = v.trim()
  return t.length <= max ? t : t.slice(0, max)
}

/** The validated, bounded shape sanitizeApprovalInput yields (ready for makeApproval). */
export type CleanApprovalInput = {
  title: string
  detail: string
  requestedBy: string
  kind: PendingApproval['kind']
  risk: PendingApproval['risk']
  amount?: number
}

/**
 * Validate + bound CLIENT-supplied approval input. Returns a clean input, or null when it can't be a real
 * request (empty title, or an unrecognized kind/risk — never silently coerce an invalid enum into a valid
 * one). Every free-text field is trimmed + length-capped; amount is clamped to a sane non-negative range.
 */
export function sanitizeApprovalInput(input: unknown): CleanApprovalInput | null {
  if (!input || typeof input !== 'object') return null
  const i = input as Record<string, unknown>
  const title = clampText(i.title, MAX_APPROVAL_TITLE_LEN)
  if (!title) return null
  if (!isValidApprovalKind(i.kind)) return null
  if (!isValidApprovalRisk(i.risk)) return null
  const clean: CleanApprovalInput = {
    title,
    detail: clampText(i.detail, MAX_APPROVAL_DETAIL_LEN),
    requestedBy: clampText(i.requestedBy, MAX_APPROVAL_REQUESTEDBY_LEN) || 'Agent',
    kind: i.kind,
    risk: i.risk,
  }
  if (typeof i.amount === 'number' && Number.isFinite(i.amount) && i.amount >= 0) {
    clean.amount = Math.min(i.amount, 1_000_000_000)
  }
  return clean
}

/** Build a stored approval from clean input + a server-set id/createdAt. Pure (id + time injected → testable). */
export function makeApproval(clean: CleanApprovalInput, id: string, createdAt: number): PendingApproval {
  return {
    id,
    title: clean.title,
    detail: clean.detail,
    requestedBy: clean.requestedBy,
    kind: clean.kind,
    risk: clean.risk,
    createdAt,
    ...(clean.amount !== undefined ? { amount: clean.amount } : {}),
  }
}

/** Prepend a new approval (most-recent first), deduped by id, capped at MAX_STORED_APPROVALS. */
export function addApproval(current: readonly PendingApproval[], item: PendingApproval): PendingApproval[] {
  return [item, ...current.filter((a) => a.id !== item.id)].slice(0, MAX_STORED_APPROVALS)
}

/** Remove an approval by id — a decided (approved/rejected) request leaves the pending queue. */
export function removeApproval(current: readonly PendingApproval[], id: string): PendingApproval[] {
  return current.filter((a) => a.id !== id)
}

/** Find a pending approval by id, or null. */
export function findApproval(current: readonly PendingApproval[], id: string): PendingApproval | null {
  return current.find((a) => a.id === id) ?? null
}
