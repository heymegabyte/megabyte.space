import { describe, expect, it } from 'vitest'
import { summarizeModels } from './models'

/**
 * Models pure helper — the live DEPTH band summary (listModels + getPreferredModel → the "your model
 * access" band above the sample catalog). Extracted + unit-tested per the "pure-logic unit test beats
 * mutable-account verify" lesson: the fail-soft state machine is deterministic + provable here; the live
 * surface is covered by verify-models-catalog (liveBand). Mirrors presence.test.ts's summarizePresence block.
 */

describe('summarizeModels (the live DEPTH band)', () => {
  it('is loading before the RPCs resolve', () => {
    expect(summarizeModels(0, null, false, false)).toEqual({
      headline: 'Checking access…',
      sub: 'Reading the models your workspace can run',
      state: 'loading',
    })
  })

  it('is unavailable when the fetch threw (errored) — even with a stale count', () => {
    // errored wins over any count — honesty: never claim "0 enabled" when the RPC actually failed.
    expect(summarizeModels(0, null, true, true).state).toBe('unavailable')
    expect(summarizeModels(5, 'x', true, true).state).toBe('unavailable')
  })

  it('is empty when loaded with zero models and no error', () => {
    const s = summarizeModels(0, null, true, false)
    expect(s.state).toBe('empty')
    expect(s.headline).toBe('No models enabled')
    expect(s.sub).toBe('Enable a provider to start running models')
  })

  it('shows the real available count as active, with the current default', () => {
    const s = summarizeModels(12, 'cloudflare/llama', true, false)
    expect(s.state).toBe('active')
    expect(s.headline).toBe('12 models available')
    expect(s.sub).toBe('Default · cloudflare/llama')
  })

  it('singularizes the noun for exactly one model', () => {
    expect(summarizeModels(1, null, true, false).headline).toBe('1 model available')
  })

  it('says "No default set yet" when there is no preferred model', () => {
    expect(summarizeModels(3, null, true, false).sub).toBe('No default set yet')
  })

  it('treats a negative/garbage count as empty (defensive)', () => {
    expect(summarizeModels(-1, null, true, false).state).toBe('empty')
  })
})
