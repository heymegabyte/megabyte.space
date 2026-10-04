// fire-109: locks the BOUNDS on the per-user Pulse opportunity stores. These helpers guard
// client-supplied ids (dismiss/snooze take an id from the browser), so the caps here are a security
// boundary — tested deterministically (pure functions, no DO).
import { describe, expect, it } from 'vitest'
import {
  MAX_OPPORTUNITY_ID_LEN,
  MAX_STORED_OPPORTUNITIES,
  isStorableOpportunityId,
  addDismissed,
  removeDismissed,
  addSnooze,
  removeSnooze,
  pruneSnoozes,
} from '../src/opportunityStore.js'

describe('isStorableOpportunityId — bounds + validates client input', () => {
  it('accepts a normal short slug', () => {
    expect(isStorableOpportunityId('unlock-models')).toBe(true)
  })
  it('rejects empty, over-long, and non-string ids', () => {
    expect(isStorableOpportunityId('')).toBe(false)
    expect(isStorableOpportunityId('x'.repeat(MAX_OPPORTUNITY_ID_LEN + 1))).toBe(false)
    expect(isStorableOpportunityId('x'.repeat(MAX_OPPORTUNITY_ID_LEN))).toBe(true) // exactly at cap is OK
    expect(isStorableOpportunityId(42 as unknown)).toBe(false)
    expect(isStorableOpportunityId(null as unknown)).toBe(false)
  })
})

describe('addDismissed — most-recent-first, deduped, capped', () => {
  it('prepends and dedupes (re-dismissing moves to front, never grows)', () => {
    expect(addDismissed(['a', 'b'], 'c')).toEqual(['c', 'a', 'b'])
    expect(addDismissed(['a', 'b', 'c'], 'b')).toEqual(['b', 'a', 'c']) // moved to front, length unchanged
  })
  it('caps at MAX_STORED_OPPORTUNITIES, keeping the most-recent', () => {
    const many = Array.from({ length: MAX_STORED_OPPORTUNITIES + 50 }, (_, i) => `id-${i}`)
    const result = addDismissed(many, 'newest')
    expect(result.length).toBe(MAX_STORED_OPPORTUNITIES)
    expect(result[0]).toBe('newest') // most-recent kept at front
    expect(result).not.toContain(`id-${MAX_STORED_OPPORTUNITIES + 49}`) // oldest trimmed
  })
  it('removeDismissed drops the id', () => {
    expect(removeDismissed(['a', 'b', 'c'], 'b')).toEqual(['a', 'c'])
  })
})

describe('addSnooze — dedupe-to-recent, capped', () => {
  it('sets an until and re-dismissing moves the id to most-recent (no duplicate key)', () => {
    const r = addSnooze({ a: 1, b: 2 }, 'a', 99)
    expect(r).toEqual({ b: 2, a: 99 }) // a moved to last (most-recent), value updated
    expect(Object.keys(r).length).toBe(2)
  })
  it('caps at MAX_STORED_OPPORTUNITIES, dropping the oldest-inserted', () => {
    const current: Record<string, number> = {}
    for (let i = 0; i < MAX_STORED_OPPORTUNITIES + 30; i++) current[`id-${i}`] = 1000 + i
    const r = addSnooze(current, 'newest', 9999)
    expect(Object.keys(r).length).toBe(MAX_STORED_OPPORTUNITIES)
    expect(r['newest']).toBe(9999) // most-recent kept
    expect(r['id-0']).toBeUndefined() // oldest trimmed
  })
  it('removeSnooze drops the id', () => {
    expect(removeSnooze({ a: 1, b: 2 }, 'a')).toEqual({ b: 2 })
  })
})

describe('pruneSnoozes — drops expired', () => {
  it('keeps only snoozes whose until is strictly in the future', () => {
    expect(pruneSnoozes({ a: 100, b: 200, c: 50 }, 100)).toEqual({ b: 200 })
  })
  it('empty when all expired', () => {
    expect(pruneSnoozes({ a: 1, b: 2 }, 100)).toEqual({})
  })
})
