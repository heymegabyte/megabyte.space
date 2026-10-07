import { describe, expect, it } from 'vitest'
import {
  SAMPLE_DOMAINS,
  STATUSES,
  STATUS_META,
  type DomainEntry,
  filterDomains,
  makePendingDomain,
  statusCounts,
  totalRequests,
} from './domains'

/**
 * Domains pure helpers — the derived logic behind the /domains demo surface. Extracted + unit-tested
 * per the "pure-logic unit test beats mutable-account verify" lesson: status counts, filtering, total
 * traffic, and the add-domain parser are deterministic + provable here; the live surface is covered by
 * verify-domains.
 */

const mk = (status: DomainEntry['status'], host: string, target = 't', requests24h = 0): DomainEntry => ({
  id: Math.random().toString(36).slice(2),
  host,
  target,
  status,
  ssl: status === 'active' ? 'active' : status === 'pending' ? 'provisioning' : 'none',
  dns: 'CNAME → gadgets.megabyte.space',
  added: 't',
  requests24h,
})

describe('statusCounts', () => {
  it('counts domains by status', () => {
    const d = [mk('active', 'a.com'), mk('active', 'b.com'), mk('pending', 'c.com'), mk('error', 'd.com')]
    expect(statusCounts(d)).toEqual({ active: 2, pending: 1, error: 1 })
  })
  it('is all-zero for an empty list', () => {
    expect(statusCounts([])).toEqual({ active: 0, pending: 0, error: 0 })
  })
})

describe('totalRequests', () => {
  it('sums 24h requests across domains', () => {
    expect(totalRequests([mk('active', 'a', 't', 100), mk('active', 'b', 't', 23), mk('pending', 'c', 't', 0)])).toBe(123)
  })
})

describe('filterDomains', () => {
  const d = [
    mk('active', 'click-counter.megabyte.space', 'Click Counter'),
    mk('active', 'app.acme.com', 'Lead Scorer'),
    mk('pending', 'book.starlight-dental.com', 'Booking Agent'),
    mk('error', 'shop.oldrecords.co', 'Inbox Agent'),
  ]
  it("status 'all' + empty query returns everything, order preserved", () => {
    expect(filterDomains(d, 'all', '')).toHaveLength(4)
    expect(filterDomains(d, 'all', '')[0].host).toBe('click-counter.megabyte.space')
  })
  it('filters by exact status', () => {
    expect(filterDomains(d, 'active', '')).toHaveLength(2)
    expect(filterDomains(d, 'error', '').map((x) => x.target)).toEqual(['Inbox Agent'])
  })
  it('query matches host + target case-insensitively', () => {
    expect(filterDomains(d, 'all', 'ACME')).toHaveLength(1)
    expect(filterDomains(d, 'all', 'agent').map((x) => x.target)).toEqual(['Booking Agent', 'Inbox Agent'])
  })
  it('combines status + query (AND)', () => {
    expect(filterDomains(d, 'active', 'megabyte')).toHaveLength(1)
    expect(filterDomains(d, 'pending', 'acme')).toHaveLength(0)
  })
})

describe('makePendingDomain', () => {
  it('builds a pending domain from a clean host', () => {
    const made = makePendingDomain('shop.example.com', 'x')
    expect(made).not.toBeNull()
    expect(made!.status).toBe('pending')
    expect(made!.ssl).toBe('provisioning')
    expect(made!.host).toBe('shop.example.com')
  })
  it('strips scheme + path and lowercases', () => {
    expect(makePendingDomain('HTTPS://Shop.Example.com/path', 'x')!.host).toBe('shop.example.com')
  })
  it('rejects empty / schemeless-single-label / over-long hosts', () => {
    expect(makePendingDomain('   ', 'x')).toBeNull()
    expect(makePendingDomain('localhost', 'x')).toBeNull() // no dot
    expect(makePendingDomain('a.' + 'x'.repeat(260), 'x')).toBeNull() // > 253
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
    // pending/error are the attention rows (colored left-border); active stays quiet (fire-243)
    expect(STATUS_META.error.accent).toBe('danger')
    expect(STATUS_META.pending.accent).toBe('warning')
    expect(STATUS_META.active.accent).toBe('none')
  })
  it('SAMPLE_DOMAINS covers every status', () => {
    const c = statusCounts(SAMPLE_DOMAINS)
    for (const s of STATUSES) expect(c[s]).toBeGreaterThan(0)
  })
})
