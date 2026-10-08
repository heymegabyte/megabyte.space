import { describe, expect, it } from 'vitest'
import {
  SAMPLE_STORAGE,
  TYPES,
  TYPE_META,
  type StorageResource,
  NEAR_LIMIT_PERCENT,
  filterStorage,
  formatBytes,
  nearLimitCount,
  storageAccent,
  summarizeStorageOwners,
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

describe('storageAccent (surfaceAccent row-border)', () => {
  // The left-border that lifts a store NEAR its plan limit out of the list — keyed on the SAME 80%
  // threshold as nearLimitCount + the existing per-row warning dot, so the border and the "near limit"
  // signals can never disagree. Single-tier 'warning' (a quota caution); GRAPHICAL only (AA both themes).
  it('threshold is the shared near-limit SSOT (80%)', () => {
    expect(NEAR_LIMIT_PERCENT).toBe(80)
  })
  it('warns a store at/over the near-limit threshold', () => {
    expect(storageAccent(80)).toBe('warning')
    expect(storageAccent(83)).toBe('warning') // media-uploads
    expect(storageAccent(100)).toBe('warning')
  })
  it('a store under the threshold is quiet (none)', () => {
    expect(storageAccent(0)).toBe('none')
    expect(storageAccent(61)).toBe('none') // leads
    expect(storageAccent(79)).toBe('none')
  })
  it('agrees with nearLimitCount across the sample (every warning row ↔ one near-limit unit)', () => {
    const warnRows = SAMPLE_STORAGE.filter((r) => storageAccent(r.usagePercent) === 'warning').length
    expect(warnRows).toBe(nearLimitCount(SAMPLE_STORAGE))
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

describe('summarizeStorageOwners (DEPTH — the live "your workspaces provisioning storage" band off listGadgets)', () => {
  it('reads "loading" before the RPC resolves (never a misleading 0)', () => {
    const s = summarizeStorageOwners(null, false)
    expect(s.state).toBe('loading')
    expect(s.headline).toMatch(/checking/i)
  })
  it('reads "unavailable" when the RPC failed (null after load) — not "0 workspaces"', () => {
    const s = summarizeStorageOwners(null, true)
    expect(s.state).toBe('unavailable')
    expect(s.headline).toMatch(/unavailable/i)
  })
  it('reads "empty" when the account has no gadgets yet', () => {
    const s = summarizeStorageOwners([], true)
    expect(s.state).toBe('empty')
    expect(s.headline).toMatch(/no workspaces/i)
  })
  it('singular noun for exactly one gadget (the ba-e2e account case)', () => {
    const s = summarizeStorageOwners([{ title: 'lead-scorer' }], true)
    expect(s.state).toBe('running')
    expect(s.headline).toBe('1 workspace provisioning storage')
    expect(s.sub).toBe('lead-scorer')
  })
  it('plural noun + " · "-joined names for several gadgets', () => {
    const s = summarizeStorageOwners([{ title: 'a' }, { title: 'b' }, { title: 'c' }], true)
    expect(s.headline).toBe('3 workspaces provisioning storage')
    expect(s.sub).toBe('a · b · c')
  })
  it('shows at most 4 names then "+N more" (never an unbounded wall of titles)', () => {
    const s = summarizeStorageOwners(
      [{ title: 'a' }, { title: 'b' }, { title: 'c' }, { title: 'd' }, { title: 'e' }, { title: 'f' }], true,
    )
    expect(s.headline).toBe('6 workspaces provisioning storage')
    expect(s.sub).toBe('a · b · c · d +2 more')
  })
  it('falls back to a generic sub when every title is blank (never an empty line)', () => {
    const s = summarizeStorageOwners([{ title: '' }, { title: '' }], true)
    expect(s.state).toBe('running')
    expect(s.headline).toBe('2 workspaces provisioning storage')
    expect(s.sub).toBe('Your workspaces, each with durable data')
  })
})
