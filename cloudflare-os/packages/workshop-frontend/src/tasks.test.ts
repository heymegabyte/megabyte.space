import { describe, expect, it } from 'vitest'
import {
  SAMPLE_TASKS,
  STATUSES,
  type OutputLike,
  type TaskItem,
  applyRetry,
  failedIds,
  filterTasks,
  fmtDuration,
  fmtUsd,
  statusCounts,
  successRate,
  summarizeTaskResults,
  totalCost,
} from './tasks'

/**
 * Tasks pure helpers — the derived logic behind the unified work-tracker demo. Extracted + unit-tested per
 * the "pure-logic unit test beats mutable-account verify" lesson: counts, filtering, the success rate, the
 * retry action and formatters are deterministic + provable here; the live surface is covered by verify-tasks.
 */

const mk = (over: Partial<TaskItem>): TaskItem => ({
  id: 'x',
  title: 't',
  type: 'agent',
  status: 'running',
  owner: 'Agent',
  durationMs: 1000,
  cost: 0,
  ...over,
})

describe('statusCounts', () => {
  it('counts every task by status and zero-fills the rest', () => {
    expect(statusCounts(SAMPLE_TASKS)).toEqual({ running: 2, queued: 1, succeeded: 3, failed: 2, blocked: 1 })
  })
  it('zero-fills every status for an empty list', () => {
    const c = statusCounts([])
    for (const s of STATUSES) expect(c[s]).toBe(0)
  })
})

describe('filterTasks', () => {
  it("returns everything for 'all' + empty query", () => {
    expect(filterTasks(SAMPLE_TASKS, 'all', '')).toHaveLength(SAMPLE_TASKS.length)
  })
  it('narrows to a single status', () => {
    const failed = filterTasks(SAMPLE_TASKS, 'failed', '')
    expect(failed).toHaveLength(2)
    expect(failed.every((t) => t.status === 'failed')).toBe(true)
  })
  it('matches title / owner / type, case-insensitively', () => {
    expect(filterTasks(SAMPLE_TASKS, 'all', 'CRM').map((t) => t.id)).toEqual(['t6'])
    expect(filterTasks(SAMPLE_TASKS, 'all', 'deploy agent').map((t) => t.id)).toEqual(['t4'])
    // type match — only t5 is a browser task
    expect(filterTasks(SAMPLE_TASKS, 'all', 'browser').map((t) => t.id)).toEqual(['t5'])
  })
  it('intersects status + query', () => {
    expect(filterTasks(SAMPLE_TASKS, 'succeeded', 'crm')).toHaveLength(0)
    expect(filterTasks(SAMPLE_TASKS, 'failed', 'crm').map((t) => t.id)).toEqual(['t6'])
  })
  it('preserves order', () => {
    expect(filterTasks(SAMPLE_TASKS, 'all', '').map((t) => t.id)).toEqual(SAMPLE_TASKS.map((t) => t.id))
  })
})

describe('totalCost', () => {
  it('sums spend across tasks, rounded to cents', () => {
    expect(totalCost(SAMPLE_TASKS)).toBe(2.97)
  })
  it('is 0 for an empty list', () => {
    expect(totalCost([])).toBe(0)
  })
})

describe('failedIds', () => {
  it('returns the ids of failed tasks only', () => {
    expect(failedIds(SAMPLE_TASKS)).toEqual(['t5', 't6'])
  })
  it('is empty when nothing failed', () => {
    expect(failedIds([mk({ status: 'running' }), mk({ status: 'succeeded' })])).toEqual([])
  })
})

describe('successRate', () => {
  it('is succeeded / (succeeded + failed), excluding unresolved', () => {
    // 3 succeeded, 2 failed → 60
    expect(successRate(SAMPLE_TASKS)).toBe(60)
  })
  it('is div-0-safe when nothing is resolved', () => {
    expect(successRate([mk({ status: 'running' }), mk({ status: 'queued' }), mk({ status: 'blocked' })])).toBe(0)
  })
  it('is 100 when all resolved tasks succeeded', () => {
    expect(successRate([mk({ status: 'succeeded' }), mk({ status: 'succeeded' }), mk({ status: 'running' })])).toBe(100)
  })
})

describe('applyRetry', () => {
  it('re-queues matching failed tasks and clears their note', () => {
    const next = applyRetry(SAMPLE_TASKS, ['t5', 't6'])
    expect(next.find((t) => t.id === 't5')!.status).toBe('queued')
    expect(next.find((t) => t.id === 't5')!.note).toBeUndefined()
    expect(statusCounts(next).failed).toBe(0)
    expect(statusCounts(next).queued).toBe(3) // 1 original + 2 retried
  })
  it('never touches non-failed tasks even if their id is listed', () => {
    const next = applyRetry(SAMPLE_TASKS, ['t1']) // t1 is running
    expect(next.find((t) => t.id === 't1')!.status).toBe('running')
  })
  it('is a no-op for an empty id list', () => {
    expect(applyRetry(SAMPLE_TASKS, [])).toEqual(SAMPLE_TASKS)
  })
})

describe('fmtDuration', () => {
  it('formats sub-minute as seconds', () => {
    expect(fmtDuration(45000)).toBe('45s')
  })
  it('formats minutes + seconds', () => {
    expect(fmtDuration(80000)).toBe('1m 20s')
    expect(fmtDuration(840000)).toBe('14m 0s')
  })
  it('renders a dash for null / negative', () => {
    expect(fmtDuration(null)).toBe('—')
    expect(fmtDuration(-5)).toBe('—')
  })
})

describe('fmtUsd', () => {
  it('formats with a thousands separator + 2 decimals', () => {
    expect(fmtUsd(2.97)).toBe('$2.97')
    expect(fmtUsd(1240)).toBe('$1,240.00')
    expect(fmtUsd(0)).toBe('$0.00')
  })
})

describe('summarizeTaskResults (DEPTH: the live "results" band)', () => {
  const out = (title: string, workspaceTitle = 'ws'): OutputLike => ({ title, workspaceTitle })

  it('is loading until the fetch resolves', () => {
    const s = summarizeTaskResults(null, false)
    expect(s.state).toBe('loading')
    expect(s.headline).toMatch(/checking/i)
  })
  it('is unavailable when the fetch failed (outputs === null but loaded)', () => {
    const s = summarizeTaskResults(null, true)
    expect(s.state).toBe('unavailable')
    expect(s.headline).toMatch(/unavailable/i)
  })
  it('is empty (honest) when the index has nothing yet', () => {
    const s = summarizeTaskResults([], true)
    expect(s.state).toBe('empty')
    expect(s.headline).toMatch(/no results/i)
  })
  it('counts produced results + lists up to 4 titles', () => {
    const s = summarizeTaskResults([out('Board summary'), out('Pricing page'), out('Lead report')], true)
    expect(s.state).toBe('active')
    expect(s.headline).toBe('3 results produced')
    expect(s.sub).toBe('Board summary · Pricing page · Lead report')
  })
  it('caps the title list at 4 and appends "+N more"', () => {
    const s = summarizeTaskResults([out('a'), out('b'), out('c'), out('d'), out('e'), out('f')], true)
    expect(s.sub).toBe('a · b · c · d +2 more')
  })
  it('uses the singular noun for exactly one result', () => {
    expect(summarizeTaskResults([out('only')], true).headline).toBe('1 result produced')
  })
  it('falls back to the workspace title when an output title is blank', () => {
    expect(summarizeTaskResults([out('', 'My workspace')], true).sub).toBe('My workspace')
  })
  it('stays active with a default sub when a produced output has no title at all', () => {
    const s = summarizeTaskResults([{ title: '', workspaceTitle: '' }], true)
    expect(s.state).toBe('active')
    expect(s.headline).toBe('1 result produced')
    expect(s.sub).toBe('Outputs your work has produced')
  })
})
