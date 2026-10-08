import { describe, it, expect } from 'vitest'
import {
  SAMPLE_BUDGETS,
  SCOPES,
  MAX_NAME_LENGTH,
  MAX_CAP,
  type Budget,
  utilization,
  remaining,
  statusOf,
  scopeCounts,
  totalCap,
  totalSpent,
  overCount,
  nearCount,
  filterBudgets,
  formatUsd,
  makeBudget,
  spendTrajectory,
  projectedCapHit,
  TRAJECTORY_POINTS,
} from './budgets'

const b = (over: Partial<Budget> = {}): Budget => ({
  id: 't', name: 'Test', scope: 'agent', cap: 100, spent: 0, alertAt: 0.8, period: 'Oct 2026', ...over,
})

describe('statusOf — the derived cap status (boundaries)', () => {
  it('is under below the alert threshold', () => {
    expect(statusOf(b({ cap: 100, spent: 50, alertAt: 0.8 }))).toBe('under')
  })
  it('flips to near EXACTLY at the alert threshold', () => {
    expect(statusOf(b({ cap: 100, spent: 80, alertAt: 0.8 }))).toBe('near')
  })
  it('stays near between the threshold and the cap', () => {
    expect(statusOf(b({ cap: 100, spent: 99, alertAt: 0.8 }))).toBe('near')
  })
  it('flips to over EXACTLY at the cap', () => {
    expect(statusOf(b({ cap: 100, spent: 100, alertAt: 0.8 }))).toBe('over')
  })
  it('is over beyond the cap', () => {
    expect(statusOf(b({ cap: 100, spent: 142, alertAt: 0.8 }))).toBe('over')
  })
  it('a zero cap is never over or near (an unset cap can\'t trip)', () => {
    expect(statusOf(b({ cap: 0, spent: 500 }))).toBe('under')
  })
})

describe('utilization + remaining', () => {
  it('utilization is spent/cap', () => {
    expect(utilization(b({ cap: 200, spent: 50 }))).toBeCloseTo(0.25)
  })
  it('utilization of a zero cap is 0 (no divide-by-zero)', () => {
    expect(utilization(b({ cap: 0, spent: 50 }))).toBe(0)
  })
  it('utilization can exceed 1 when over cap', () => {
    expect(utilization(b({ cap: 100, spent: 142 }))).toBeCloseTo(1.42)
  })
  it('remaining is cap minus spend', () => {
    expect(remaining(b({ cap: 200, spent: 50 }))).toBe(150)
  })
  it('remaining never goes negative', () => {
    expect(remaining(b({ cap: 100, spent: 142 }))).toBe(0)
  })
})

describe('aggregates over the sample set', () => {
  it('SAMPLE_BUDGETS spreads across all statuses (1 over, 2 near, 4 under)', () => {
    expect(overCount(SAMPLE_BUDGETS)).toBe(1)
    expect(nearCount(SAMPLE_BUDGETS)).toBe(2)
    expect(SAMPLE_BUDGETS.filter((x) => statusOf(x) === 'under').length).toBe(4)
  })
  it('every sample budget uses a known scope', () => {
    for (const x of SAMPLE_BUDGETS) expect(SCOPES).toContain(x.scope)
  })
  it('totalCap + totalSpent sum the set', () => {
    expect(totalCap(SAMPLE_BUDGETS)).toBe(7980)
    expect(totalSpent(SAMPLE_BUDGETS)).toBe(5169)
  })
  it('scopeCounts tallies each scope', () => {
    const c = scopeCounts(SAMPLE_BUDGETS)
    expect(c.agent).toBe(2)
    expect(c.workspace).toBe(2)
    expect(c.gadget).toBe(2)
    expect(c.account).toBe(1)
    expect(c.agent + c.workspace + c.gadget + c.account).toBe(SAMPLE_BUDGETS.length)
  })
})

describe('filterBudgets', () => {
  it('all + empty query returns everything, order preserved', () => {
    const out = filterBudgets(SAMPLE_BUDGETS, 'all', '')
    expect(out).toHaveLength(SAMPLE_BUDGETS.length)
    expect(out[0].id).toBe(SAMPLE_BUDGETS[0].id)
  })
  it('scope filter narrows to that scope only', () => {
    const out = filterBudgets(SAMPLE_BUDGETS, 'workspace', '')
    expect(out).toHaveLength(2)
    expect(out.every((x) => x.scope === 'workspace')).toBe(true)
  })
  it('query matches the name, case-insensitively', () => {
    const out = filterBudgets(SAMPLE_BUDGETS, 'all', 'LEAD')
    expect(out).toHaveLength(1)
    expect(out[0].id).toBe('b_lead_scorer')
  })
  it('query matches the scope label too', () => {
    const out = filterBudgets(SAMPLE_BUDGETS, 'all', 'gadget')
    expect(out.length).toBeGreaterThanOrEqual(2)
  })
  it('scope + query compose (AND)', () => {
    expect(filterBudgets(SAMPLE_BUDGETS, 'agent', 'inbox')).toHaveLength(1)
    expect(filterBudgets(SAMPLE_BUDGETS, 'gadget', 'inbox')).toHaveLength(0)
  })
})

describe('formatUsd', () => {
  it('thousands get a separator, no cents', () => {
    expect(formatUsd(7980)).toBe('$7,980')
  })
  it('a small non-round amount keeps cents', () => {
    expect(formatUsd(12.5)).toBe('$12.50')
  })
  it('a round small amount drops cents', () => {
    expect(formatUsd(50)).toBe('$50')
  })
})

describe('makeBudget — the composer builder (bounded)', () => {
  it('makes a fresh budget with 0 spent + an 80% alert', () => {
    const made = makeBudget('New agent cap', 'agent', 250, 'Oct 2026')
    expect(made.spent).toBe(0)
    expect(made.alertAt).toBe(0.8)
    expect(made.cap).toBe(250)
    expect(made.scope).toBe('agent')
    expect(statusOf(made)).toBe('under')
  })
  it('clamps an over-long name to MAX_NAME_LENGTH', () => {
    const made = makeBudget('x'.repeat(500), 'workspace', 100, 'Oct 2026')
    expect(made.name.length).toBe(MAX_NAME_LENGTH)
  })
  it('clamps a runaway cap to MAX_CAP and floors negatives to 0', () => {
    expect(makeBudget('Huge', 'account', 9e9, 'Oct 2026').cap).toBe(MAX_CAP)
    expect(makeBudget('Neg', 'account', -50, 'Oct 2026').cap).toBe(0)
  })
  it('coerces a non-finite cap to 0', () => {
    expect(makeBudget('NaN', 'account', Number.NaN, 'Oct 2026').cap).toBe(0)
  })
  it('falls back to a placeholder name when blank', () => {
    expect(makeBudget('   ', 'gadget', 10, 'Oct 2026').name).toBe('Untitled budget')
  })
  it('derives a stable, slugged id from scope + name + cap', () => {
    expect(makeBudget('Growth Workspace!', 'workspace', 1000, 'Oct 2026').id).toBe('b_workspace_growth-workspace_1000')
  })
})

describe('spendTrajectory — the per-budget MTD burn sparkline series', () => {
  it('ends EXACTLY at spent and is monotonic non-decreasing', () => {
    const t = spendTrajectory(b({ id: 'x', cap: 200, spent: 173 }))
    expect(t).toHaveLength(TRAJECTORY_POINTS)
    expect(t[t.length - 1]).toBeCloseTo(173)
    for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThanOrEqual(t[i - 1])
  })
  it('is deterministic — same id + spent → identical series (no Math.random jitter)', () => {
    expect(spendTrajectory(b({ id: 'same', spent: 100 }))).toEqual(spendTrajectory(b({ id: 'same', spent: 100 })))
  })
  it('a different id yields a different curve shape but the same endpoint', () => {
    const a = spendTrajectory(b({ id: 'aaa', spent: 100 }))
    const c = spendTrajectory(b({ id: 'zzz', spent: 100 }))
    expect(a).not.toEqual(c)
    expect(a[a.length - 1]).toBeCloseTo(c[c.length - 1])
  })
  it('a zero-spend budget is a flat zero line', () => {
    expect(spendTrajectory(b({ spent: 0 }))).toEqual(new Array(TRAJECTORY_POINTS).fill(0))
  })
})

describe('projectedCapHit — the run-rate cap projection (forward-looking guardrail)', () => {
  it('reports over when already at/over the cap', () => {
    expect(projectedCapHit(b({ cap: 100, spent: 100 }), 8, 31).status).toBe('over')
    expect(projectedCapHit(b({ cap: 100, spent: 142 }), 8, 31).label).toBe('Over cap')
  })
  it('projects a WITHIN-period cap day for a fast burn', () => {
    // $80 at day 8 → $10/day → remaining $20 → 2 more days → day 10
    const p = projectedCapHit(b({ cap: 100, spent: 80, period: 'Oct 2026' }), 8, 31)
    expect(p.status).toBe('within')
    expect(p.projectedDay).toBe(10)
    expect(p.label).toBe('Projected cap · Oct 10')
  })
  it('flags a budget UNDER today but trending over the cap this month (the insight the util bar can\'t show)', () => {
    const eng = SAMPLE_BUDGETS.find((x) => x.id === 'b_eng_ws')!
    expect(statusOf(eng)).toBe('under') // 46% utilization now…
    const p = projectedCapHit(eng, 8, 31)
    expect(p.status).toBe('within') // …but the run rate blows the cap before month end
    expect(p.projectedDay).toBeGreaterThan(8)
    expect(p.projectedDay).toBeLessThanOrEqual(31)
  })
  it('reports beyond when the run rate stays under the cap all period', () => {
    // $12 at day 8 → $1.5/day → cap $50 never reached in 31 days
    const p = projectedCapHit(b({ cap: 50, spent: 12 }), 8, 31)
    expect(p.status).toBe('beyond')
    expect(p.label).toBe('On track · under cap')
  })
  it('is idle with no spend or no cap (nothing to project)', () => {
    expect(projectedCapHit(b({ cap: 100, spent: 0 }), 8, 31).status).toBe('idle')
    expect(projectedCapHit(b({ cap: 0, spent: 50 }), 8, 31).status).toBe('idle')
  })
})
