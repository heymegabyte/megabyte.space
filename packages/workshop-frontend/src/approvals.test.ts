import { describe, expect, it } from 'vitest'
import {
  SAMPLE_APPROVALS,
  KINDS,
  type ApprovalItem,
  applyDecisions,
  approvalUrgencyRank,
  autoApprovableIds,
  bulkDecisions,
  filterApprovals,
  highRiskPendingCount,
  kindCounts,
  needsHumanDividerIndex,
  partitionSelection,
  pruneSelection,
  resolvedCount,
  sortApprovalsByUrgency,
  statusCounts,
} from './approvals'

/**
 * Approvals pure helpers — the derived logic behind the HITL governance-queue demo. Extracted +
 * unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: counts, filtering, the
 * auto-approve-low-risk policy and decision application are deterministic + provable here; the live
 * surface is covered by verify-approvals.
 */

const mk = (over: Partial<ApprovalItem>): ApprovalItem => ({
  id: 'x',
  title: 't',
  requestedBy: 'Agent',
  kind: 'deploy',
  risk: 'low',
  detail: 'd',
  ts: 'now',
  status: 'pending',
  ...over,
})

describe('kindCounts', () => {
  it('counts every request by kind and zero-fills the rest', () => {
    // deploy: a1,a7,a9=3 · spend: a2,a6=2 · send: a3,a8=2 · delete: a4=1 · publish: a5=1
    expect(kindCounts(SAMPLE_APPROVALS)).toEqual({ deploy: 3, spend: 2, send: 2, delete: 1, publish: 1 })
  })
  it('zero-fills every kind for an empty list', () => {
    const c = kindCounts([])
    for (const k of KINDS) expect(c[k]).toBe(0)
  })
})

describe('statusCounts', () => {
  it('counts pending vs resolved', () => {
    // 8 pending + 1 approved
    expect(statusCounts(SAMPLE_APPROVALS)).toEqual({ pending: 8, approved: 1, rejected: 0 })
  })
})

describe('highRiskPendingCount', () => {
  it('counts only pending high-risk requests', () => {
    // a1 (deploy/high), a4 (delete/high), a8 (send/high) = 3
    expect(highRiskPendingCount(SAMPLE_APPROVALS)).toBe(3)
  })
  it('ignores resolved high-risk requests', () => {
    const items = [mk({ id: 'r', risk: 'high', status: 'approved' }), mk({ id: 'p', risk: 'high', status: 'pending' })]
    expect(highRiskPendingCount(items)).toBe(1)
  })
})

describe('autoApprovableIds', () => {
  it('returns ids of pending LOW-risk requests only', () => {
    // a3, a6, a7 are pending + low
    expect(autoApprovableIds(SAMPLE_APPROVALS)).toEqual(['a3', 'a6', 'a7'])
  })
  it('excludes low-risk requests that are already resolved', () => {
    const items = [mk({ id: 'lo', risk: 'low', status: 'pending' }), mk({ id: 'done', risk: 'low', status: 'approved' })]
    expect(autoApprovableIds(items)).toEqual(['lo'])
  })
})

describe('resolvedCount', () => {
  it('counts approved + rejected', () => {
    expect(resolvedCount(SAMPLE_APPROVALS)).toBe(1)
    expect(resolvedCount([mk({ status: 'approved' }), mk({ status: 'rejected' }), mk({ status: 'pending' })])).toBe(2)
  })
})

describe('filterApprovals', () => {
  it("returns everything for 'all' + empty query", () => {
    expect(filterApprovals(SAMPLE_APPROVALS, 'all', '')).toHaveLength(SAMPLE_APPROVALS.length)
  })
  it('narrows to a single kind', () => {
    const deploys = filterApprovals(SAMPLE_APPROVALS, 'deploy', '')
    expect(deploys).toHaveLength(3)
    expect(deploys.every((i) => i.kind === 'deploy')).toBe(true)
  })
  it('matches title / requestedBy / detail, case-insensitively', () => {
    expect(filterApprovals(SAMPLE_APPROVALS, 'all', 'PRESS').map((i) => i.id)).toEqual(['a8'])
    expect(filterApprovals(SAMPLE_APPROVALS, 'all', 'cleanup agent').map((i) => i.id)).toEqual(['a4'])
  })
  it('intersects kind + query', () => {
    expect(filterApprovals(SAMPLE_APPROVALS, 'deploy', 'press')).toHaveLength(0)
    expect(filterApprovals(SAMPLE_APPROVALS, 'send', 'press').map((i) => i.id)).toEqual(['a8'])
  })
  it('preserves order', () => {
    expect(filterApprovals(SAMPLE_APPROVALS, 'all', '').map((i) => i.id)).toEqual(SAMPLE_APPROVALS.map((i) => i.id))
  })
})

describe('applyDecisions', () => {
  it('sets the status of decided items and leaves the rest untouched', () => {
    const next = applyDecisions(SAMPLE_APPROVALS, { a1: 'approved', a4: 'rejected' })
    expect(next.find((i) => i.id === 'a1')!.status).toBe('approved')
    expect(next.find((i) => i.id === 'a4')!.status).toBe('rejected')
    expect(next.find((i) => i.id === 'a2')!.status).toBe('pending') // untouched
    // pending drops by 2 (8 → 6), resolved rises (1 → 3)
    expect(statusCounts(next).pending).toBe(6)
    expect(resolvedCount(next)).toBe(3)
  })
  it('applies a bulk auto-approve of every low-risk id', () => {
    const ids = autoApprovableIds(SAMPLE_APPROVALS)
    const decisions = Object.fromEntries(ids.map((id) => [id, 'approved' as const]))
    const next = applyDecisions(SAMPLE_APPROVALS, decisions)
    expect(autoApprovableIds(next)).toEqual([]) // none left to auto-approve
    expect(statusCounts(next).pending).toBe(5) // 8 − 3 low-risk
  })
  it('is a no-op for an empty decision map', () => {
    expect(applyDecisions(SAMPLE_APPROVALS, {})).toEqual(SAMPLE_APPROVALS)
  })
})

describe('approvalUrgencyRank', () => {
  it('ranks pending high < medium < low, and resolved last', () => {
    expect(approvalUrgencyRank(mk({ risk: 'high', status: 'pending' }))).toBe(0)
    expect(approvalUrgencyRank(mk({ risk: 'medium', status: 'pending' }))).toBe(1)
    expect(approvalUrgencyRank(mk({ risk: 'low', status: 'pending' }))).toBe(2)
  })
  it('sinks any resolved request to the bottom regardless of risk', () => {
    expect(approvalUrgencyRank(mk({ risk: 'high', status: 'approved' }))).toBe(3)
    expect(approvalUrgencyRank(mk({ risk: 'high', status: 'rejected' }))).toBe(3)
  })
})

describe('sortApprovalsByUrgency', () => {
  it('floats the agent-blocking decisions first: pending high → medium → low → resolved', () => {
    // SAMPLE: pending-high a1,a4,a8 · pending-med a2,a5 · pending-low a3,a6,a7 · resolved a9
    expect(sortApprovalsByUrgency(SAMPLE_APPROVALS).map((i) => i.id)).toEqual([
      'a1', 'a4', 'a8', 'a2', 'a5', 'a3', 'a6', 'a7', 'a9',
    ])
  })
  it('is STABLE within a rank (preserves input order among equal-urgency items)', () => {
    const items = [
      mk({ id: 'h2', risk: 'high' }),
      mk({ id: 'l1', risk: 'low' }),
      mk({ id: 'h1', risk: 'high' }),
      mk({ id: 'l2', risk: 'low' }),
    ]
    expect(sortApprovalsByUrgency(items).map((i) => i.id)).toEqual(['h2', 'h1', 'l1', 'l2'])
  })
  it('never mutates the input array', () => {
    const before = SAMPLE_APPROVALS.map((i) => i.id)
    sortApprovalsByUrgency(SAMPLE_APPROVALS)
    expect(SAMPLE_APPROVALS.map((i) => i.id)).toEqual(before)
  })
  it('returns [] for an empty queue', () => {
    expect(sortApprovalsByUrgency([])).toEqual([])
  })
})

describe('needsHumanDividerIndex', () => {
  it('returns the boundary after the leading pending-high cluster in the SAMPLE queue', () => {
    // sorted: a1,a4,a8 (pending-high) | a2,a5,a3,a6,a7 (lower pending) | a9 (resolved) → cluster of 3
    expect(needsHumanDividerIndex(sortApprovalsByUrgency(SAMPLE_APPROVALS))).toBe(3)
  })
  it('counts only the LEADING run of pending high-risk items (assumes urgency-sorted input)', () => {
    const sorted = sortApprovalsByUrgency([
      mk({ id: 'h1', risk: 'high', status: 'pending' }),
      mk({ id: 'm1', risk: 'medium', status: 'pending' }),
      mk({ id: 'h2', risk: 'high', status: 'pending' }), // floats up to the cluster via the sort
      mk({ id: 'l1', risk: 'low', status: 'pending' }),
    ])
    // sorted → h1,h2,m1,l1 → cluster of 2
    expect(needsHumanDividerIndex(sorted)).toBe(2)
  })
  it('renders no divider when there is no pending high-risk cluster (returns -1)', () => {
    const lowerOnly = sortApprovalsByUrgency([
      mk({ id: 'm', risk: 'medium', status: 'pending' }),
      mk({ id: 'l', risk: 'low', status: 'pending' }),
    ])
    expect(needsHumanDividerIndex(lowerOnly)).toBe(-1)
  })
  it('renders no divider when EVERY item is pending high-risk (no lower item below → -1)', () => {
    const allHigh = [mk({ id: 'h1', risk: 'high' }), mk({ id: 'h2', risk: 'high' })]
    expect(needsHumanDividerIndex(allHigh)).toBe(-1)
  })
  it('treats a resolved high-risk item as "below" the gate (it is not pending → counts as a lower item)', () => {
    const sorted = sortApprovalsByUrgency([
      mk({ id: 'p', risk: 'high', status: 'pending' }),
      mk({ id: 'r', risk: 'high', status: 'approved' }),
    ])
    // sorted → p (rank 0), r (rank 3) → cluster of 1, one lower item follows
    expect(needsHumanDividerIndex(sorted)).toBe(1)
  })
  it('renders no divider for a single pending high-risk item (nothing below it → -1)', () => {
    expect(needsHumanDividerIndex([mk({ id: 'only', risk: 'high', status: 'pending' })])).toBe(-1)
  })
  it('returns -1 for an empty queue', () => {
    expect(needsHumanDividerIndex([])).toBe(-1)
  })
})

describe('bulkDecisions', () => {
  it('maps every id to the given status', () => {
    expect(bulkDecisions(['a1', 'a4'], 'approved')).toEqual({ a1: 'approved', a4: 'approved' })
    expect(bulkDecisions(['a2'], 'rejected')).toEqual({ a2: 'rejected' })
  })
  it('returns an empty map for no ids', () => {
    expect(bulkDecisions([], 'approved')).toEqual({})
  })
  it('composes with applyDecisions to resolve MANY at once (the bulk multi-approve path)', () => {
    const ids = ['a1', 'a4', 'a8'] // the three pending high-risk
    const next = applyDecisions(SAMPLE_APPROVALS, bulkDecisions(ids, 'approved'))
    expect(next.filter((i) => ids.includes(i.id)).every((i) => i.status === 'approved')).toBe(true)
    expect(statusCounts(next).pending).toBe(5) // 8 pending − 3 resolved
  })
})

describe('partitionSelection', () => {
  it('splits selected ids into live vs sample by live membership, preserving selection order', () => {
    // routes a bulk decision to decideApproval (live, per-id) vs applyDecisions (sample) — no new path
    expect(partitionSelection(['L1', 'a3', 'L2', 'a6'], ['L1', 'L2'])).toEqual({ live: ['L1', 'L2'], sample: ['a3', 'a6'] })
  })
  it('is all-sample when there are no live ids', () => {
    expect(partitionSelection(['a1', 'a2'], [])).toEqual({ live: [], sample: ['a1', 'a2'] })
  })
  it('is all-live when every selected id is live', () => {
    expect(partitionSelection(['L1', 'L2'], ['L1', 'L2', 'L3'])).toEqual({ live: ['L1', 'L2'], sample: [] })
  })
  it('accepts Set inputs', () => {
    expect(partitionSelection(new Set(['a1', 'L1']), new Set(['L1']))).toEqual({ live: ['L1'], sample: ['a1'] })
  })
})

describe('pruneSelection', () => {
  it('keeps only ids that are still selectable (drops resolved / filtered-out)', () => {
    expect(pruneSelection(['a1', 'a2', 'gone'], ['a1', 'a2', 'a3'])).toEqual(['a1', 'a2'])
  })
  it('dedupes a selection, preserving first-seen order', () => {
    expect(pruneSelection(['a2', 'a1', 'a1'], ['a1', 'a2'])).toEqual(['a2', 'a1'])
  })
  it('returns [] when nothing is selectable', () => {
    expect(pruneSelection(['a1'], [])).toEqual([])
  })
})
