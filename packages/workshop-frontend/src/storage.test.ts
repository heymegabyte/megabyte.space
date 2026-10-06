import { describe, expect, it } from 'vitest'
import {
  SAMPLE_STORAGE,
  TYPES,
  TYPE_META,
  type StorageResource,
  filterStorage,
  formatBytes,
  nearLimitCount,
  totalSize,
  typeCounts,
} from './storage'

/**
 * Storage pure helpers — the derived logic behind the /storage demo surface. Extracted + unit-tested
 * per the "pure-logic unit test beats mutable-account verify" lesson: byte formatting, counts, totals
 * and filtering are deterministic + provable here; the live surface is covered by verify-storage.
 */

const mk = (type: StorageResource['type'], name: string, sizeBytes = 0, usagePercent = 0, gadget = 'g'): StorageResource => ({
  id: Math.random().toString(36).slice(2),
  name,
  type,
  sizeBytes,
  items: 1,
  gadget,
  region: 'auto',
  usagePercent,
  created: 't',
})

describe('formatBytes', () => {
  it('formats across units (1024-based)', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(18_400)).toBe('18.0 KB')
    expect(formatBytes(2_310_000)).toBe('2.2 MB')
    expect(formatBytes(4_820_000_000)).toBe('4.5 GB')
  })
  it('rounds (no decimal) at >=100 of a unit', () => {
    expect(formatBytes(611_000_000)).toBe('583 MB')
  })
})

describe('typeCounts', () => {
  it('counts stores by type', () => {
    const r = [mk('d1', 'a'), mk('d1', 'b'), mk('kv', 'c'), mk('r2', 'd')]
    expect(typeCounts(r)).toEqual({ d1: 2, kv: 1, r2: 1 })
  })
})

describe('totalSize', () => {
  it('sums bytes across stores', () => {
    expect(totalSize([mk('d1', 'a', 1000), mk('kv', 'b', 24), mk('r2', 'c', 500)])).toBe(1524)
  })
})

describe('nearLimitCount', () => {
  it('counts stores at/over 80% usage by default', () => {
    expect(nearLimitCount([mk('d1', 'a', 0, 61), mk('r2', 'b', 0, 83), mk('r2', 'c', 0, 80)])).toBe(2)
  })
  it('counts the sample stores near limit (media-uploads 83%)', () => {
    expect(nearLimitCount(SAMPLE_STORAGE)).toBe(1)
  })
})

describe('filterStorage', () => {
  const r = [
    mk('d1', 'leads', 0, 61, 'Lead Scorer'),
    mk('kv', 'session-cache', 0, 12, 'Inbox Agent'),
    mk('r2', 'media-uploads', 0, 83, 'Media Orchestrator'),
    mk('d1', 'booking-db', 0, 9, 'Booking Agent'),
  ]
  it("type 'all' + empty query returns everything, order preserved", () => {
    expect(filterStorage(r, 'all', '')).toHaveLength(4)
    expect(filterStorage(r, 'all', '')[0].name).toBe('leads')
  })
  it('filters by exact type', () => {
    expect(filterStorage(r, 'd1', '')).toHaveLength(2)
    expect(filterStorage(r, 'r2', '').map((x) => x.name)).toEqual(['media-uploads'])
  })
  it('query matches name + gadget case-insensitively', () => {
    expect(filterStorage(r, 'all', 'MEDIA')).toHaveLength(1)
    expect(filterStorage(r, 'all', 'agent').map((x) => x.name)).toEqual(['session-cache', 'booking-db'])
  })
  it('combines type + query (AND)', () => {
    expect(filterStorage(r, 'd1', 'leads')).toHaveLength(1)
    expect(filterStorage(r, 'kv', 'media')).toHaveLength(0)
  })
})

describe('metadata', () => {
  it('has a bg-kumo dot + label + itemLabel for every type', () => {
    for (const t of TYPES) {
      expect(TYPE_META[t].dot).toMatch(/^bg-kumo-/)
      expect(TYPE_META[t].label.length).toBeGreaterThan(0)
      expect(TYPE_META[t].itemLabel.length).toBeGreaterThan(0)
    }
  })
  it('SAMPLE_STORAGE covers every type', () => {
    const c = typeCounts(SAMPLE_STORAGE)
    for (const t of TYPES) expect(c[t]).toBeGreaterThan(0)
  })
})
