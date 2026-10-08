import { describe, expect, it } from 'vitest'
import {
  SAMPLE_ANSWERS,
  SAMPLE_INDEXES,
  STATUS_META,
  answerFor,
  documentShares,
  filterIndexes,
  presentSourceKinds,
  ragAccent,
  readyCount,
  readyPct,
  relevancePct,
  sortedCitations,
  sourceKindCounts,
  statusComposition,
  statusCounts,
  totalDocuments,
  type Citation,
  type RagIndex,
} from './autorag'

// A tiny deterministic fixture so the assertions don't track the richer SAMPLE set.
const fixture: RagIndex[] = [
  { id: 'a', name: 'Docs', sourceKind: 'r2', source: 'r2://docs', status: 'ready', documents: 120, embedModel: '@cf/baai/bge-m3', lastSynced: '5m ago', lastSyncedMs: -5 },
  { id: 'b', name: 'Site', sourceKind: 'website', source: 'megabyte.space', status: 'indexing', documents: 40, embedModel: '@cf/baai/bge-m3', lastSynced: 'now', lastSyncedMs: 0 },
  { id: 'c', name: 'Tickets', sourceKind: 'd1', source: 'd1://support', status: 'error', documents: 0, embedModel: '@cf/baai/bge-m3', lastSynced: '2h ago', lastSyncedMs: -120 },
  { id: 'd', name: 'Handbook', sourceKind: 'knowledge', source: 'knowledge://wiki', status: 'ready', documents: 80, embedModel: '@cf/baai/bge-m3', lastSynced: '1d ago', lastSyncedMs: -1440 },
]

describe('statusCounts', () => {
  it('counts each status', () => {
    expect(statusCounts(fixture)).toEqual({ ready: 2, indexing: 1, error: 1 })
  })
  it('is all-zero for an empty list', () => {
    expect(statusCounts([])).toEqual({ ready: 0, indexing: 0, error: 0 })
  })
})

describe('filterIndexes', () => {
  it("returns everything for status 'all' + empty query", () => {
    expect(filterIndexes(fixture, 'all', '')).toHaveLength(4)
  })
  it('scopes by status', () => {
    expect(filterIndexes(fixture, 'ready', '').map((i) => i.id)).toEqual(['a', 'd'])
    expect(filterIndexes(fixture, 'error', '').map((i) => i.id)).toEqual(['c'])
  })
  it('matches the query over name AND source, case-insensitively', () => {
    expect(filterIndexes(fixture, 'all', 'docs').map((i) => i.id)).toEqual(['a'])
    expect(filterIndexes(fixture, 'all', 'SUPPORT').map((i) => i.id)).toEqual(['c']) // source match
  })
  it('intersects status and query', () => {
    // "e" is in both Tickets(error) + nothing ready → ready+query "site" is empty
    expect(filterIndexes(fixture, 'ready', 'site')).toHaveLength(0)
  })
  it('trims whitespace-only queries to the no-query path', () => {
    expect(filterIndexes(fixture, 'all', '   ')).toHaveLength(4)
  })
})

describe('totalDocuments / readyCount', () => {
  it('sums indexed documents', () => {
    expect(totalDocuments(fixture)).toBe(240)
  })
  it('counts only ready indexes', () => {
    expect(readyCount(fixture)).toBe(2)
  })
})

describe('ragAccent', () => {
  it('maps status to the shared surfaceAccent vocabulary', () => {
    expect(ragAccent('ready')).toBe('none')
    expect(ragAccent('indexing')).toBe('warning')
    expect(ragAccent('error')).toBe('danger')
  })
  it('every STATUS_META entry carries a label, dot, rank + accent', () => {
    for (const meta of Object.values(STATUS_META)) {
      expect(meta.label).toBeTruthy()
      expect(meta.dot).toMatch(/^bg-/)
      expect(typeof meta.rank).toBe('number')
      expect(['none', 'muted', 'warning', 'danger']).toContain(meta.accent)
    }
  })
})

describe('answerFor', () => {
  it('returns the matching sample answer by loose question match', () => {
    const first = SAMPLE_ANSWERS[0]
    // a substring of the real question resolves to that answer
    const needle = first.question.split(' ').slice(0, 2).join(' ')
    expect(answerFor(needle, SAMPLE_ANSWERS)?.question).toBe(first.question)
  })
  it('falls back to the first sample answer for an unknown question', () => {
    expect(answerFor('zzzz nothing matches qwerty', SAMPLE_ANSWERS)).toEqual(SAMPLE_ANSWERS[0])
  })
  it('returns null for an empty answer set', () => {
    expect(answerFor('anything', [])).toBeNull()
  })
})

describe('sortedCitations', () => {
  const mk = (id: string, score: number): Citation => ({
    indexId: id,
    title: id,
    source: `src://${id}`,
    chunk: `chunk ${id}`,
    score,
  })
  it('orders citations by relevance score descending', () => {
    const out = sortedCitations([mk('a', 0.5), mk('b', 0.9), mk('c', 0.7)])
    expect(out.map((c) => c.indexId)).toEqual(['b', 'c', 'a'])
  })
  it('is stable for equal scores (preserves input order)', () => {
    const out = sortedCitations([mk('a', 0.8), mk('b', 0.8), mk('c', 0.8)])
    expect(out.map((c) => c.indexId)).toEqual(['a', 'b', 'c'])
  })
  it('does not mutate its input', () => {
    const input = [mk('a', 0.5), mk('b', 0.9)]
    const before = input.map((c) => c.indexId)
    sortedCitations(input)
    expect(input.map((c) => c.indexId)).toEqual(before)
  })
})

describe('relevancePct', () => {
  it('renders a score as an integer percent', () => {
    expect(relevancePct(0.94)).toBe(94)
    expect(relevancePct(0.815)).toBe(82) // rounds
  })
  it('clamps out-of-range scores to 0–100', () => {
    expect(relevancePct(1.4)).toBe(100)
    expect(relevancePct(-0.2)).toBe(0)
  })
})

describe('SAMPLE data integrity', () => {
  it('ships a rich, multi-status demo index set', () => {
    expect(SAMPLE_INDEXES.length).toBeGreaterThanOrEqual(5)
    const statuses = new Set(SAMPLE_INDEXES.map((i) => i.status))
    expect(statuses.has('ready')).toBe(true)
    expect(statuses.has('indexing')).toBe(true)
    expect(statuses.has('error')).toBe(true)
  })
  it('every sample answer cites at least one real indexed source, each with a drill-in chunk + score', () => {
    for (const a of SAMPLE_ANSWERS) {
      expect(a.citations.length).toBeGreaterThan(0)
      for (const c of a.citations) {
        expect(SAMPLE_INDEXES.some((i) => i.id === c.indexId)).toBe(true)
        expect(c.chunk.length).toBeGreaterThan(20) // a real excerpt, not a stub
        expect(c.score).toBeGreaterThan(0)
        expect(c.score).toBeLessThanOrEqual(1)
      }
    }
  })
})

// ── fire-268: stat-card micro-viz derivations (the Beautify-10x pass filling the sparse stat cards) ──

describe('sourceKindCounts / presentSourceKinds', () => {
  it('counts indexes per source kind', () => {
    expect(sourceKindCounts(fixture)).toEqual({ r2: 1, website: 1, d1: 1, knowledge: 1 })
  })
  it('is all-zero for an empty list', () => {
    expect(sourceKindCounts([])).toEqual({ r2: 0, website: 0, d1: 0, knowledge: 0 })
  })
  it('lists only the kinds actually present, in SOURCE_META order', () => {
    expect(presentSourceKinds(fixture)).toEqual(['r2', 'website', 'd1', 'knowledge'])
    // drop a kind → it disappears from the legend; order of the rest is preserved
    expect(presentSourceKinds(fixture.filter((i) => i.sourceKind !== 'website'))).toEqual(['r2', 'd1', 'knowledge'])
  })
  it('is empty for an empty list', () => {
    expect(presentSourceKinds([])).toEqual([])
  })
})

describe('readyPct', () => {
  it('is the ready share as an integer percent', () => {
    expect(readyPct(fixture)).toBe(50) // 2 of 4 ready
  })
  it('is 0 (not NaN) for an empty list', () => {
    expect(readyPct([])).toBe(0)
  })
})

describe('statusComposition', () => {
  it('returns ordered segments (RAG_STATUSES order) with count + percent share', () => {
    expect(statusComposition(fixture)).toEqual([
      { status: 'ready', count: 2, pct: 50 },
      { status: 'indexing', count: 1, pct: 25 },
      { status: 'error', count: 1, pct: 25 },
    ])
  })
  it('is all-zero (no divide-by-zero) for an empty list', () => {
    expect(statusComposition([])).toEqual([
      { status: 'ready', count: 0, pct: 0 },
      { status: 'indexing', count: 0, pct: 0 },
      { status: 'error', count: 0, pct: 0 },
    ])
  })
})

describe('documentShares', () => {
  it('ranks indexes by document count desc, dropping zero-doc indexes, with source kind + percent', () => {
    expect(documentShares(fixture)).toEqual([
      { id: 'a', sourceKind: 'r2', documents: 120, pct: 50 },
      { id: 'd', sourceKind: 'knowledge', documents: 80, pct: 33 },
      { id: 'b', sourceKind: 'website', documents: 40, pct: 17 },
    ])
  })
  it('does not mutate its input', () => {
    const before = fixture.map((i) => i.id)
    documentShares(fixture)
    expect(fixture.map((i) => i.id)).toEqual(before)
  })
  it('is empty for an empty list', () => {
    expect(documentShares([])).toEqual([])
  })
})
