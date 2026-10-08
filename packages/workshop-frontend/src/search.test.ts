import { describe, expect, it } from 'vitest'
import {
  MAX_QUERY_LENGTH,
  MAX_TOKENS,
  RESULT_TYPES,
  SAMPLE_RESULTS,
  TYPE_META,
  type SearchResult,
  scoreResult,
  searchResults,
  splitHighlight,
  tokenize,
  topMatch,
  typeCounts,
} from './search'

/**
 * Search pure helpers — the derived logic behind the /search universal-content-search surface. Extracted
 * + unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: tokenization, the
 * title-weighted AND-scoring, the rank+filter, per-type counts, the top hit and the snippet highlighter
 * are deterministic + provable here; the live surface is covered by verify-search.
 */

const mk = (
  type: SearchResult['type'],
  title: string,
  snippet = '',
  updatedMs = -60,
  source = 'Sample',
): SearchResult => ({ id: Math.random().toString(36).slice(2), type, title, snippet, source, updated: '1h ago', updatedMs })

describe('tokenize', () => {
  it('lowercases, splits on whitespace, drops empties', () => {
    expect(tokenize('  Acme   Corp  ')).toEqual(['acme', 'corp'])
  })
  it('de-dupes repeated terms', () => {
    expect(tokenize('launch LAUNCH launch')).toEqual(['launch'])
  })
  it('returns [] for empty/whitespace', () => {
    expect(tokenize('')).toEqual([])
    expect(tokenize('   ')).toEqual([])
  })
  it('bounds token count to MAX_TOKENS', () => {
    const many = Array.from({ length: 20 }, (_, i) => `t${i}`).join(' ')
    expect(tokenize(many)).toHaveLength(MAX_TOKENS)
  })
  it('bounds query length to MAX_QUERY_LENGTH before splitting', () => {
    const long = 'a'.repeat(MAX_QUERY_LENGTH + 50)
    expect(tokenize(long)[0].length).toBeLessThanOrEqual(MAX_QUERY_LENGTH)
  })
})

describe('scoreResult', () => {
  it('weights a TITLE hit above a body-only hit', () => {
    const inTitle = mk('post', 'launch day', 'nothing here')
    const inBody = mk('post', 'nothing here', 'launch day')
    expect(scoreResult(inTitle, ['launch'])).toBeGreaterThan(scoreResult(inBody, ['launch']))
  })
  it('requires EVERY term to appear (AND semantics) — a missing term → 0', () => {
    const r = mk('post', 'launch day thread', 'about the OS')
    expect(scoreResult(r, ['launch', 'os'])).toBeGreaterThan(0)
    expect(scoreResult(r, ['launch', 'missing'])).toBe(0)
  })
  it('is 0 for no terms', () => {
    expect(scoreResult(mk('post', 'anything'), [])).toBe(0)
  })
  it('matches across title + snippet + source', () => {
    const r = mk('customer', 'Acme', 'enterprise', -60, 'Customers')
    expect(scoreResult(r, ['customers'])).toBeGreaterThan(0)
  })
})

describe('searchResults', () => {
  const rs = [
    mk('customer', 'Acme Corporation', 'enterprise plan', -120),
    mk('form', 'Acme demo request', 'lead from acme.com', -35),
    mk('post', 'Launch thread', 'shipped the OS', -5),
    mk('task', 'Review for Acme', 'security', -30),
  ]
  it('empty query → every (type-filtered) row by recency (most recent first)', () => {
    const out = searchResults(rs, 'all', '')
    expect(out).toHaveLength(4)
    expect(out[0].title).toBe('Launch thread') // updatedMs -5 is the most recent
    expect(out[3].title).toBe('Acme Corporation') // -120 is the oldest
  })
  it('query → only scoring rows, ranked by relevance', () => {
    const out = searchResults(rs, 'all', 'acme')
    expect(out.map((r) => r.title)).not.toContain('Launch thread') // no "acme" anywhere
    expect(out).toHaveLength(3)
    // The title-hit rows (Acme Corporation, Acme demo request, Review for Acme) all outrank a non-match.
    expect(out.every((r) => /acme/i.test(`${r.title} ${r.snippet}`))).toBe(true)
  })
  it('filters by type then searches', () => {
    expect(searchResults(rs, 'customer', '')).toHaveLength(1)
    expect(searchResults(rs, 'form', 'acme')).toHaveLength(1)
    expect(searchResults(rs, 'post', 'acme')).toHaveLength(0)
  })
  it('does not mutate the input array', () => {
    const copy = [...rs]
    searchResults(rs, 'all', 'acme')
    expect(rs).toEqual(copy)
  })
  it('SAMPLE_RESULTS: "acme" matches across customer + form + task', () => {
    const out = searchResults(SAMPLE_RESULTS, 'all', 'acme')
    expect(out.length).toBeGreaterThanOrEqual(3)
    expect(new Set(out.map((r) => r.type)).size).toBeGreaterThanOrEqual(2)
  })
})

describe('typeCounts', () => {
  it('counts per type', () => {
    const c = typeCounts(SAMPLE_RESULTS)
    for (const t of RESULT_TYPES) expect(c[t]).toBeGreaterThan(0)
    expect(Object.values(c).reduce((a, b) => a + b, 0)).toBe(SAMPLE_RESULTS.length)
  })
})

describe('topMatch', () => {
  it('returns the #1 hit title for a query', () => {
    expect(topMatch(SAMPLE_RESULTS, 'all', 'starlight')).toBe('Starlight Dental')
  })
  it("returns '—' when nothing matches", () => {
    expect(topMatch(SAMPLE_RESULTS, 'all', 'zzzznope')).toBe('—')
  })
})

describe('splitHighlight', () => {
  it('marks matching spans case-insensitively, order preserved', () => {
    const segs = splitHighlight('Launch the launch', ['launch'])
    expect(segs.filter((s) => s.match).length).toBe(2)
    expect(segs.map((s) => s.text).join('')).toBe('Launch the launch')
  })
  it('returns the whole string unmarked when there are no terms', () => {
    expect(splitHighlight('hello', [])).toEqual([{ text: 'hello', match: false }])
  })
  it('longest term wins over a shorter overlapping one', () => {
    const segs = splitHighlight('launcher', ['la', 'launch'])
    const marked = segs.find((s) => s.match)
    expect(marked?.text).toBe('launch')
  })
})

describe('metadata', () => {
  it('has a label + graphical dot + owning route for every type', () => {
    expect(RESULT_TYPES.length).toBeGreaterThanOrEqual(5)
    for (const t of RESULT_TYPES) {
      expect(TYPE_META[t].label.length).toBeGreaterThan(0)
      expect(TYPE_META[t].dot).toMatch(/^bg-/)
      expect(TYPE_META[t].to).toMatch(/^\//)
    }
  })
  it('SAMPLE_RESULTS covers every type', () => {
    const present = new Set(SAMPLE_RESULTS.map((r) => r.type))
    for (const t of RESULT_TYPES) expect(present.has(t)).toBe(true)
  })
})
