import { describe, expect, it } from 'vitest'
import {
  CATEGORY_LABEL,
  SAMPLE_AUDITS,
  STATUS_META,
  TIER_DOT,
  type AuditTarget,
  findingCounts,
  overallScore,
  scoreTier,
} from './audit'

/**
 * Audit pure helpers — the derived logic behind the /audit demo surface. Extracted + unit-tested per
 * the "pure-logic unit test beats mutable-account verify" lesson: the overall score, tiers, and
 * finding counts are deterministic + provable here; the live surface is covered by verify-audit.
 */

const mk = (scores: AuditTarget['scores'], findings: AuditTarget['findings'] = []): AuditTarget => ({
  id: 'x', name: 'x', type: 'site', url: 'x', audited: 't', scores, findings,
})

describe('overallScore', () => {
  it('is the rounded average of the 4 category scores', () => {
    expect(overallScore(mk({ a11y: 100, seo: 96, performance: 72, best: 92 }))).toBe(90) // 360/4
  })
  it('rounds', () => {
    expect(overallScore(mk({ a11y: 88, seo: 60, performance: 95, best: 83 }))).toBe(82) // 326/4=81.5→82
  })
})

describe('scoreTier', () => {
  it('is good ≥90, ok ≥50, poor <50', () => {
    expect(scoreTier(100)).toBe('good')
    expect(scoreTier(90)).toBe('good')
    expect(scoreTier(89)).toBe('ok')
    expect(scoreTier(50)).toBe('ok')
    expect(scoreTier(49)).toBe('poor')
    expect(scoreTier(0)).toBe('poor')
  })
})

describe('findingCounts', () => {
  it('counts findings by status', () => {
    const t = mk({ a11y: 90, seo: 90, performance: 90, best: 90 }, [
      { id: '1', category: 'a11y', status: 'pass', title: 't', detail: 'd' },
      { id: '2', category: 'seo', status: 'warn', title: 't', detail: 'd' },
      { id: '3', category: 'performance', status: 'fail', title: 't', detail: 'd' },
      { id: '4', category: 'best', status: 'pass', title: 't', detail: 'd' },
    ])
    expect(findingCounts(t)).toEqual({ pass: 2, warn: 1, fail: 1 })
  })
  it('matches the Click Counter sample (1 fail, 1 warn, 1 pass)', () => {
    const cc = SAMPLE_AUDITS.find((a) => a.name === 'Click Counter')!
    expect(findingCounts(cc)).toEqual({ pass: 1, warn: 1, fail: 1 })
  })
})

describe('metadata', () => {
  it('has a label for every category + a bg-kumo dot for every status/tier', () => {
    expect(Object.keys(CATEGORY_LABEL)).toEqual(['a11y', 'seo', 'performance', 'best'])
    for (const m of Object.values(STATUS_META)) expect(m.dot).toMatch(/^bg-kumo-/)
    for (const d of Object.values(TIER_DOT)) expect(d).toMatch(/^bg-kumo-/)
  })
})
