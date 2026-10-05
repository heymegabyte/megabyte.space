import { describe, expect, it } from 'vitest'
import {
  SAMPLE_RUNS,
  STATUS_META,
  type BrowserRun,
  runProgress,
  runStats,
} from './browserRuns'

/**
 * Browser Runs pure helpers — the derived logic behind the /browser-runs demo surface. Extracted +
 * unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: the status counts
 * and step-progress are deterministic + provable here; the live surface is covered by verify-browser-runs.
 */

const mk = (id: string, status: BrowserRun['status'], steps: BrowserRun['steps'] = []): BrowserRun => ({
  id, task: id, site: 's', status, agent: 'a', time: '1m', durationSec: null, steps,
})

describe('runStats', () => {
  it('counts running / completed / needs-input', () => {
    const runs = [mk('a', 'running'), mk('b', 'completed'), mk('c', 'needs-input'), mk('d', 'failed'), mk('e', 'running')]
    expect(runStats(runs)).toEqual({ total: 5, running: 2, completed: 1, needsInput: 1 })
  })

  it('matches the sample data (1 running, 1 completed, 1 needs-input)', () => {
    const s = runStats(SAMPLE_RUNS)
    expect(s.total).toBe(4)
    expect(s.running).toBe(1)
    expect(s.completed).toBe(1)
    expect(s.needsInput).toBe(1)
  })
})

describe('runProgress', () => {
  it('is the fraction of done steps', () => {
    const run = mk('a', 'running', [
      { kind: 'navigate', label: 'x', status: 'done' },
      { kind: 'click', label: 'y', status: 'done' },
      { kind: 'extract', label: 'z', status: 'active' },
      { kind: 'verify', label: 'w', status: 'pending' },
    ])
    expect(runProgress(run)).toBe(0.5)
  })

  it('is always 1 for a completed run regardless of step states', () => {
    expect(runProgress(mk('a', 'completed', [{ kind: 'navigate', label: 'x', status: 'pending' }]))).toBe(1)
  })

  it('is 0 for a run with no steps', () => {
    expect(runProgress(mk('a', 'running', []))).toBe(0)
  })
})

describe('metadata', () => {
  it('every status has a label + a bg-kumo dot', () => {
    for (const m of Object.values(STATUS_META)) {
      expect(m.label).toBeTruthy()
      expect(m.dot).toMatch(/^bg-kumo-/)
    }
  })

  it('the needs-input sample carries a HITL prompt', () => {
    const hitl = SAMPLE_RUNS.find((r) => r.status === 'needs-input')
    expect(hitl?.hitlPrompt).toBeTruthy()
  })
})
