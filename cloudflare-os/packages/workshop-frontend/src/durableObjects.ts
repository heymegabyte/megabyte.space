/**
 * Durable Objects data model + pure helpers (the stateful-coordination surface — a NEW Resources
 * panel, ULTIMATE-REQUIREMENTS §8 "DO SQLite per-entity"). A Durable Object is a single-threaded,
 * addressable, STATEFUL object (per-user session, per-room chat, counter, rate-limiter) with its own
 * SQLite storage; idle objects HIBERNATE (the autostop-idle lens, cf. Coder in the North Star).
 * Distinct from Compute (stateless Workers) + Storage (D1/KV/R2). The route is a thin view; the
 * derived logic (status counts, totals, filtering) is pure + unit-proven in durableObjects.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE namespaces + instances (clearly labeled "Preview · sample data"); the
 * live bridge (the DO + Workers API for instance state) is a later slice.
 */
import { formatBytes } from './storage'

export { formatBytes }

export type DoStatus = 'active' | 'idle' | 'hibernated'

// Accent on the DOT (graphical); labels render in neutral text (AA both themes).
export const STATUS_META: Record<DoStatus, { label: string; dot: string; rank: number }> = {
  active: { label: 'Active', dot: 'bg-kumo-success', rank: 0 },
  idle: { label: 'Idle', dot: 'bg-kumo-warning', rank: 1 },
  hibernated: { label: 'Hibernated', dot: 'bg-kumo-inactive', rank: 2 },
}

export const STATUSES: DoStatus[] = ['active', 'idle', 'hibernated']

export type DoInstance = {
  id: string
  status: DoStatus
  storageBytes: number
  requests24h: number
  location: string // the colo it's pinned to
  lastActive: string // relative, e.g. "2m ago" (hibernated instances are long-idle)
}

export type DoNamespace = {
  id: string
  className: string // the DO class
  gadget: string
  status: DoStatus // the namespace's dominant status
  instanceCount: number
  storageBytes: number
  requests24h: number
  instances: DoInstance[] // a sample of instanceCount
}

/** Count namespaces by status (for the stat strip + per-status filter counts). Pure. */
export function statusCounts(namespaces: DoNamespace[]): Record<DoStatus, number> {
  const counts: Record<DoStatus, number> = { active: 0, idle: 0, hibernated: 0 }
  for (const n of namespaces) counts[n.status]++
  return counts
}

/** Total live instances across all namespaces. Pure. */
export function totalInstances(namespaces: DoNamespace[]): number {
  return namespaces.reduce((n, ns) => n + ns.instanceCount, 0)
}

/** Total on-disk storage across all namespaces (bytes). Pure. */
export function totalStorage(namespaces: DoNamespace[]): number {
  return namespaces.reduce((n, ns) => n + ns.storageBytes, 0)
}

/** Total 24h requests across all namespaces. Pure. */
export function totalRequests(namespaces: DoNamespace[]): number {
  return namespaces.reduce((n, ns) => n + ns.requests24h, 0)
}

/**
 * Filter by status ('all' = no status filter) + a free-text query (case-insensitive substring over
 * className + gadget). Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterNamespaces(namespaces: DoNamespace[], status: DoStatus | 'all', query: string): DoNamespace[] {
  const q = query.trim().toLowerCase()
  return namespaces.filter((n) => {
    if (status !== 'all' && n.status !== status) return false
    if (!q) return true
    return `${n.className} ${n.gadget}`.toLowerCase().includes(q)
  })
}

/**
 * Wake hibernated instances by id: a HIBERNATED instance whose id is in `ids` transitions to 'active'
 * (lastActive → 'just now'); non-hibernated or non-targeted instances are untouched. Pure — the per-
 * instance Wake button runs through this (mirrors sandboxes' applyKill). Returns new namespaces.
 */
export function applyWake(namespaces: DoNamespace[], ids: string[]): DoNamespace[] {
  const wake = new Set(ids)
  return namespaces.map((ns) => ({
    ...ns,
    instances: ns.instances.map((inst) =>
      wake.has(inst.id) && inst.status === 'hibernated'
        ? { ...inst, status: 'active' as DoStatus, lastActive: 'just now' }
        : inst,
    ),
  }))
}

export const SAMPLE_NAMESPACES: DoNamespace[] = [
  {
    id: 'd1', className: 'ChatRoom', gadget: 'Inbox Agent', status: 'active', instanceCount: 1_284, storageBytes: 62_000_000, requests24h: 88_100,
    instances: [
      { id: 'room:acme-support', status: 'active', storageBytes: 142_000, requests24h: 3_210, location: 'IAD', lastActive: '30s ago' },
      { id: 'room:globex-sales', status: 'active', storageBytes: 98_000, requests24h: 1_840, location: 'LHR', lastActive: '2m ago' },
      { id: 'room:old-thread-882', status: 'hibernated', storageBytes: 44_000, requests24h: 0, location: 'IAD', lastActive: '4h ago' },
    ],
  },
  {
    id: 'd2', className: 'RateLimiter', gadget: 'Router', status: 'active', instanceCount: 310, storageBytes: 1_200_000, requests24h: 412_000,
    instances: [
      { id: 'ip:bucket:203.0.113.x', status: 'active', storageBytes: 1_200, requests24h: 9_900, location: 'auto', lastActive: 'just now' },
      { id: 'user:bucket:u_4821', status: 'idle', storageBytes: 900, requests24h: 12, location: 'auto', lastActive: '3m ago' },
    ],
  },
  {
    id: 'd3', className: 'CounterDO', gadget: 'Click Counter', status: 'idle', instanceCount: 6, storageBytes: 48_000, requests24h: 240,
    instances: [
      { id: 'counter:global', status: 'idle', storageBytes: 8_000, requests24h: 240, location: 'IAD', lastActive: '5m ago' },
      { id: 'counter:page:home', status: 'hibernated', storageBytes: 8_000, requests24h: 0, location: 'IAD', lastActive: '2d ago' },
    ],
  },
  {
    id: 'd4', className: 'GameLobby', gadget: 'Booking Agent', status: 'hibernated', instanceCount: 42, storageBytes: 9_900_000, requests24h: 0,
    instances: [
      { id: 'lobby:tue-1000', status: 'hibernated', storageBytes: 230_000, requests24h: 0, location: 'WEUR', lastActive: '6h ago' },
    ],
  },
]
