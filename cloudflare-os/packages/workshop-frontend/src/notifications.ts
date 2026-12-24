/**
 * Notifications data model + pure helpers (the alerting surface — a NEW Resources panel; NORTH-STAR
 * primitive "Notifications"). Gadgets + the OS raise notifications (deploy succeeded, budget alert,
 * new lead, security event) delivered over channels (in-app / email / push / Slack). This surface is
 * the notification CENTER: the feed + per-type filter + a test send. Distinct from /activity (the
 * agent-action log) + /inbox (customer conversations): these are OUTBOUND alerts TO the operator. The
 * route is a thin view; the derived logic (counts, filtering, test-build) is pure + unit-proven in
 * notifications.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE notifications (clearly labeled "Preview · sample data"); the live bridge
 * (a durable notification bus + channel delivery) is a later slice.
 */

export type NotificationType = 'deploy' | 'billing' | 'lead' | 'security' | 'system'

// Accent on the DOT (graphical); labels render in neutral text (AA both themes).
export const TYPE_META: Record<NotificationType, { label: string; dot: string }> = {
  deploy: { label: 'Deploy', dot: 'bg-kumo-brand' },
  billing: { label: 'Billing', dot: 'bg-kumo-success' },
  lead: { label: 'Lead', dot: 'bg-kumo-warning' },
  security: { label: 'Security', dot: 'bg-kumo-danger' },
  system: { label: 'System', dot: 'bg-kumo-inactive' },
}

export const TYPES: NotificationType[] = ['deploy', 'billing', 'lead', 'security', 'system']

export type NotificationChannel = 'in-app' | 'email' | 'push' | 'slack'
export const CHANNEL_LABEL: Record<NotificationChannel, string> = {
  'in-app': 'In-app',
  email: 'Email',
  push: 'Push',
  slack: 'Slack',
}
export const CHANNELS: NotificationChannel[] = ['in-app', 'email', 'push', 'slack']

export type NotificationItem = {
  id: string
  type: NotificationType
  title: string
  body: string
  channel: NotificationChannel
  ts: string
  read: boolean
}

/** Count notifications by type (for the stat strip + per-type filter counts). Pure. */
export function typeCounts(items: NotificationItem[]): Record<NotificationType, number> {
  const counts: Record<NotificationType, number> = { deploy: 0, billing: 0, lead: 0, security: 0, system: 0 }
  for (const i of items) counts[i.type]++
  return counts
}

/** Count unread notifications. Pure. */
export function unreadCount(items: NotificationItem[]): number {
  return items.filter((i) => !i.read).length
}

/**
 * Filter by type ('all' = no type filter) + a free-text query (case-insensitive substring over title +
 * body). Order preserved. Pure — the interactive feed runs entirely through this.
 */
export function filterNotifications(items: NotificationItem[], type: NotificationType | 'all', query: string): NotificationItem[] {
  const q = query.trim().toLowerCase()
  return items.filter((i) => {
    if (type !== 'all' && i.type !== type) return false
    if (!q) return true
    return `${i.title} ${i.body}`.toLowerCase().includes(q)
  })
}

/** Build a fresh unread "test" notification (the Send-test composer). Pure. */
export function makeTest(id: string): NotificationItem {
  return { id, type: 'system', title: 'Test notification', body: 'This is a test — delivered in-app just now.', channel: 'in-app', ts: 'just now', read: false }
}

/**
 * Delivery preferences — per-channel on/off + an optional quiet-hours window. A notification is HELD
 * when its channel is disabled ('muted') OR quiet-hours is active and it is not a security alert
 * ('quiet' — security ALWAYS breaks through). Demo-level: preferences live in component state; the
 * durable per-user delivery bus is a later slice. All derivation is pure + unit-proven.
 */
export type DeliveryPrefs = {
  channels: Record<NotificationChannel, boolean>
  /** Quiet-hours window in minutes-of-day [0,1440); overnight wrap (start > end) supported. */
  quiet: { enabled: boolean; start: number; end: number }
}

export const DEFAULT_PREFS: DeliveryPrefs = {
  channels: { 'in-app': true, email: true, push: true, slack: true },
  quiet: { enabled: false, start: 22 * 60, end: 7 * 60 },
}

/** How many channels are enabled. Pure. */
export function activeChannelCount(prefs: DeliveryPrefs): number {
  return CHANNELS.filter((c) => prefs.channels[c]).length
}

/** Is `minute` inside the [start,end) window? Handles overnight wrap (start > end). Zero-width = never. Pure. */
export function inQuietWindow(start: number, end: number, minute: number): boolean {
  if (start === end) return false
  return start < end ? minute >= start && minute < end : minute >= start || minute < end
}

/** Is quiet-hours currently suppressing at `minute`? (enabled AND inside the window). Pure. */
export function quietActive(prefs: DeliveryPrefs, minute: number): boolean {
  return prefs.quiet.enabled && inQuietWindow(prefs.quiet.start, prefs.quiet.end, minute)
}

/**
 * Why a notification is held: 'muted' (its channel is off) | 'quiet' (quiet-hours active + non-security)
 * | null (delivered). Channel-off beats everything; security always breaks through quiet hours. Pure.
 */
export function heldReason(item: NotificationItem, prefs: DeliveryPrefs, minute: number): 'muted' | 'quiet' | null {
  if (!prefs.channels[item.channel]) return 'muted'
  if (quietActive(prefs, minute) && item.type !== 'security') return 'quiet'
  return null
}

/** Would this notification be DELIVERED under `prefs` at `minute`? (no held reason). Pure. */
export function isDelivered(item: NotificationItem, prefs: DeliveryPrefs, minute: number): boolean {
  return heldReason(item, prefs, minute) === null
}

/** "HH:MM" for a minute-of-day (schedule display + <input type=time> value); wraps out-of-range. Pure. */
export function formatMinute(minute: number): string {
  const m = ((Math.trunc(minute) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

/** Parse "HH:MM" (from <input type=time>) → minute-of-day; invalid → `fallback`. Pure. */
export function parseMinute(hhmm: string, fallback = 0): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm)
  if (!m) return fallback
  const h = Number(m[1]), mm = Number(m[2])
  if (h > 23 || mm > 59) return fallback
  return h * 60 + mm
}

export const SAMPLE_NOTIFICATIONS: NotificationItem[] = [
  { id: 'n1', type: 'security', title: 'New sign-in from an unrecognized device', body: 'ava@megabyte.space signed in from London (LHR). Was this you?', channel: 'email', ts: '2m ago', read: false },
  { id: 'n2', type: 'billing', title: 'Budget alert — 83% of monthly AI spend', body: 'You\'ve used $412 of your $500 cap. Review in Billing.', channel: 'in-app', ts: '14m ago', read: false },
  { id: 'n3', type: 'lead', title: '3 new high-intent leads scored', body: 'Lead Scorer flagged Acme Corp (92), Globex (88), Initech (85).', channel: 'slack', ts: '38m ago', read: false },
  { id: 'n4', type: 'deploy', title: 'Deploy succeeded — lead-scorer v23', body: 'Promoted by Ava Chen. p95 latency 180ms, 0 errors so far.', channel: 'in-app', ts: '1h ago', read: true },
  { id: 'n5', type: 'security', title: 'Auto-rollback: click-counter v8', body: 'Error spike detected; rolled back automatically. No action needed.', channel: 'slack', ts: '2h ago', read: true },
  { id: 'n6', type: 'billing', title: 'Invoice #4821 paid', body: 'Globex paid $1,240 via Stripe. Receipt emailed.', channel: 'email', ts: '3h ago', read: true },
  { id: 'n7', type: 'system', title: 'Workflow paused — churn-winback', body: 'Awaiting approval on the generated offer (step 3 of 4).', channel: 'in-app', ts: '5h ago', read: true },
  { id: 'n8', type: 'lead', title: 'New booking — Starlight Dental', body: 'Booking Agent scheduled Tue 10:00. Qualification note attached.', channel: 'push', ts: '6h ago', read: true },
]
