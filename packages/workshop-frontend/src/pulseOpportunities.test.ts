// fire-104: unit tests for computeOpportunities — the Pulse Opportunity Engine's core logic (the
// North Star's defining "operate around opportunities" surface). It's a PURE function, so its
// honesty contract ("only genuinely-true opportunities, never a fabricated or padded card") can be
// locked deterministically here — no live ba-e2e state needed. Regression-guards the fire-104 fix
// that made `connect-integration` conditional (it was shown unconditionally = padding).
import { describe, expect, it } from 'vitest'
import {
  SUGGESTED_MODELS,
  type AiChatAuthorInfo,
  type AiModelProvider,
  type GadgetMetadataWithTimestamps,
} from '@gadgets/workshop-shared/api'
import { computeOpportunities } from './routes/pulse'

/** The known catalog size the engine compares against (every provider's models). */
function countKnown(): number {
  let total = 0
  for (const p of Object.keys(SUGGESTED_MODELS) as AiModelProvider[]) {
    total += Object.keys(SUGGESTED_MODELS[p]).length
  }
  return total
}
const TOTAL = countKnown()

// computeOpportunities only reads `.length` of availableModels and `.pinned`/`.totalCost`/`.length`
// of gadgets, so minimal cast stand-ins exercise every branch faithfully.
const models = (n: number): AiChatAuthorInfo[] =>
  Array.from({ length: n }, (_, i) => ({ type: 'ai', name: `m${i}`, id: `m${i}` }) as unknown as AiChatAuthorInfo)
const gadget = (over: { pinned?: boolean; totalCost?: number } = {}): GadgetMetadataWithTimestamps =>
  ({ id: 'g', title: 'G', ...over }) as unknown as GadgetMetadataWithTimestamps
const ids = (osGadgets: GadgetMetadataWithTimestamps[], m = models(2), pref: string | null = null) =>
  computeOpportunities(m, osGadgets, pref).map((o) => o.id)

describe('computeOpportunities — honesty contract (never padded)', () => {
  it('unlock-models appears only when fewer models are usable than the catalog knows', () => {
    expect(ids([], models(2))).toContain('unlock-models')
    expect(ids([], models(TOTAL))).not.toContain('unlock-models')
  })

  it('set-default-model appears only when models are usable AND no default is set', () => {
    expect(ids([], models(2), null)).toContain('set-default-model')
    expect(ids([], models(2), 'm0')).not.toContain('set-default-model') // default already set
    expect(ids([], models(0), null)).not.toContain('set-default-model') // no usable models to default to
  })

  it('first-gadget and activity-insight are mutually exclusive on gadget count', () => {
    expect(ids([])).toContain('first-gadget')
    expect(ids([])).not.toContain('activity-insight')
    expect(ids([gadget()])).toContain('activity-insight')
    expect(ids([gadget()])).not.toContain('first-gadget')
  })

  it('pin-favorite appears only when gadgets exist and none are pinned', () => {
    expect(ids([gadget({ pinned: false })])).toContain('pin-favorite')
    expect(ids([gadget({ pinned: true })])).not.toContain('pin-favorite') // already pinned
    expect(ids([])).not.toContain('pin-favorite') // nothing to pin
  })

  it('connect-integration is NOT a standing nudge — absent with 0 gadgets, present once a gadget exists (fire-104 fix)', () => {
    expect(ids([])).not.toContain('connect-integration') // was unconditionally shown = padding
    expect(ids([gadget()])).toContain('connect-integration')
  })

  it('a fully-set-up workspace yields ONLY the honest remaining opportunities (no padding)', () => {
    // All models unlocked + default set + a pinned gadget ⇒ nothing to "fix"; only the calm activity
    // insight + the (now-earned) connect-integration nudge remain.
    const result = computeOpportunities(models(TOTAL), [gadget({ pinned: true })], 'm0').map((o) => o.id)
    expect(result).toEqual(['activity-insight', 'connect-integration'])
  })

  it('a brand-new workspace (no models usable, no gadgets, no default) never shows a premature integration nudge', () => {
    const result = ids([], models(0), null)
    expect(result).toContain('unlock-models')
    expect(result).toContain('first-gadget')
    expect(result).not.toContain('connect-integration')
    expect(result).not.toContain('set-default-model')
  })

  it('every returned opportunity carries a stable id + the fields the card renders', () => {
    for (const o of computeOpportunities(models(2), [gadget()], null)) {
      expect(o.id).toBeTruthy()
      expect(o.title).toBeTruthy()
      expect(o.summary).toBeTruthy()
      expect(o.why).toBeTruthy()
      expect(o.actionLabel).toBeTruthy()
      expect(o.to.startsWith('/')).toBe(true)
    }
  })
})
