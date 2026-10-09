/**
 * Email data model + pure helpers (the transactional-email deliverability surface — a NEW Resources
 * panel). The estate sends all transactional email through Amazon SES (CLAUDE.md: "Amazon SES (sole
 * transactional rail)"); this surface is DELIVERABILITY — sent / delivered / bounced / complained +
 * bounce + complaint rates + the suppression that protects sender reputation. Distinct from /inbox
 * (incoming conversations): this is OUTBOUND sending health. The route is a thin view; the derived
 * logic (counts, rates, filtering, masking) is pure + unit-proven in email.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE sends (clearly labeled "Preview · sample data"); the live bridge (the
 * SES send-statistics + event-feedback API) is a later slice.
 */

import type { RowAccent } from './surfaceAccent'

export type EmailStatus = 'delivered' | 'bounced' | 'complained' | 'pending'

// Accent on the DOT (graphical) + a per-status row LEFT-BORDER (the shared surfaceAccent used across the
// six Operate surfaces) — both GRAPHICAL, never colored text, so AA holds in BOTH themes (small colored
// text fails light-mode contrast, see memory kumo-accent-text-not-aa-in-light). delivered = quiet (a
// success never competes for attention — no row border), pending = muted (in-flight), complained =
// warning (a spam complaint is a deliverability risk), bounced = danger (a hard delivery failure).
export const STATUS_META: Record<EmailStatus, { label: string; dot: string; rank: number; accent: RowAccent }> = {
  delivered: { label: 'Delivered', dot: 'bg-kumo-success', rank: 0, accent: 'none' },
  pending: { label: 'Pending', dot: 'bg-kumo-inactive', rank: 1, accent: 'muted' },
  complained: { label: 'Complained', dot: 'bg-kumo-warning', rank: 2, accent: 'warning' },
  bounced: { label: 'Bounced', dot: 'bg-kumo-danger', rank: 3, accent: 'danger' },
}

export const STATUSES: EmailStatus[] = ['delivered', 'pending', 'complained', 'bounced']

export type EmailSend = {
  id: string
  to: string
  subject: string
  status: EmailStatus
  ts: string
  gadget: string
}

/** Mask a recipient for display (reputation surfaces never show full addresses). Pure. */
export function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!domain) return '•••'
  const head = local.slice(0, 1)
  return `${head}${'•'.repeat(Math.max(2, local.length - 1))}@${domain}`
}

/** Count sends by status (for the stat strip + per-status filter counts). Pure. */
export function statusCounts(sends: EmailSend[]): Record<EmailStatus, number> {
  const counts: Record<EmailStatus, number> = { delivered: 0, pending: 0, complained: 0, bounced: 0 }
  for (const s of sends) counts[s.status]++
  return counts
}

/** Rate (percent, 1 decimal) of sends with a given status. Pure + div-by-zero safe. */
export function rateFor(sends: EmailSend[], status: EmailStatus): number {
  if (sends.length === 0) return 0
  const n = sends.filter((s) => s.status === status).length
  return Math.round((n / sends.length) * 1000) / 10
}

/** Overall delivery rate (percent of sends delivered). Pure. */
export function deliveryRate(sends: EmailSend[]): number {
  return rateFor(sends, 'delivered')
}

export type ReputationTier = 'healthy' | 'at-risk' | 'poor'
// Accent on the DOT + meter (graphical); the tier label renders in neutral text (AA both themes).
export const REPUTATION_META: Record<ReputationTier, { label: string; dot: string }> = {
  healthy: { label: 'Healthy', dot: 'bg-kumo-success' },
  'at-risk': { label: 'At risk', dot: 'bg-kumo-warning' },
  poor: { label: 'Poor', dot: 'bg-kumo-danger' },
}

/** Recipients SES would SUPPRESS to protect reputation = hard bounces + complaints. Pure. */
export function suppressionCount(sends: EmailSend[]): number {
  return sends.filter((s) => s.status === 'bounced' || s.status === 'complained').length
}

/**
 * Sender-reputation tier from the bounce + complaint rates vs Amazon SES's published guardrails (bounce:
 * healthy <5% · review <10% · critical ≥10%; complaint: healthy <0.1% · review <0.5% · critical ≥0.5%).
 * The WORSE of the two dimensions wins — reputation is gated by the weakest signal. Pure + div-by-zero safe.
 */
export function reputationTier(sends: EmailSend[]): ReputationTier {
  const bounce = rateFor(sends, 'bounced')
  const complaint = rateFor(sends, 'complained')
  const bounceTier: ReputationTier = bounce >= 10 ? 'poor' : bounce >= 5 ? 'at-risk' : 'healthy'
  const complaintTier: ReputationTier = complaint >= 0.5 ? 'poor' : complaint >= 0.1 ? 'at-risk' : 'healthy'
  const rank: Record<ReputationTier, number> = { healthy: 0, 'at-risk': 1, poor: 2 }
  return rank[bounceTier] >= rank[complaintTier] ? bounceTier : complaintTier
}

/**
 * Filter by status ('all' = no status filter) + a free-text query (case-insensitive substring over
 * recipient + subject + gadget). Order preserved. Pure — the interactive log runs entirely through
 * this.
 */
export function filterSends(sends: EmailSend[], status: EmailStatus | 'all', query: string): EmailSend[] {
  const q = query.trim().toLowerCase()
  return sends.filter((s) => {
    if (status !== 'all' && s.status !== status) return false
    if (!q) return true
    return `${s.to} ${s.subject} ${s.gadget}`.toLowerCase().includes(q)
  })
}

export const SAMPLE_SENDS: EmailSend[] = [
  { id: 'e1', to: 'priya@acme.com', subject: 'Welcome to Acme — your account is ready', status: 'delivered', ts: '14:02', gadget: 'Inbox Agent' },
  { id: 'e2', to: 'marcus@globex.com', subject: 'Your invoice #4821 is due in 3 days', status: 'delivered', ts: '13:48', gadget: 'Billing' },
  { id: 'e3', to: 'tomas@acme.com', subject: 'Booking confirmed — Tue 10:00', status: 'delivered', ts: '13:20', gadget: 'Booking Agent' },
  { id: 'e4', to: 'noreply@oldrecords.co', subject: 'Re-engagement: we miss you', status: 'bounced', ts: '13:05', gadget: 'Automations' },
  { id: 'e5', to: 'sam@newhire.co', subject: 'You have been invited to the workspace', status: 'delivered', ts: '12:40', gadget: 'Permissions' },
  { id: 'e6', to: 'dana@contractor.io', subject: 'Weekly digest — 12 new leads', status: 'complained', ts: '11:10', gadget: 'Automations' },
  { id: 'e7', to: 'ava@megabyte.space', subject: 'Deploy succeeded — lead-scorer v23', status: 'delivered', ts: '10:52', gadget: 'Releases' },
  { id: 'e8', to: 'ops@starlight-dental.com', subject: 'Reminder: appointment tomorrow', status: 'pending', ts: '10:30', gadget: 'Booking Agent' },
  { id: 'e9', to: 'bounce@invalid.example', subject: 'Password reset', status: 'bounced', ts: '09:58', gadget: 'Inbox Agent' },
  { id: 'e10', to: 'hey@megabyte.space', subject: 'Budget alert — 83% of monthly AI spend', status: 'delivered', ts: '09:12', gadget: 'Billing' },
]
