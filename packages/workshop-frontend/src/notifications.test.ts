import { describe, expect, it } from 'vitest'
import {
  SAMPLE_NOTIFICATIONS,
  TYPES,
  TYPE_META,
  type NotificationItem,
  filterNotifications,
  makeTest,
  typeCounts,
  unreadCount,
} from './notifications'

/**
 * Notifications pure helpers — the derived logic behind the /notifications demo surface. Extracted +
 * unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: counts, filtering and
 * the test-builder are deterministic + provable here; the live surface is covered by verify-notifications.
 */

const mk = (type: NotificationItem['type'], title: string, body = 'b', read = false): NotificationItem => ({
  id: Math.random().toString(36).slice(2),
  type,
  title,
  body,
  channel: 'in-app',
  ts: 't',
  read,
})

describe('typeCounts', () => {
  it('counts notifications by type', () => {
    const n = [mk('deploy', 'a'), mk('deploy', 'b'), mk('billing', 'c'), mk('security', 'd')]
    expect(typeCounts(n)).toEqual({ deploy: 2, billing: 1, lead: 0, security: 1, system: 0 })
  })
})

describe('unreadCount', () => {
  it('counts unread notifications', () => {
    expect(unreadCount([mk('deploy', 'a', 'b', false), mk('deploy', 'b', 'b', true), mk('lead', 'c', 'b', false)])).toBe(2)
  })
  it('matches the sample (3 unread)', () => {
    expect(unreadCount(SAMPLE_NOTIFICATIONS)).toBe(3)
  })
})

describe('filterNotifications', () => {
  const n = [
    mk('security', 'New sign-in', 'unrecognized device'),
    mk('billing', 'Budget alert', '83% of spend'),
    mk('lead', 'New leads scored', 'Acme Corp'),
    mk('billing', 'Invoice paid', 'Globex'),
  ]
  it("type 'all' + empty query returns everything, order preserved", () => {
    expect(filterNotifications(n, 'all', '')).toHaveLength(4)
    expect(filterNotifications(n, 'all', '')[0].title).toBe('New sign-in')
  })
  it('filters by exact type', () => {
    expect(filterNotifications(n, 'billing', '')).toHaveLength(2)
    expect(filterNotifications(n, 'lead', '').map((x) => x.title)).toEqual(['New leads scored'])
  })
  it('query matches title + body case-insensitively', () => {
    expect(filterNotifications(n, 'all', 'ACME')).toHaveLength(1)
    expect(filterNotifications(n, 'all', 'budget').map((x) => x.title)).toEqual(['Budget alert'])
  })
  it('combines type + query (AND)', () => {
    expect(filterNotifications(n, 'billing', 'invoice')).toHaveLength(1)
    expect(filterNotifications(n, 'lead', 'budget')).toHaveLength(0)
  })
})

describe('makeTest', () => {
  it('builds a fresh unread in-app system notification', () => {
    const t = makeTest('x')
    expect(t.read).toBe(false)
    expect(t.type).toBe('system')
    expect(t.channel).toBe('in-app')
    expect(t.title).toMatch(/test/i)
  })
})

describe('metadata', () => {
  it('has a bg-kumo dot + label for every type', () => {
    for (const t of TYPES) {
      expect(TYPE_META[t].dot).toMatch(/^bg-kumo-/)
      expect(TYPE_META[t].label.length).toBeGreaterThan(0)
    }
  })
  it('SAMPLE_NOTIFICATIONS spans ≥4 types + has unread', () => {
    const c = typeCounts(SAMPLE_NOTIFICATIONS)
    expect(TYPES.filter((t) => c[t] > 0).length).toBeGreaterThanOrEqual(4)
    expect(unreadCount(SAMPLE_NOTIFICATIONS)).toBeGreaterThan(0)
  })
})
