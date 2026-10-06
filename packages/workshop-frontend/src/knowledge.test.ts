import { describe, expect, it } from 'vitest'
import {
  SAMPLE_ENTRIES,
  SCOPES,
  type KnowledgeEntry,
  applyResync,
  avgConfidence,
  filterEntries,
  fmtFreshness,
  isStale,
  scopeCounts,
  sourceCount,
  staleCount,
} from './knowledge'

/**
 * Knowledge pure helpers — the derived logic behind the live knowledge-layer demo. Extracted + unit-tested
 * per the "pure-logic unit test beats mutable-account verify" lesson: staleness, counts, filtering, the
 * average confidence and the resync action are deterministic + provable here; the live surface is covered
 * by verify-knowledge.
 */

const mk = (over: Partial<KnowledgeEntry>): KnowledgeEntry => ({
  id: 'x',
  title: 'Entry',
  scope: 'org',
  source: 'Notion',
  confidence: 90,
  syncedHoursAgo: 1,
  ttlHours: 24,
  docs: 1,
  ...over,
})

describe('isStale', () => {
  it('is stale past the freshness window, fresh within it', () => {
    expect(isStale(mk({ syncedHoursAgo: 100, ttlHours: 24 }))).toBe(true)
    expect(isStale(mk({ syncedHoursAgo: 10, ttlHours: 24 }))).toBe(false)
  })
})

describe('scopeCounts', () => {
  it('counts every entry by scope', () => {
    expect(scopeCounts(SAMPLE_ENTRIES)).toEqual({ org: 2, project: 2, agent: 1, customer: 2, site: 1 })
  })
  it('zero-fills every scope for an empty list', () => {
    const c = scopeCounts([])
    for (const s of SCOPES) expect(c[s]).toBe(0)
  })
})

describe('filterEntries', () => {
  it("returns everything for 'all' + empty query", () => {
    expect(filterEntries(SAMPLE_ENTRIES, 'all', '')).toHaveLength(SAMPLE_ENTRIES.length)
  })
  it('narrows to a single scope', () => {
    const org = filterEntries(SAMPLE_ENTRIES, 'org', '')
    expect(org).toHaveLength(2)
    expect(org.every((e) => e.scope === 'org')).toBe(true)
  })
  it('matches title / source, case-insensitively', () => {
    expect(filterEntries(SAMPLE_ENTRIES, 'all', 'PRICING').map((e) => e.id)).toEqual(['k2'])
    expect(filterEntries(SAMPLE_ENTRIES, 'all', 'notion').map((e) => e.id)).toEqual(['k1', 'k6'])
  })
  it('intersects scope + query', () => {
    expect(filterEntries(SAMPLE_ENTRIES, 'project', 'api').map((e) => e.id)).toEqual(['k4'])
    expect(filterEntries(SAMPLE_ENTRIES, 'org', 'api')).toHaveLength(0)
  })
  it('preserves order', () => {
    expect(filterEntries(SAMPLE_ENTRIES, 'all', '').map((e) => e.id)).toEqual(SAMPLE_ENTRIES.map((e) => e.id))
  })
})

describe('derived stats', () => {
  it('counts stale entries', () => {
    expect(staleCount(SAMPLE_ENTRIES)).toBe(3)
  })
  it('counts distinct sources', () => {
    expect(sourceCount(SAMPLE_ENTRIES)).toBe(7)
  })
  it('averages confidence, rounded', () => {
    // 708 / 8 = 88.5 → 89
    expect(avgConfidence(SAMPLE_ENTRIES)).toBe(89)
  })
  it('is div-0-safe for an empty list', () => {
    expect(avgConfidence([])).toBe(0)
  })
})

describe('applyResync', () => {
  it('refreshes a stale entry → fresh + confidence bump', () => {
    const next = applyResync(SAMPLE_ENTRIES, ['k2'])
    const k2 = next.find((e) => e.id === 'k2')!
    expect(k2.syncedHoursAgo).toBe(0)
    expect(isStale(k2)).toBe(false)
    expect(k2.confidence).toBe(91) // 88 + 3
    expect(staleCount(next)).toBe(staleCount(SAMPLE_ENTRIES) - 1)
  })
  it('caps the confidence bump at 100', () => {
    const next = applyResync([mk({ id: 'c', confidence: 99, syncedHoursAgo: 100, ttlHours: 24 })], ['c'])
    expect(next[0].confidence).toBe(100)
  })
  it('never touches a fresh (non-stale) entry', () => {
    const next = applyResync(SAMPLE_ENTRIES, ['k1']) // k1 fresh
    expect(next.find((e) => e.id === 'k1')!.syncedHoursAgo).toBe(2)
  })
  it('is a no-op for an empty id list', () => {
    expect(applyResync(SAMPLE_ENTRIES, [])).toEqual(SAMPLE_ENTRIES)
  })
})

describe('fmtFreshness', () => {
  it('formats just-now / hours / days', () => {
    expect(fmtFreshness(0)).toBe('just now')
    expect(fmtFreshness(2)).toBe('2h ago')
    expect(fmtFreshness(320)).toBe('13d ago')
  })
})
