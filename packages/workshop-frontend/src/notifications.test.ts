import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PREFS,
  SAMPLE_NOTIFICATIONS,
  TYPES,
  TYPE_META,
  type DeliveryPrefs,
  type NotificationItem,
  activeChannelCount,
  filterNotifications,
  formatMinute,
  heldReason,
  inQuietWindow,
  isDelivered,
  makeTest,
  parseMinute,
  quietActive,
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

describe('delivery preferences', () => {
  const mkCh = (type: NotificationItem['type'], channel: NotificationItem['channel']): NotificationItem => ({
    id: 'x', type, title: 't', body: 'b', channel, ts: 't', read: false,
  })

  it('DEFAULT_PREFS has all channels on and quiet-hours off', () => {
    expect(activeChannelCount(DEFAULT_PREFS)).toBe(4)
    expect(DEFAULT_PREFS.quiet.enabled).toBe(false)
  })

  it('activeChannelCount counts enabled channels', () => {
    const p: DeliveryPrefs = { channels: { 'in-app': true, email: false, push: true, slack: false }, quiet: DEFAULT_PREFS.quiet }
    expect(activeChannelCount(p)).toBe(2)
  })

  describe('inQuietWindow', () => {
    it('same-day window [09:00,17:00)', () => {
      expect(inQuietWindow(540, 1020, 600)).toBe(true)   // 10:00 inside
      expect(inQuietWindow(540, 1020, 540)).toBe(true)   // 09:00 inclusive start
      expect(inQuietWindow(540, 1020, 1020)).toBe(false) // 17:00 exclusive end
      expect(inQuietWindow(540, 1020, 480)).toBe(false)  // 08:00 before
    })
    it('overnight wrap window [22:00,07:00)', () => {
      expect(inQuietWindow(1320, 420, 1380)).toBe(true)  // 23:00 inside
      expect(inQuietWindow(1320, 420, 60)).toBe(true)    // 01:00 inside
      expect(inQuietWindow(1320, 420, 1320)).toBe(true)  // 22:00 inclusive start
      expect(inQuietWindow(1320, 420, 420)).toBe(false)  // 07:00 exclusive end
      expect(inQuietWindow(1320, 420, 720)).toBe(false)  // 12:00 outside
    })
    it('zero-width window is never quiet', () => {
      expect(inQuietWindow(600, 600, 600)).toBe(false)
    })
  })

  describe('quietActive', () => {
    const win = { start: 1320, end: 420 } // 22:00–07:00
    it('false when disabled even inside the window', () => {
      expect(quietActive({ channels: DEFAULT_PREFS.channels, quiet: { enabled: false, ...win } }, 60)).toBe(false)
    })
    it('true when enabled and inside the window', () => {
      expect(quietActive({ channels: DEFAULT_PREFS.channels, quiet: { enabled: true, ...win } }, 60)).toBe(true)
    })
    it('false when enabled but outside the window', () => {
      expect(quietActive({ channels: DEFAULT_PREFS.channels, quiet: { enabled: true, ...win } }, 720)).toBe(false)
    })
  })

  describe('isDelivered / heldReason', () => {
    const atNoon = 720, atNight = 60
    const quietPrefs: DeliveryPrefs = { channels: { 'in-app': true, email: true, push: true, slack: true }, quiet: { enabled: true, start: 1320, end: 420 } }

    it('held (muted) when its channel is off; delivered when on', () => {
      const p: DeliveryPrefs = { channels: { 'in-app': true, email: false, push: true, slack: true }, quiet: DEFAULT_PREFS.quiet }
      expect(isDelivered(mkCh('deploy', 'email'), p, atNoon)).toBe(false)
      expect(heldReason(mkCh('deploy', 'email'), p, atNoon)).toBe('muted')
      expect(isDelivered(mkCh('deploy', 'in-app'), p, atNoon)).toBe(true)
      expect(heldReason(mkCh('deploy', 'in-app'), p, atNoon)).toBeNull()
    })
    it('held (quiet) for non-security during active quiet hours', () => {
      expect(isDelivered(mkCh('billing', 'in-app'), quietPrefs, atNight)).toBe(false)
      expect(heldReason(mkCh('billing', 'in-app'), quietPrefs, atNight)).toBe('quiet')
    })
    it('security ALWAYS breaks through quiet hours', () => {
      expect(isDelivered(mkCh('security', 'in-app'), quietPrefs, atNight)).toBe(true)
      expect(heldReason(mkCh('security', 'in-app'), quietPrefs, atNight)).toBeNull()
    })
    it('channel-off beats security (muted wins even for a security alert)', () => {
      const p: DeliveryPrefs = { channels: { 'in-app': false, email: true, push: true, slack: true }, quiet: DEFAULT_PREFS.quiet }
      expect(heldReason(mkCh('security', 'in-app'), p, atNoon)).toBe('muted')
    })
    it('delivered outside quiet hours', () => {
      expect(isDelivered(mkCh('billing', 'in-app'), quietPrefs, atNoon)).toBe(true)
      expect(heldReason(mkCh('billing', 'in-app'), quietPrefs, atNoon)).toBeNull()
    })
  })

  describe('formatMinute / parseMinute', () => {
    it('formatMinute pads HH:MM', () => {
      expect(formatMinute(0)).toBe('00:00')
      expect(formatMinute(540)).toBe('09:00')
      expect(formatMinute(1320)).toBe('22:00')
      expect(formatMinute(1439)).toBe('23:59')
    })
    it('formatMinute wraps out-of-range minutes', () => {
      expect(formatMinute(1440)).toBe('00:00')
      expect(formatMinute(-60)).toBe('23:00')
    })
    it('parseMinute parses HH:MM', () => {
      expect(parseMinute('09:00')).toBe(540)
      expect(parseMinute('22:30')).toBe(1350)
    })
    it('parseMinute falls back on invalid input', () => {
      expect(parseMinute('nope', 99)).toBe(99)
      expect(parseMinute('25:00', 7)).toBe(7)
      expect(parseMinute('09:99', 7)).toBe(7)
    })
    it('format/parse round-trips', () => {
      for (const m of [0, 540, 720, 1320, 1439]) expect(parseMinute(formatMinute(m))).toBe(m)
    })
  })
})
