import { describe, expect, it } from 'vitest'
import {
  MESSAGE_META,
  SAMPLE_QUEUES,
  STATUSES,
  STATUS_META,
  type QueueEntry,
  filterQueues,
  statusCounts,
  totalDepth,
  totalDlq,
} from './queues'

/**
 * Queues pure helpers — the derived logic behind the /queues demo surface. Extracted + unit-tested per
 * the "pure-logic unit test beats mutable-account verify" lesson: status counts, totals, and filtering
 * are deterministic + provable here; the live surface is covered by verify-queues.
 */

const mk = (status: QueueEntry['status'], name: string, consumer = 'c', depth = 0, dlq = 0): QueueEntry => ({
  id: Math.random().toString(36).slice(2),
  name,
  consumer,
  status,
  depth,
  throughputPerMin: 10,
  oldestAge: '1s',
  dlq,
  messages: [],
})

describe('statusCounts', () => {
  it('counts queues by status', () => {
    const q = [mk('healthy', 'a'), mk('healthy', 'b'), mk('backlogged', 'c'), mk('paused', 'd')]
    expect(statusCounts(q)).toEqual({ healthy: 2, backlogged: 1, paused: 1 })
  })
  it('is all-zero for an empty list', () => {
    expect(statusCounts([])).toEqual({ healthy: 0, backlogged: 0, paused: 0 })
  })
})

describe('totals', () => {
  it('totalDepth sums waiting messages', () => {
    expect(totalDepth([mk('healthy', 'a', 'c', 42), mk('backlogged', 'b', 'c', 1840), mk('paused', 'd', 'c', 215)])).toBe(2097)
  })
  it('totalDlq sums dead-letter messages', () => {
    expect(totalDlq([mk('healthy', 'a', 'c', 0, 0), mk('backlogged', 'b', 'c', 0, 3), mk('backlogged', 'e', 'c', 0, 5)])).toBe(8)
  })
})

describe('filterQueues', () => {
  const q = [
    mk('healthy', 'email-dispatch', 'Inbox Agent'),
    mk('backlogged', 'lead-enrichment', 'Lead Scorer'),
    mk('paused', 'webhook-delivery', 'Automations'),
    mk('backlogged', 'sms-send', 'Booking Agent'),
  ]
  it("status 'all' + empty query returns everything, order preserved", () => {
    expect(filterQueues(q, 'all', '')).toHaveLength(4)
    expect(filterQueues(q, 'all', '')[0].name).toBe('email-dispatch')
  })
  it('filters by exact status', () => {
    expect(filterQueues(q, 'backlogged', '')).toHaveLength(2)
    expect(filterQueues(q, 'paused', '').map((x) => x.name)).toEqual(['webhook-delivery'])
  })
  it('query matches name + consumer case-insensitively', () => {
    expect(filterQueues(q, 'all', 'SMS')).toHaveLength(1)
    expect(filterQueues(q, 'all', 'agent').map((x) => x.name)).toEqual(['email-dispatch', 'sms-send'])
  })
  it('combines status + query (AND)', () => {
    expect(filterQueues(q, 'backlogged', 'lead')).toHaveLength(1)
    expect(filterQueues(q, 'healthy', 'webhook')).toHaveLength(0)
  })
})

describe('metadata', () => {
  it('has a bg-kumo dot + label for every status, ranked ascending', () => {
    for (const s of STATUSES) {
      expect(STATUS_META[s].dot).toMatch(/^bg-kumo-/)
      expect(STATUS_META[s].label.length).toBeGreaterThan(0)
      expect(['none', 'muted', 'warning', 'danger']).toContain(STATUS_META[s].accent)
    }
    expect(STATUSES.map((s) => STATUS_META[s].rank)).toEqual([0, 1, 2])
    // backlogged = warning, paused = muted (lifts the faint paused row), healthy = quiet (fire-243)
    expect(STATUS_META.backlogged.accent).toBe('warning')
    expect(STATUS_META.paused.accent).toBe('muted')
    expect(STATUS_META.healthy.accent).toBe('none')
  })
  it('every message status has a bg-kumo dot', () => {
    for (const m of Object.values(MESSAGE_META)) expect(m.dot).toMatch(/^bg-kumo-/)
  })
  it('SAMPLE_QUEUES covers every status + has a non-zero DLQ somewhere', () => {
    const c = statusCounts(SAMPLE_QUEUES)
    for (const s of STATUSES) expect(c[s]).toBeGreaterThan(0)
    expect(totalDlq(SAMPLE_QUEUES)).toBeGreaterThan(0)
  })
})
