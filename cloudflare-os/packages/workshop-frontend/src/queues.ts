/**
 * Queues data model + pure helpers (the async-work surface — the ResourcesPanel "Queues" card: "Async
 * work the gadget enqueues · Cloudflare Queues · batched"). Gadgets offload slow work (email, image
 * processing, webhooks) onto durable queues; this surface shows each queue's depth, throughput, oldest
 * waiting message, dead-letter count, and consumer health. The route (routes/queues.tsx) is a thin
 * view over this; the derived logic (status counts, totals, filtering) is pure + unit-proven in
 * queues.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE queues (clearly labeled "Preview · sample data"); the live bridge
 * (Cloudflare Queues consumers + the Queues API for depth/backlog/DLQ) is a later slice.
 */

import type { RowAccent } from './surfaceAccent'

export type QueueStatus = 'healthy' | 'backlogged' | 'paused'

// Accent on the DOT + a per-status row LEFT-BORDER (both graphical) + a severity rank; labels render
// in neutral text (AA both themes — small colored text fails light-mode contrast, see memory
// kumo-accent-text-not-aa-in-light). healthy = quiet (no row accent); backlogged = warning; paused =
// muted (a faint border lifts the paused consumer out of the list — the fire-169 "paused dot faint" knock).
export const STATUS_META: Record<QueueStatus, { label: string; dot: string; rank: number; accent: RowAccent }> = {
  healthy: { label: 'Healthy', dot: 'bg-kumo-success', rank: 0, accent: 'none' },
  backlogged: { label: 'Backlogged', dot: 'bg-kumo-warning', rank: 1, accent: 'warning' },
  paused: { label: 'Paused', dot: 'bg-kumo-inactive', rank: 2, accent: 'muted' },
}

export const STATUSES: QueueStatus[] = ['healthy', 'backlogged', 'paused']

export type MessageStatus = 'queued' | 'processing' | 'failed'
export const MESSAGE_META: Record<MessageStatus, { label: string; dot: string }> = {
  queued: { label: 'Queued', dot: 'bg-kumo-inactive' },
  processing: { label: 'Processing', dot: 'bg-kumo-brand' },
  failed: { label: 'Failed', dot: 'bg-kumo-danger' },
}

export type QueueMessage = {
  id: string
  ts: string
  status: MessageStatus
  body: string
}

export type QueueEntry = {
  id: string
  name: string
  consumer: string // the gadget consuming it
  status: QueueStatus
  depth: number // messages waiting
  throughputPerMin: number // messages consumed / min
  oldestAge: string // age of the oldest waiting message
  dlq: number // dead-letter (failed) count
  messages: QueueMessage[]
}

/** Count queues by status (for the stat strip + per-status filter counts). Pure. */
export function statusCounts(queues: QueueEntry[]): Record<QueueStatus, number> {
  const counts: Record<QueueStatus, number> = { healthy: 0, backlogged: 0, paused: 0 }
  for (const q of queues) counts[q.status]++
  return counts
}

/** Total messages waiting across all queues (the backlog). Pure. */
export function totalDepth(queues: QueueEntry[]): number {
  return queues.reduce((n, q) => n + q.depth, 0)
}

/** Total dead-letter (failed) messages across all queues. Pure. */
export function totalDlq(queues: QueueEntry[]): number {
  return queues.reduce((n, q) => n + q.dlq, 0)
}

/**
 * Filter by status ('all' = no status filter) + a free-text query (case-insensitive substring over
 * name + consumer). Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterQueues(queues: QueueEntry[], status: QueueStatus | 'all', query: string): QueueEntry[] {
  const q = query.trim().toLowerCase()
  return queues.filter((item) => {
    if (status !== 'all' && item.status !== status) return false
    if (!q) return true
    return `${item.name} ${item.consumer}`.toLowerCase().includes(q)
  })
}

export const SAMPLE_QUEUES: QueueEntry[] = [
  {
    id: 'q1', name: 'email-dispatch', consumer: 'Inbox Agent', status: 'healthy', depth: 42, throughputPerMin: 320, oldestAge: '3s', dlq: 0,
    messages: [
      { id: 'm1', ts: '14:02:51', status: 'processing', body: 'send welcome email → priya@acme.com' },
      { id: 'm2', ts: '14:02:51', status: 'queued', body: 'send receipt → marcus@globex.com' },
      { id: 'm3', ts: '14:02:50', status: 'queued', body: 'send digest batch (312 recipients)' },
    ],
  },
  {
    id: 'q2', name: 'lead-enrichment', consumer: 'Lead Scorer', status: 'backlogged', depth: 1840, throughputPerMin: 95, oldestAge: '18m', dlq: 3,
    messages: [
      { id: 'm4', ts: '14:02:49', status: 'processing', body: 'enrich company acme.com (Clearbit)' },
      { id: 'm5', ts: '13:44:12', status: 'failed', body: 'enrich oldrecords.co — upstream 429, retries exhausted' },
      { id: 'm6', ts: '13:44:30', status: 'queued', body: 'enrich 1,838 more…' },
    ],
  },
  {
    id: 'q3', name: 'image-processing', consumer: 'Media Orchestrator', status: 'healthy', depth: 7, throughputPerMin: 48, oldestAge: '1s', dlq: 0,
    messages: [
      { id: 'm7', ts: '14:02:51', status: 'processing', body: 'resize hero.png → avif (5 variants)' },
      { id: 'm8', ts: '14:02:50', status: 'queued', body: 'generate OG card for /pricing' },
    ],
  },
  {
    id: 'q4', name: 'webhook-delivery', consumer: 'Automations', status: 'paused', depth: 215, throughputPerMin: 0, oldestAge: '2h', dlq: 0,
    messages: [
      { id: 'm9', ts: '12:10:03', status: 'queued', body: 'POST stripe.payment → customer CRM (consumer paused)' },
      { id: 'm10', ts: '12:10:01', status: 'queued', body: 'POST form.submit → Slack #leads' },
    ],
  },
  {
    id: 'q5', name: 'sms-send', consumer: 'Booking Agent', status: 'backlogged', depth: 128, throughputPerMin: 60, oldestAge: '6m', dlq: 5,
    messages: [
      { id: 'm11', ts: '14:02:48', status: 'processing', body: 'send reminder → +1•••4821 (appt Tue 10:00)' },
      { id: 'm12', ts: '13:58:10', status: 'failed', body: 'send → +1•••9004 — invalid number, moved to DLQ' },
      { id: 'm13', ts: '14:01:00', status: 'queued', body: 'send 126 more reminders…' },
    ],
  },
]
