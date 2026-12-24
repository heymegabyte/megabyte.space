import { describe, expect, it } from 'vitest'
import {
  SAMPLE_RUNS,
  STATUS_META,
  STEP_VERB,
  type BrowserRun,
  type FrameScene,
  type Step,
  type StepKind,
  activeStepIndex,
  clampStep,
  isHitlStep,
  runProgress,
  runStats,
  targetElementIndex,
} from './browserRuns'

/**
 * Browser Runs pure helpers — the derived logic behind the "browser-use-grade" /browser-runs surface.
 * Extracted + unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: the status
 * counts, step-progress, scrub positioning, and HITL detection are deterministic + provable here; the
 * live inline-frame + scrubber are covered by verify-browser-runs.
 */

const scene = (url = 's', ...elements: FrameScene['elements']): FrameScene => ({ url, title: 't', elements })
const step = (kind: StepKind, status: Step['status'], sc: FrameScene = scene()): Step => ({
  kind, label: kind, status, scene: sc,
})
const mk = (id: string, status: BrowserRun['status'], steps: Step[] = [], hitlPrompt?: string): BrowserRun => ({
  id, task: id, site: 's', status, agent: 'a', time: '1m', durationSec: null, steps, hitlPrompt,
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
      step('navigate', 'done'),
      step('click', 'done'),
      step('extract', 'active'),
      step('verify', 'pending'),
    ])
    expect(runProgress(run)).toBe(0.5)
  })

  it('is always 1 for a completed run regardless of step states', () => {
    expect(runProgress(mk('a', 'completed', [step('navigate', 'pending')]))).toBe(1)
  })

  it('is 0 for a run with no steps', () => {
    expect(runProgress(mk('a', 'running', []))).toBe(0)
  })
})

describe('activeStepIndex', () => {
  it('is the active step when one exists', () => {
    const run = mk('a', 'running', [step('navigate', 'done'), step('extract', 'active'), step('verify', 'pending')])
    expect(activeStepIndex(run)).toBe(1)
  })

  it('falls back to the last done step when nothing is active (a completed run opens on its final frame)', () => {
    const run = mk('a', 'completed', [step('navigate', 'done'), step('click', 'done'), step('verify', 'done')])
    expect(activeStepIndex(run)).toBe(2)
  })

  it('is 0 for an all-pending or empty run', () => {
    expect(activeStepIndex(mk('a', 'running', [step('navigate', 'pending')]))).toBe(0)
    expect(activeStepIndex(mk('a', 'running', []))).toBe(0)
  })

  it('opens the needs-input sample on its 2FA wait step', () => {
    const hitl = SAMPLE_RUNS.find((r) => r.status === 'needs-input')!
    expect(hitl.steps[activeStepIndex(hitl)].kind).toBe('wait')
  })
})

describe('clampStep', () => {
  it('clamps below, within, and above the range', () => {
    expect(clampStep(-3, 4)).toBe(0)
    expect(clampStep(2, 4)).toBe(2)
    expect(clampStep(9, 4)).toBe(3)
  })

  it('is 0 for an empty list', () => {
    expect(clampStep(5, 0)).toBe(0)
  })
})

describe('targetElementIndex', () => {
  it('finds the highlighted element', () => {
    const sc = scene('u', { kind: 'heading', label: 'h' }, { kind: 'button', label: 'b', target: true })
    expect(targetElementIndex(sc)).toBe(1)
  })

  it('is -1 when no element is targeted (e.g. a page just arrived)', () => {
    expect(targetElementIndex(scene('u', { kind: 'heading', label: 'h' }))).toBe(-1)
  })
})

describe('isHitlStep', () => {
  it('is true only on a needs-input run sitting on its active wait step', () => {
    const run = mk('a', 'needs-input', [step('fill', 'done'), step('wait', 'active')], 'enter the 2FA code')
    expect(isHitlStep(run, 1)).toBe(true)
    expect(isHitlStep(run, 0)).toBe(false)
  })

  it('is false without a prompt, off the wait step, or on a non-needs-input run', () => {
    expect(isHitlStep(mk('a', 'needs-input', [step('wait', 'active')]), 0)).toBe(false) // no prompt
    expect(isHitlStep(mk('a', 'running', [step('wait', 'active')], 'x'), 0)).toBe(false) // not needs-input
    expect(isHitlStep(mk('a', 'needs-input', [step('click', 'active')], 'x'), 0)).toBe(false) // not a wait
  })

  it('fires on the needs-input sample at its active step', () => {
    const hitl = SAMPLE_RUNS.find((r) => r.status === 'needs-input')!
    expect(isHitlStep(hitl, activeStepIndex(hitl))).toBe(true)
  })
})

describe('metadata + scenes', () => {
  it('every status has a label + a bg-kumo dot', () => {
    for (const m of Object.values(STATUS_META)) {
      expect(m.label).toBeTruthy()
      expect(m.dot).toMatch(/^bg-kumo-/)
    }
  })

  it('every step kind has an action verb', () => {
    for (const kind of ['navigate', 'click', 'fill', 'extract', 'wait', 'verify'] as StepKind[]) {
      expect(STEP_VERB[kind]).toBeTruthy()
    }
  })

  it('the needs-input sample carries a HITL prompt', () => {
    const hitl = SAMPLE_RUNS.find((r) => r.status === 'needs-input')
    expect(hitl?.hitlPrompt).toBeTruthy()
  })

  it('every sample step carries a non-empty frame scene (url + title + elements)', () => {
    for (const run of SAMPLE_RUNS) {
      for (const s of run.steps) {
        expect(s.scene.url).toBeTruthy()
        expect(s.scene.title).toBeTruthy()
        expect(s.scene.elements.length).toBeGreaterThan(0)
      }
    }
  })
})
