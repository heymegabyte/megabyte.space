import { describe, expect, it } from 'vitest'
import {
  SAMPLE_WORKFLOWS,
  STATUSES,
  STATUS_META,
  STEP_META,
  type Workflow,
  avgSuccessRate,
  filterWorkflows,
  statusCounts,
  stepProgress,
  totalInstances,
} from './workflows'

/**
 * Workflows pure helpers — the derived logic behind the /workflows demo surface. Extracted +
 * unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: counts, totals, step
 * progress and filtering are deterministic + provable here; the live surface is covered by
 * verify-workflows.
 */

const mk = (status: Workflow['status'], name: string, trigger = 't', instances24h = 0, successRate = 100, steps: Workflow['steps'] = []): Workflow => ({
  id: Math.random().toString(36).slice(2),
  name,
  trigger,
  status,
  instances24h,
  successRate,
  lastRun: 't',
  steps,
})

describe('statusCounts', () => {
  it('counts workflows by status', () => {
    const w = [mk('active', 'a'), mk('active', 'b'), mk('paused', 'c'), mk('failed', 'd')]
    expect(statusCounts(w)).toEqual({ active: 2, paused: 1, failed: 1 })
  })
})

describe('totals + averages', () => {
  const w = [mk('active', 'a', 't', 1280, 99.2), mk('active', 'b', 't', 412, 97.8)]
  it('totalInstances sums 24h runs', () => expect(totalInstances(w)).toBe(1692))
  it('avgSuccessRate is the 1dp mean', () => expect(avgSuccessRate(w)).toBe(98.5))
  it('avgSuccessRate is 0 for an empty list', () => expect(avgSuccessRate([])).toBe(0))
})

describe('stepProgress', () => {
  it('counts done steps out of total', () => {
    const w = mk('active', 'a', 't', 0, 100, [
      { name: 's1', status: 'done' },
      { name: 's2', status: 'done' },
      { name: 's3', status: 'running' },
      { name: 's4', status: 'pending' },
    ])
    expect(stepProgress(w)).toEqual({ done: 2, total: 4 })
  })
})

describe('filterWorkflows', () => {
  const w = [
    mk('active', 'lead-onboarding', 'on form submit'),
    mk('active', 'media-pipeline', 'on R2 upload'),
    mk('failed', 'nightly-export', 'on schedule · daily 02:00'),
    mk('paused', 'churn-winback', 'on event · subscription.canceled'),
  ]
  it("status 'all' + empty query returns everything, order preserved", () => {
    expect(filterWorkflows(w, 'all', '')).toHaveLength(4)
    expect(filterWorkflows(w, 'all', '')[0].name).toBe('lead-onboarding')
  })
  it('filters by exact status', () => {
    expect(filterWorkflows(w, 'active', '')).toHaveLength(2)
    expect(filterWorkflows(w, 'failed', '').map((x) => x.name)).toEqual(['nightly-export'])
  })
  it('query matches name + trigger case-insensitively', () => {
    expect(filterWorkflows(w, 'all', 'SCHEDULE')).toHaveLength(1)
    expect(filterWorkflows(w, 'all', 'on event').map((x) => x.name)).toEqual(['churn-winback'])
  })
  it('combines status + query (AND)', () => {
    expect(filterWorkflows(w, 'active', 'media')).toHaveLength(1)
    expect(filterWorkflows(w, 'paused', 'lead')).toHaveLength(0)
  })
})

describe('metadata', () => {
  it('has a bg-kumo dot + label for every status (ranked) + every step status', () => {
    expect(STATUSES.map((s) => STATUS_META[s].rank)).toEqual([0, 1, 2])
    for (const s of STATUSES) expect(STATUS_META[s].dot).toMatch(/^bg-kumo-/)
    for (const m of Object.values(STEP_META)) expect(m.dot).toMatch(/^bg-kumo-/)
  })
  it('SAMPLE_WORKFLOWS covers every status + every workflow has steps', () => {
    const c = statusCounts(SAMPLE_WORKFLOWS)
    for (const s of STATUSES) expect(c[s]).toBeGreaterThan(0)
    for (const w of SAMPLE_WORKFLOWS) expect(w.steps.length).toBeGreaterThan(0)
  })
})
