import { describe, expect, it } from 'vitest'
import {
  SAMPLE_NAMESPACES,
  STATUSES,
  STATUS_META,
  type DoInstance,
  type DoNamespace,
  applyWake,
  filterNamespaces,
  statusCounts,
  totalInstances,
  totalRequests,
  totalStorage,
} from './durableObjects'

/**
 * Durable Objects pure helpers — the derived logic behind the /durable-objects demo surface. Extracted
 * + unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: counts, totals and
 * filtering are deterministic + provable here; the live surface is covered by verify-durable-objects.
 * (formatBytes is re-exported from storage + already tested in storage.test.ts.)
 */

const mk = (status: DoNamespace['status'], className: string, gadget = 'g', instanceCount = 0, storageBytes = 0, requests24h = 0): DoNamespace => ({
  id: Math.random().toString(36).slice(2),
  className,
  gadget,
  status,
  instanceCount,
  storageBytes,
  requests24h,
  instances: [],
})

const mkInst = (id: string, status: DoInstance['status'], lastActive = '1h ago'): DoInstance => ({
  id,
  status,
  storageBytes: 1000,
  requests24h: 0,
  location: 'IAD',
  lastActive,
})
const nsWith = (insts: DoInstance[]): DoNamespace => ({ ...mk('active', 'X'), instances: insts })

describe('applyWake', () => {
  it('wakes a hibernated instance → active + lastActive "just now"', () => {
    const out = applyWake([nsWith([mkInst('a', 'hibernated')])], ['a'])
    expect(out[0].instances[0].status).toBe('active')
    expect(out[0].instances[0].lastActive).toBe('just now')
  })
  it('never touches a non-hibernated instance (active/idle left as-is)', () => {
    const out = applyWake([nsWith([mkInst('b', 'active', '2m ago'), mkInst('c', 'idle', '5m ago')])], ['b', 'c'])
    expect(out[0].instances.map((i) => i.lastActive)).toEqual(['2m ago', '5m ago'])
  })
  it('only wakes the targeted hibernated instance', () => {
    const out = applyWake([nsWith([mkInst('x', 'hibernated'), mkInst('y', 'hibernated')])], ['x'])
    expect(out[0].instances.find((i) => i.id === 'x')!.status).toBe('active')
    expect(out[0].instances.find((i) => i.id === 'y')!.status).toBe('hibernated')
  })
  it('wakes across the sample set (the ChatRoom old thread)', () => {
    const out = applyWake(SAMPLE_NAMESPACES, ['room:old-thread-882'])
    expect(out[0].instances.find((i) => i.id === 'room:old-thread-882')!.status).toBe('active')
  })
  it('is a no-op for an empty id list', () => {
    expect(applyWake(SAMPLE_NAMESPACES, [])).toEqual(SAMPLE_NAMESPACES)
  })
})

describe('statusCounts', () => {
  it('counts namespaces by status', () => {
    const n = [mk('active', 'A'), mk('active', 'B'), mk('idle', 'C'), mk('hibernated', 'D')]
    expect(statusCounts(n)).toEqual({ active: 2, idle: 1, hibernated: 1 })
  })
})

describe('totals', () => {
  const n = [mk('active', 'A', 'g', 1284, 1000, 100), mk('idle', 'B', 'g', 6, 24, 10)]
  it('totalInstances sums instanceCount', () => expect(totalInstances(n)).toBe(1290))
  it('totalStorage sums bytes', () => expect(totalStorage(n)).toBe(1024))
  it('totalRequests sums 24h requests', () => expect(totalRequests(n)).toBe(110))
})

describe('filterNamespaces', () => {
  const n = [
    mk('active', 'ChatRoom', 'Inbox Agent'),
    mk('active', 'RateLimiter', 'Router'),
    mk('idle', 'CounterDO', 'Click Counter'),
    mk('hibernated', 'GameLobby', 'Booking Agent'),
  ]
  it("status 'all' + empty query returns everything, order preserved", () => {
    expect(filterNamespaces(n, 'all', '')).toHaveLength(4)
    expect(filterNamespaces(n, 'all', '')[0].className).toBe('ChatRoom')
  })
  it('filters by exact status', () => {
    expect(filterNamespaces(n, 'active', '')).toHaveLength(2)
    expect(filterNamespaces(n, 'hibernated', '').map((x) => x.className)).toEqual(['GameLobby'])
  })
  it('query matches className + gadget case-insensitively', () => {
    expect(filterNamespaces(n, 'all', 'ROOM')).toHaveLength(1)
    expect(filterNamespaces(n, 'all', 'agent').map((x) => x.className)).toEqual(['ChatRoom', 'GameLobby'])
  })
  it('combines status + query (AND)', () => {
    expect(filterNamespaces(n, 'active', 'chat')).toHaveLength(1)
    expect(filterNamespaces(n, 'idle', 'room')).toHaveLength(0)
  })
})

describe('metadata', () => {
  it('has a bg-kumo dot + label for every status, ranked ascending', () => {
    expect(STATUSES.map((s) => STATUS_META[s].rank)).toEqual([0, 1, 2])
    for (const s of STATUSES) expect(STATUS_META[s].dot).toMatch(/^bg-kumo-/)
  })
  it('SAMPLE_NAMESPACES covers every status + every namespace has sample instances', () => {
    const c = statusCounts(SAMPLE_NAMESPACES)
    for (const s of STATUSES) expect(c[s]).toBeGreaterThan(0)
    for (const n of SAMPLE_NAMESPACES) expect(n.instances.length).toBeGreaterThan(0)
  })
})
