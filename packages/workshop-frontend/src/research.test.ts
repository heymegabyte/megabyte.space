import { describe, expect, it } from 'vitest'
import {
  SAMPLE_RUNS,
  STATUSES,
  type ResearchRun,
  type ResearchSource,
  activeCount,
  applyCancel,
  avgDurationMin,
  filterRuns,
  sourceStatusCounts,
  statusCounts,
  totalFindings,
} from './research'

/**
 * Research pure helpers — the derived logic behind the parallel-research demo. Extracted + unit-tested per
 * the "pure-logic unit test beats mutable-account verify" lesson: the counts, filtering, the average
 * duration and the cancel action are deterministic + provable here; the live surface is covered by
 * verify-research.
 */

const mk = (over: Partial<ResearchRun>): ResearchRun => ({
  id: 'x',
  question: 'test question',
  status: 'researching',
  depth: 'standard',
  model: 'DeepSeek',
  sources: 5,
  findings: 0,
  durationMin: 2,
  startedAgo: 'just now',
  sourceList: [],
  findingsList: [],
  ...over,
})

describe('statusCounts', () => {
  it('counts every run by status', () => {
    expect(statusCounts(SAMPLE_RUNS)).toEqual({ researching: 2, synthesizing: 1, done: 3, failed: 1 })
  })
  it('zero-fills every status for an empty list', () => {
    const c = statusCounts([])
    for (const s of STATUSES) expect(c[s]).toBe(0)
  })
})

describe('filterRuns', () => {
  it("returns everything for 'all' + empty query", () => {
    expect(filterRuns(SAMPLE_RUNS, 'all', '')).toHaveLength(SAMPLE_RUNS.length)
  })
  it('narrows to a single status', () => {
    const done = filterRuns(SAMPLE_RUNS, 'done', '')
    expect(done).toHaveLength(3)
    expect(done.every((r) => r.status === 'done')).toBe(true)
  })
  it('matches question / model, case-insensitively', () => {
    expect(filterRuns(SAMPLE_RUNS, 'all', 'COFFEE').map((r) => r.id)).toEqual(['rr1'])
    expect(filterRuns(SAMPLE_RUNS, 'all', 'crm').map((r) => r.id)).toEqual(['rr6'])
    expect(filterRuns(SAMPLE_RUNS, 'all', 'deepseek')).toHaveLength(5)
  })
  it('intersects status + query', () => {
    expect(filterRuns(SAMPLE_RUNS, 'researching', 'fintech').map((r) => r.id)).toEqual(['rr7'])
    expect(filterRuns(SAMPLE_RUNS, 'done', 'fintech')).toHaveLength(0)
  })
  it('preserves order', () => {
    expect(filterRuns(SAMPLE_RUNS, 'all', '').map((r) => r.id)).toEqual(SAMPLE_RUNS.map((r) => r.id))
  })
})

describe('derived stats', () => {
  it('counts active (researching + synthesizing) runs', () => {
    expect(activeCount(SAMPLE_RUNS)).toBe(3)
  })
  it('sums synthesized findings', () => {
    // per-run findingsList lengths: 6+4+0+3+0+5+0
    expect(totalFindings(SAMPLE_RUNS)).toBe(18)
  })
  it('keeps findings === findingsList.length and sources === sourceList.length for every sample run', () => {
    for (const r of SAMPLE_RUNS) {
      expect(r.findings).toBe(r.findingsList.length)
      expect(r.sources).toBe(r.sourceList.length)
    }
  })
  it('averages run duration, rounded', () => {
    // (8+3+2+4+5+1+1)/7 = 3.43 → 3
    expect(avgDurationMin(SAMPLE_RUNS)).toBe(3)
  })
  it('is div-0-safe for an empty list', () => {
    expect(avgDurationMin([])).toBe(0)
  })
})

describe('applyCancel', () => {
  it('cancels a researching run → failed', () => {
    const next = applyCancel(SAMPLE_RUNS, ['rr3'])
    expect(next.find((r) => r.id === 'rr3')!.status).toBe('failed')
    expect(activeCount(next)).toBe(activeCount(SAMPLE_RUNS) - 1)
  })
  it('cancels a synthesizing run → failed', () => {
    const next = applyCancel(SAMPLE_RUNS, ['rr4'])
    expect(next.find((r) => r.id === 'rr4')!.status).toBe('failed')
  })
  it('never touches a non-active run', () => {
    const next = applyCancel(SAMPLE_RUNS, ['rr1']) // rr1 done
    expect(next.find((r) => r.id === 'rr1')!.status).toBe('done')
  })
  it('cancels only the active one when both are targeted', () => {
    const runs = [mk({ id: 'a', status: 'researching' }), mk({ id: 'b', status: 'done', findings: 5 })]
    const next = applyCancel(runs, ['a', 'b'])
    expect(next.find((r) => r.id === 'a')!.status).toBe('failed')
    expect(next.find((r) => r.id === 'b')!.status).toBe('done')
  })
  it('is a no-op for an empty id list', () => {
    expect(applyCancel(SAMPLE_RUNS, [])).toEqual(SAMPLE_RUNS)
  })
})

describe('sourceStatusCounts', () => {
  const srcs: ResearchSource[] = [
    { name: 'a', status: 'responded' },
    { name: 'b', status: 'responded' },
    { name: 'c', status: 'pending' },
    { name: 'd', status: 'failed' },
  ]
  it('tallies sources by fetch status', () => {
    expect(sourceStatusCounts(srcs)).toEqual({ responded: 2, pending: 1, failed: 1 })
  })
  it('zero-fills every status for an empty list', () => {
    expect(sourceStatusCounts([])).toEqual({ responded: 0, pending: 0, failed: 0 })
  })
  it('matches a done sample run (all sources responded)', () => {
    const rr1 = SAMPLE_RUNS.find((r) => r.id === 'rr1')!
    const c = sourceStatusCounts(rr1.sourceList)
    expect(c.responded).toBe(rr1.sourceList.length)
    expect(c.pending + c.failed).toBe(0)
  })
})
