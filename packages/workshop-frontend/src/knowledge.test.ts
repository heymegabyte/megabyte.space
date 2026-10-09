import { describe, expect, it } from 'vitest'
import {
  SAMPLE_ENTRIES,
  SCOPES,
  type KnowledgeEntry,
  type KnowledgeSyncRun,
  applyResync,
  avgConfidence,
  filterEntries,
  fmtFreshness,
  isStale,
  knowledgeSyncCounts,
  scopeCounts,
  sourceCount,
  staleCount,
  summarizeKnowledgeSources,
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
  documents: [],
  syncLog: [],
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

describe('knowledgeSyncCounts', () => {
  const log: KnowledgeSyncRun[] = [
    { at: 'now', outcome: 'synced' },
    { at: 'now', outcome: 'synced' },
    { at: 'now', outcome: 'unchanged' },
    { at: 'now', outcome: 'failed' },
  ]
  it('tallies syncs by outcome', () => {
    expect(knowledgeSyncCounts(log)).toEqual({ synced: 2, unchanged: 1, failed: 1 })
  })
  it('zero-fills every outcome for an empty log', () => {
    expect(knowledgeSyncCounts([])).toEqual({ synced: 0, unchanged: 0, failed: 0 })
  })
  it('every sample entry has documents + a consistent sync log (sample ⊆ docs count)', () => {
    for (const e of SAMPLE_ENTRIES) {
      expect(e.documents.length).toBeGreaterThan(0)
      expect(e.documents.length).toBeLessThanOrEqual(e.docs)
      const c = knowledgeSyncCounts(e.syncLog)
      expect(c.synced + c.unchanged + c.failed).toBe(e.syncLog.length)
    }
  })
})

describe('summarizeKnowledgeSources (the live DEPTH band)', () => {
  // The live band deepens the surface's own "Sources" stat: the REAL connected accounts (listConnectedAccounts)
  // actually feeding this knowledge layer. Fail-soft state machine — provable here; the live render is covered
  // by verify-knowledge (liveBand). Mirrors /sources' summarizeConnectedSources + /models' summarizeModels.
  it('is loading before the RPC resolves', () => {
    expect(summarizeKnowledgeSources(null, false)).toEqual({
      headline: 'Checking sources…',
      sub: 'Reading the accounts feeding your knowledge',
      state: 'loading',
    })
  })

  it('is unavailable when the fetch threw (null after load) — never a misleading "0 sources"', () => {
    const s = summarizeKnowledgeSources(null, true)
    expect(s.state).toBe('unavailable')
    expect(s.headline).toBe('Sources unavailable')
  })

  it('is empty when loaded with zero connected accounts', () => {
    const s = summarizeKnowledgeSources([], true)
    expect(s.state).toBe('empty')
    expect(s.headline).toBe('No live sources yet')
    expect(s.sub).toBe('Connect a source to start syncing knowledge')
  })

  it('shows the real count + joined labels when connected', () => {
    const s = summarizeKnowledgeSources([{ label: 'GitHub' }, { label: 'Notion' }], true)
    expect(s.state).toBe('connected')
    expect(s.headline).toBe('2 sources syncing')
    expect(s.sub).toBe('GitHub · Notion')
  })

  it('singularizes the noun for exactly one source', () => {
    expect(summarizeKnowledgeSources([{ label: 'GitHub' }], true).headline).toBe('1 source syncing')
  })

  it('caps the shown labels at 4 and counts the rest as "+N more"', () => {
    const s = summarizeKnowledgeSources(
      [{ label: 'A' }, { label: 'B' }, { label: 'C' }, { label: 'D' }, { label: 'E' }, { label: 'F' }],
      true,
    )
    expect(s.headline).toBe('6 sources syncing')
    expect(s.sub).toBe('A · B · C · D +2 more')
  })

  it('falls back gracefully when connected accounts have blank labels', () => {
    const s = summarizeKnowledgeSources([{ label: '' }], true)
    expect(s.state).toBe('connected')
    expect(s.sub).toBe('Feeding your knowledge layer')
  })
})
