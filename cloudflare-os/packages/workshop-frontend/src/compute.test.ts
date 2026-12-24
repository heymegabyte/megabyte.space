import { describe, expect, it } from 'vitest'
import {
  SAMPLE_WORKERS,
  STATUSES,
  STATUS_META,
  type WorkerCompute,
  avgP95,
  errorRate,
  filterCompute,
  statusCounts,
  summarizeComputeWorkers,
  totalErrors,
  totalInvocations,
} from './compute'

/**
 * Compute pure helpers — the derived logic behind the /compute demo surface. Extracted + unit-tested
 * per the "pure-logic unit test beats mutable-account verify" lesson: error rate, averages, totals
 * and filtering are deterministic + provable here; the live surface is covered by verify-compute.
 */

const mk = (status: WorkerCompute['status'], name: string, invocations24h = 0, errors24h = 0, cpuP95ms = 0): WorkerCompute => ({
  id: Math.random().toString(36).slice(2),
  name,
  invocations24h,
  cpuP50ms: 1,
  cpuP95ms,
  errors24h,
  regions: 1,
  status,
  trend: [],
})

describe('errorRate', () => {
  it('is errors/invocations as a 1-decimal percent', () => {
    expect(errorRate(mk('erroring', 'a', 42_900, 540))).toBe(1.3) // 540/42900 = 1.258 → 1.3
    expect(errorRate(mk('healthy', 'b', 1000, 5))).toBe(0.5)
  })
  it('is 0 when there are no invocations (div-by-zero safe)', () => {
    expect(errorRate(mk('healthy', 'c', 0, 0))).toBe(0)
  })
})

describe('statusCounts', () => {
  it('counts workers by status', () => {
    const w = [mk('healthy', 'a'), mk('healthy', 'b'), mk('throttled', 'c'), mk('erroring', 'd')]
    expect(statusCounts(w)).toEqual({ healthy: 2, throttled: 1, erroring: 1 })
  })
})

describe('totals', () => {
  it('totalInvocations sums invocations', () => {
    expect(totalInvocations([mk('healthy', 'a', 100), mk('healthy', 'b', 23), mk('erroring', 'c', 7)])).toBe(130)
  })
  it('totalErrors sums errors', () => {
    expect(totalErrors([mk('healthy', 'a', 100, 1), mk('erroring', 'b', 100, 540)])).toBe(541)
  })
})

describe('avgP95', () => {
  it('is the rounded mean p95 across workers', () => {
    expect(avgP95([mk('healthy', 'a', 0, 0, 9), mk('healthy', 'b', 0, 0, 48), mk('healthy', 'c', 0, 0, 33)])).toBe(30) // 90/3
  })
  it('is 0 for an empty list', () => {
    expect(avgP95([])).toBe(0)
  })
})

describe('filterCompute', () => {
  const w = [
    mk('healthy', 'click-counter'),
    mk('erroring', 'lead-scorer'),
    mk('throttled', 'media-orchestrator'),
    mk('healthy', 'booking-agent'),
  ]
  it("status 'all' + empty query returns everything, order preserved", () => {
    expect(filterCompute(w, 'all', '')).toHaveLength(4)
    expect(filterCompute(w, 'all', '')[0].name).toBe('click-counter')
  })
  it('filters by exact status', () => {
    expect(filterCompute(w, 'healthy', '')).toHaveLength(2)
    expect(filterCompute(w, 'erroring', '').map((x) => x.name)).toEqual(['lead-scorer'])
  })
  it('query matches name case-insensitively', () => {
    expect(filterCompute(w, 'all', 'AGENT').map((x) => x.name)).toEqual(['booking-agent'])
    expect(filterCompute(w, 'all', 'scorer')).toHaveLength(1)
  })
  it('combines status + query (AND)', () => {
    expect(filterCompute(w, 'healthy', 'click')).toHaveLength(1)
    expect(filterCompute(w, 'throttled', 'lead')).toHaveLength(0)
  })
})

describe('metadata', () => {
  it('has a bg-kumo dot + label for every status, ranked ascending', () => {
    for (const s of STATUSES) {
      expect(STATUS_META[s].dot).toMatch(/^bg-kumo-/)
      expect(STATUS_META[s].label.length).toBeGreaterThan(0)
    }
    expect(STATUSES.map((s) => STATUS_META[s].rank)).toEqual([0, 1, 2])
  })
  it('SAMPLE_WORKERS covers every status + has a 7-point trend each', () => {
    const c = statusCounts(SAMPLE_WORKERS)
    for (const s of STATUSES) expect(c[s]).toBeGreaterThan(0)
    for (const w of SAMPLE_WORKERS) expect(w.trend).toHaveLength(7)
  })
  // surfaceAccent row-border (fire-245): the per-status left-border that lifts erroring/throttled
  // workers out of the dense list — the SAME shared vocabulary as Logs/Domains/Queues.
  it('maps every status to a row accent: erroring → danger, throttled → warning, healthy → none (quiet)', () => {
    expect(STATUS_META.erroring.accent).toBe('danger')
    expect(STATUS_META.throttled.accent).toBe('warning')
    expect(STATUS_META.healthy.accent).toBe('none')
  })
  it('accent is exhaustive + valid for every status (no undefined row border)', () => {
    for (const s of STATUSES) expect(['none', 'muted', 'warning', 'danger']).toContain(STATUS_META[s].accent)
  })
})

describe('summarizeComputeWorkers (DEPTH — the live "your workers" band off listWorkspaces)', () => {
  it('reads "loading" before the RPC resolves (never a misleading 0)', () => {
    const s = summarizeComputeWorkers(null, false)
    expect(s.state).toBe('loading')
    expect(s.headline).toMatch(/checking/i)
  })
  it('reads "unavailable" when the RPC failed (null after load) — not "0 workers"', () => {
    const s = summarizeComputeWorkers(null, true)
    expect(s.state).toBe('unavailable')
    expect(s.headline).toMatch(/unavailable/i)
  })
  it('reads "empty" when the account has no gadgets yet', () => {
    const s = summarizeComputeWorkers([], true)
    expect(s.state).toBe('empty')
    expect(s.headline).toMatch(/no workers/i)
  })
  it('singular noun for exactly one gadget (the ba-e2e account case)', () => {
    const s = summarizeComputeWorkers([{ title: 'lead-scorer' }], true)
    expect(s.state).toBe('running')
    expect(s.headline).toBe('1 worker running')
    expect(s.sub).toBe('lead-scorer')
  })
  it('plural noun + " · "-joined names for several gadgets', () => {
    const s = summarizeComputeWorkers([{ title: 'a' }, { title: 'b' }, { title: 'c' }], true)
    expect(s.headline).toBe('3 workers running')
    expect(s.sub).toBe('a · b · c')
  })
  it('shows at most 4 names then "+N more" (never an unbounded wall of titles)', () => {
    const s = summarizeComputeWorkers(
      [{ title: 'a' }, { title: 'b' }, { title: 'c' }, { title: 'd' }, { title: 'e' }, { title: 'f' }], true,
    )
    expect(s.headline).toBe('6 workers running')
    expect(s.sub).toBe('a · b · c · d +2 more')
  })
  it('falls back to a generic sub when every title is blank (never an empty line)', () => {
    const s = summarizeComputeWorkers([{ title: '' }, { title: '' }], true)
    expect(s.state).toBe('running')
    expect(s.headline).toBe('2 workers running')
    expect(s.sub).toBe('Your workspaces, deployed to the edge')
  })
})
