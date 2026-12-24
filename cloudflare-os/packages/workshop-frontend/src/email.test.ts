import { describe, expect, it } from 'vitest'
import {
  SAMPLE_SENDS,
  STATUSES,
  STATUS_META,
  type EmailSend,
  deliveryRate,
  filterSends,
  maskEmail,
  rateFor,
  reputationTier,
  statusCounts,
  suppressionCount,
} from './email'

/**
 * Email pure helpers — the derived logic behind the /email demo surface. Extracted + unit-tested per
 * the "pure-logic unit test beats mutable-account verify" lesson: counts, rates, filtering and masking
 * are deterministic + provable here; the live surface is covered by verify-email.
 */

const mk = (status: EmailSend['status'], to = 'a@x.com', subject = 's', gadget = 'g'): EmailSend => ({
  id: Math.random().toString(36).slice(2),
  to,
  subject,
  status,
  ts: '00:00',
  gadget,
})

describe('maskEmail', () => {
  it('masks the local part but keeps the domain + first char', () => {
    expect(maskEmail('priya@acme.com')).toBe('p••••@acme.com')
  })
  it('keeps a minimum mask width for short locals', () => {
    expect(maskEmail('ab@x.com')).toBe('a••@x.com')
  })
  it('never shows the full local part', () => {
    expect(maskEmail('supersecret@x.com')).not.toContain('supersecret')
  })
})

describe('statusCounts', () => {
  it('counts sends by status', () => {
    const s = [mk('delivered'), mk('delivered'), mk('bounced'), mk('complained')]
    expect(statusCounts(s)).toEqual({ delivered: 2, pending: 0, complained: 1, bounced: 1 })
  })
})

describe('rateFor / deliveryRate', () => {
  const s = [mk('delivered'), mk('delivered'), mk('bounced'), mk('complained'), mk('delivered')]
  it('is a 1-decimal percent of sends with that status', () => {
    expect(deliveryRate(s)).toBe(60) // 3/5
    expect(rateFor(s, 'bounced')).toBe(20) // 1/5
  })
  it('is 0 for an empty list (div-by-zero safe)', () => {
    expect(deliveryRate([])).toBe(0)
    expect(rateFor([], 'bounced')).toBe(0)
  })
  it('matches the sample (6 delivered / 2 bounced of 10)', () => {
    expect(deliveryRate(SAMPLE_SENDS)).toBe(60)
    expect(rateFor(SAMPLE_SENDS, 'bounced')).toBe(20)
  })
})

describe('suppressionCount', () => {
  it('counts hard bounces + complaints (the SES-suppressed recipients)', () => {
    expect(suppressionCount(SAMPLE_SENDS)).toBe(3) // 2 bounced + 1 complained
  })
  it('is 0 when nothing bounced or complained', () => {
    expect(suppressionCount([mk('delivered'), mk('pending')])).toBe(0)
  })
})

describe('reputationTier (bounce+complaint vs SES guardrails, worse dimension wins)', () => {
  it('is poor when the sample exceeds SES critical thresholds (bounce 20% + complaint 10%)', () => {
    expect(reputationTier(SAMPLE_SENDS)).toBe('poor')
  })
  it('is healthy under the review thresholds (1% bounce, 0 complaint)', () => {
    const clean = Array.from({ length: 100 }, (_, i) => mk(i === 0 ? 'bounced' : 'delivered'))
    expect(reputationTier(clean)).toBe('healthy')
  })
  it('takes the WORSE dimension — a 0.5% complaint rate alone is poor even with 0 bounces', () => {
    const c = Array.from({ length: 200 }, (_, i) => mk(i === 0 ? 'complained' : 'delivered'))
    expect(reputationTier(c)).toBe('poor')
  })
  it('a review-band bounce rate (5-10%) is at-risk', () => {
    const r = Array.from({ length: 20 }, (_, i) => mk(i === 0 ? 'bounced' : 'delivered')) // 5%
    expect(reputationTier(r)).toBe('at-risk')
  })
})

describe('filterSends', () => {
  const s = [
    mk('delivered', 'priya@acme.com', 'Welcome', 'Inbox Agent'),
    mk('bounced', 'noreply@oldrecords.co', 'Re-engagement', 'Automations'),
    mk('delivered', 'marcus@globex.com', 'Invoice due', 'Billing'),
    mk('complained', 'dana@contractor.io', 'Weekly digest', 'Automations'),
  ]
  it("status 'all' + empty query returns everything, order preserved", () => {
    expect(filterSends(s, 'all', '')).toHaveLength(4)
    expect(filterSends(s, 'all', '')[0].to).toBe('priya@acme.com')
  })
  it('filters by exact status', () => {
    expect(filterSends(s, 'delivered', '')).toHaveLength(2)
    expect(filterSends(s, 'bounced', '').map((x) => x.subject)).toEqual(['Re-engagement'])
  })
  it('query matches recipient + subject + gadget case-insensitively', () => {
    expect(filterSends(s, 'all', 'ACME')).toHaveLength(1)
    expect(filterSends(s, 'all', 'automations').map((x) => x.subject)).toEqual(['Re-engagement', 'Weekly digest'])
  })
  it('combines status + query (AND)', () => {
    expect(filterSends(s, 'delivered', 'invoice')).toHaveLength(1)
    expect(filterSends(s, 'bounced', 'acme')).toHaveLength(0)
  })
})

describe('metadata', () => {
  it('has a bg-kumo dot + label for every status, ranked ascending', () => {
    expect(STATUSES.map((s) => STATUS_META[s].rank)).toEqual([0, 1, 2, 3])
    for (const s of STATUSES) expect(STATUS_META[s].dot).toMatch(/^bg-kumo-/)
  })
  it('SAMPLE_SENDS covers delivered + bounced + complained + pending', () => {
    const c = statusCounts(SAMPLE_SENDS)
    for (const s of STATUSES) expect(c[s]).toBeGreaterThan(0)
  })
  it('maps each status to a row accent (bounced→danger, complained→warning, pending→muted, delivered→quiet)', () => {
    // Deliverability attention mirrors the dot semantics + the six Operate surfaces (fire-246): a hard
    // failure screams (danger), a spam complaint warns (deliverability risk), an in-flight send is mild
    // (muted), and a delivered send stays quiet (no border — success never competes for attention).
    expect(STATUS_META.bounced.accent).toBe('danger')
    expect(STATUS_META.complained.accent).toBe('warning')
    expect(STATUS_META.pending.accent).toBe('muted')
    expect(STATUS_META.delivered.accent).toBe('none')
  })
})
