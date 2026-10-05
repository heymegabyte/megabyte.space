import { describe, expect, it } from 'vitest'
import {
  SAMPLE_FORMS,
  TIER_META,
  type FormDef,
  formStats,
  leadTier,
  realSubmissions,
} from './forms'

/**
 * Forms pure helpers — the derived logic behind the /forms demo surface. Extracted + unit-tested per
 * the "pure-logic unit test beats mutable-account verify" lesson: lead tiering, real-submission
 * filtering, and stats are deterministic + provable here; the live surface is covered by verify-forms.
 */

describe('leadTier', () => {
  it('tiers by score (>=70 hot, >=40 warm, else cold)', () => {
    expect(leadTier(88)).toBe('hot')
    expect(leadTier(70)).toBe('hot')
    expect(leadTier(69)).toBe('warm')
    expect(leadTier(40)).toBe('warm')
    expect(leadTier(39)).toBe('cold')
    expect(leadTier(0)).toBe('cold')
  })
})

describe('realSubmissions', () => {
  it('excludes spam', () => {
    const f: FormDef = {
      id: 'x', name: 'x', purpose: 'p', fields: [],
      submissions: [
        { id: 'a', name: 'a', email: 'a', score: 80, spam: false, time: 't', detail: 'd' },
        { id: 'b', name: 'b', email: 'b', score: 5, spam: true, time: 't', detail: 'd' },
      ],
    }
    expect(realSubmissions(f).map((s) => s.id)).toEqual(['a'])
  })
})

describe('formStats', () => {
  it('counts forms, submissions, hot leads (non-spam >=70), spam blocked', () => {
    const s = formStats(SAMPLE_FORMS)
    expect(s.forms).toBe(3)
    // 4 + 3 + 2 = 9 total submissions
    expect(s.submissions).toBe(9)
    // hot non-spam: Priya 88, Tomás 72 = 2
    expect(s.hotLeads).toBe(2)
    // spam: Dinesh, prize-winner = 2
    expect(s.spamBlocked).toBe(2)
  })

  it('handles an empty list', () => {
    expect(formStats([])).toEqual({ forms: 0, submissions: 0, hotLeads: 0, spamBlocked: 0 })
  })

  it('does not count a spam submission as a hot lead even if its score is high', () => {
    const f: FormDef = {
      id: 'x', name: 'x', purpose: 'p', fields: [],
      submissions: [{ id: 'a', name: 'a', email: 'a', score: 99, spam: true, time: 't', detail: 'd' }],
    }
    const s = formStats([f])
    expect(s.hotLeads).toBe(0)
    expect(s.spamBlocked).toBe(1)
  })
})

describe('metadata', () => {
  it('every tier has a label + a bg-kumo dot', () => {
    for (const m of Object.values(TIER_META)) {
      expect(m.label).toBeTruthy()
      expect(m.dot).toMatch(/^bg-kumo-/)
    }
  })
})
