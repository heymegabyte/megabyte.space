import { describe, expect, it } from 'vitest'
import {
  SAMPLE_ANSWERS,
  SAMPLE_INDEXES,
  STATUS_META,
  answerFor,
  filterIndexes,
  ragAccent,
  readyCount,
  statusCounts,
  totalDocuments,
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

describe('SAMPLE data integrity', () => {
  it('ships a rich, multi-status demo index set', () => {
    expect(SAMPLE_INDEXES.length).toBeGreaterThanOrEqual(5)
    const statuses = new Set(SAMPLE_INDEXES.map((i) => i.status))
    expect(statuses.has('ready')).toBe(true)
    expect(statuses.has('indexing')).toBe(true)
    expect(statuses.has('error')).toBe(true)
  })
  it('every sample answer cites at least one real indexed source', () => {
    for (const a of SAMPLE_ANSWERS) {
      expect(a.citations.length).toBeGreaterThan(0)
      for (const c of a.citations) {
        expect(SAMPLE_INDEXES.some((i) => i.id === c.indexId)).toBe(true)
      }
    }
  })
})
