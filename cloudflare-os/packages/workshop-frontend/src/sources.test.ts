import { describe, expect, it } from 'vitest'
import {
  KINDS,
  SAMPLE_SOURCES,
  type Source,
  type SyncRun,
  applySyncNow,
  filterSources,
  fmtCount,
  kindCounts,
  statusCounts,
  summarizeConnectedSources,
  syncOutcomeCounts,
  totalRecords,
} from './sources'

/**
 * Sources pure helpers — the derived logic behind the sync-connector demo. Extracted + unit-tested per the
 * "pure-logic unit test beats mutable-account verify" lesson: the counts, filtering, the record total and
 * the sync-now action are deterministic + provable here; the live surface is covered by verify-sources.
 */

const mk = (over: Partial<Source>): Source => ({
  id: 'x',
  name: 'Source',
  kind: 'docs',
  status: 'healthy',
  records: 100,
  lastSync: '1h ago',
  frequency: 'Hourly',
  syncLog: [],
  ...over,
})

describe('kindCounts', () => {
  it('counts every source by kind', () => {
    expect(kindCounts(SAMPLE_SOURCES)).toEqual({ docs: 4, code: 1, support: 1, analytics: 1, crawl: 1 })
  })
  it('zero-fills every kind for an empty list', () => {
    const c = kindCounts([])
    for (const k of KINDS) expect(c[k]).toBe(0)
  })
})

describe('statusCounts', () => {
  it('counts healthy / syncing / degraded / failed', () => {
    expect(statusCounts(SAMPLE_SOURCES)).toEqual({ healthy: 5, syncing: 1, degraded: 1, failed: 1 })
  })
})

describe('filterSources', () => {
  it("returns everything for 'all' + empty query", () => {
    expect(filterSources(SAMPLE_SOURCES, 'all', '')).toHaveLength(SAMPLE_SOURCES.length)
  })
  it('narrows to a single kind', () => {
    const docs = filterSources(SAMPLE_SOURCES, 'docs', '')
    expect(docs).toHaveLength(4)
    expect(docs.every((s) => s.kind === 'docs')).toBe(true)
  })
  it('matches name / kind, case-insensitively', () => {
    expect(filterSources(SAMPLE_SOURCES, 'all', 'POSTHOG').map((s) => s.id)).toEqual(['src5'])
    expect(filterSources(SAMPLE_SOURCES, 'all', 'notion').map((s) => s.id)).toEqual(['src1'])
  })
  it('intersects kind + query', () => {
    expect(filterSources(SAMPLE_SOURCES, 'docs', 'slack').map((s) => s.id)).toEqual(['src7'])
    expect(filterSources(SAMPLE_SOURCES, 'code', 'slack')).toHaveLength(0)
  })
  it('preserves order', () => {
    expect(filterSources(SAMPLE_SOURCES, 'all', '').map((s) => s.id)).toEqual(SAMPLE_SOURCES.map((s) => s.id))
  })
})

describe('totalRecords', () => {
  it('sums records across sources', () => {
    expect(totalRecords(SAMPLE_SOURCES)).toBe(19350)
  })
})

describe('applySyncNow', () => {
  it('moves a non-syncing source into syncing + resets lastSync', () => {
    const next = applySyncNow(SAMPLE_SOURCES, ['src1']) // healthy
    const src1 = next.find((s) => s.id === 'src1')!
    expect(src1.status).toBe('syncing')
    expect(src1.lastSync).toBe('just now')
    expect(statusCounts(next).syncing).toBe(statusCounts(SAMPLE_SOURCES).syncing + 1)
  })
  it('re-syncs a failed source too', () => {
    const next = applySyncNow(SAMPLE_SOURCES, ['src7']) // failed
    expect(next.find((s) => s.id === 'src7')!.status).toBe('syncing')
  })
  it('never touches an already-syncing source', () => {
    const next = applySyncNow(SAMPLE_SOURCES, ['src6']) // syncing
    expect(next).toEqual(SAMPLE_SOURCES)
  })
  it('syncs only the non-syncing one when both are targeted', () => {
    const sources = [mk({ id: 'a', status: 'healthy' }), mk({ id: 'b', status: 'syncing' })]
    const next = applySyncNow(sources, ['a', 'b'])
    expect(next.find((s) => s.id === 'a')!.status).toBe('syncing')
    expect(next.find((s) => s.id === 'b')!.lastSync).toBe('1h ago') // untouched
  })
  it('is a no-op for an empty id list', () => {
    expect(applySyncNow(SAMPLE_SOURCES, [])).toEqual(SAMPLE_SOURCES)
  })
})

describe('fmtCount', () => {
  it('formats thousands vs small counts', () => {
    expect(fmtCount(760)).toBe('760')
    expect(fmtCount(19350)).toBe('19.4k')
  })
})

describe('syncOutcomeCounts', () => {
  const log: SyncRun[] = [
    { startedAgo: 'now', outcome: 'ok', records: 1 },
    { startedAgo: 'now', outcome: 'ok', records: 2 },
    { startedAgo: 'now', outcome: 'partial', records: 3 },
    { startedAgo: 'now', outcome: 'failed', records: 0 },
  ]
  it('tallies sync runs by outcome', () => {
    expect(syncOutcomeCounts(log)).toEqual({ ok: 2, partial: 1, failed: 1 })
  })
  it('zero-fills every outcome for an empty log', () => {
    expect(syncOutcomeCounts([])).toEqual({ ok: 0, partial: 0, failed: 0 })
  })
  it('every sample source carries a non-empty sync log consistent with its counts', () => {
    for (const s of SAMPLE_SOURCES) {
      expect(s.syncLog.length).toBeGreaterThan(0)
      const c = syncOutcomeCounts(s.syncLog)
      expect(c.ok + c.partial + c.failed).toBe(s.syncLog.length)
    }
  })
})

describe('summarizeConnectedSources (the live DEPTH band)', () => {
  it('is loading before the RPC resolves', () => {
    expect(summarizeConnectedSources(null, false)).toEqual({ headline: 'Loading…', sub: 'Reading your connected accounts', state: 'loading' })
  })
  it('is unavailable when the RPC failed (null, loaded)', () => {
    expect(summarizeConnectedSources(null, true).state).toBe('unavailable')
  })
  it('is empty when no accounts are connected', () => {
    const s = summarizeConnectedSources([], true)
    expect(s.state).toBe('empty')
    expect(s.headline).toBe('No live sources yet')
  })
  it('counts + lists the connected accounts', () => {
    const s = summarizeConnectedSources([{ label: 'GitHub' }, { label: 'Google' }], true)
    expect(s.state).toBe('connected')
    expect(s.headline).toBe('2 connected')
    expect(s.sub).toBe('GitHub · Google')
  })
  it('caps the shown labels at 4 with a "+N more" suffix', () => {
    const accounts = ['A', 'B', 'C', 'D', 'E', 'F'].map((label) => ({ label }))
    const s = summarizeConnectedSources(accounts, true)
    expect(s.headline).toBe('6 connected')
    expect(s.sub).toBe('A · B · C · D +2 more')
  })
})
