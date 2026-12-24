import { describe, expect, it } from 'vitest'
import {
  METRICS,
  METRIC_META,
  SAMPLE_INDEXES,
  type VectorIndex,
  filterIndexes,
  metricCounts,
  topMatches,
  totalQueries,
  totalSize,
  totalVectors,
} from './vectorize'

/**
 * Vectorize pure helpers — the derived logic behind the /vectorize demo surface. Extracted +
 * unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: totals, metric
 * counts, match-sorting and filtering are deterministic + provable here; the live surface is covered
 * by verify-vectorize. (formatBytes is re-exported from storage + already tested in storage.test.ts.)
 */

const mk = (metric: VectorIndex['metric'], name: string, vectors = 0, queries24h = 0, sizeBytes = 0, gadget = 'g', matches: VectorIndex['matches'] = []): VectorIndex => ({
  id: Math.random().toString(36).slice(2),
  name,
  dimensions: 768,
  metric,
  vectors,
  sizeBytes,
  gadget,
  queries24h,
  query: 'q',
  matches,
})

describe('totals', () => {
  const idx = [mk('cosine', 'a', 100, 10, 1000), mk('dot', 'b', 23, 5, 24)]
  it('totalVectors sums', () => expect(totalVectors(idx)).toBe(123))
  it('totalQueries sums', () => expect(totalQueries(idx)).toBe(15))
  it('totalSize sums', () => expect(totalSize(idx)).toBe(1024))
})

describe('metricCounts', () => {
  it('counts indexes by distance metric', () => {
    const idx = [mk('cosine', 'a'), mk('cosine', 'b'), mk('dot', 'c'), mk('euclidean', 'd')]
    expect(metricCounts(idx)).toEqual({ cosine: 2, euclidean: 1, dot: 1 })
  })
})

describe('topMatches', () => {
  it('sorts matches by score descending (without mutating)', () => {
    const idx = mk('cosine', 'a', 0, 0, 0, 'g', [
      { id: '1', text: 'low', score: 0.4 },
      { id: '2', text: 'high', score: 0.9 },
      { id: '3', text: 'mid', score: 0.7 },
    ])
    expect(topMatches(idx).map((m) => m.text)).toEqual(['high', 'mid', 'low'])
    // original order preserved (no mutation)
    expect(idx.matches.map((m) => m.text)).toEqual(['low', 'high', 'mid'])
  })
})

describe('filterIndexes', () => {
  const idx = [
    mk('cosine', 'docs-embeddings', 0, 0, 0, 'Knowledge Agent'),
    mk('cosine', 'support-tickets', 0, 0, 0, 'Inbox Agent'),
    mk('dot', 'product-catalog', 0, 0, 0, 'Lead Scorer'),
    mk('euclidean', 'face-dedup', 0, 0, 0, 'Media Orchestrator'),
  ]
  it("metric 'all' + empty query returns everything, order preserved", () => {
    expect(filterIndexes(idx, 'all', '')).toHaveLength(4)
    expect(filterIndexes(idx, 'all', '')[0].name).toBe('docs-embeddings')
  })
  it('filters by exact metric', () => {
    expect(filterIndexes(idx, 'cosine', '')).toHaveLength(2)
    expect(filterIndexes(idx, 'dot', '').map((x) => x.name)).toEqual(['product-catalog'])
  })
  it('query matches name + gadget case-insensitively', () => {
    expect(filterIndexes(idx, 'all', 'AGENT').map((x) => x.name)).toEqual(['docs-embeddings', 'support-tickets'])
    expect(filterIndexes(idx, 'all', 'catalog')).toHaveLength(1)
  })
  it('combines metric + query (AND)', () => {
    expect(filterIndexes(idx, 'cosine', 'docs')).toHaveLength(1)
    expect(filterIndexes(idx, 'dot', 'face')).toHaveLength(0)
  })
})

describe('metadata', () => {
  it('has a bg-kumo dot + label for every metric', () => {
    for (const m of METRICS) {
      expect(METRIC_META[m].dot).toMatch(/^bg-kumo-/)
      expect(METRIC_META[m].label.length).toBeGreaterThan(0)
    }
  })
  it('SAMPLE_INDEXES spans metrics + every index has matches', () => {
    const c = metricCounts(SAMPLE_INDEXES)
    expect(METRICS.filter((m) => c[m] > 0).length).toBeGreaterThanOrEqual(3)
    for (const i of SAMPLE_INDEXES) expect(i.matches.length).toBeGreaterThan(0)
  })
})
