import { describe, expect, it } from 'vitest'
import {
  SAMPLE_GADGET_COSTS,
  SPEND_SERIES,
  formatUsd,
  seriesMax,
  totalRequests,
  totalSpend,
} from './billing'

/**
 * Billing pure helpers — the derived/formatting logic behind the /billing demo surface. Extracted +
 * unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: the totals, money
 * formatting, and series max are deterministic + provable here; the live surface (incl the real
 * getCloudflareUsage card) is covered by verify-billing against prod.
 */

describe('formatUsd', () => {
  it('formats with a $ and two decimals', () => {
    expect(formatUsd(0)).toBe('$0.00')
    expect(formatUsd(6.75)).toBe('$6.75')
    expect(formatUsd(18.4)).toBe('$18.40')
  })
  it('groups thousands', () => {
    expect(formatUsd(1234.5)).toBe('$1,234.50')
  })
})

describe('totalSpend', () => {
  it('sums spend, rounded to cents (no float drift)', () => {
    expect(totalSpend([{ name: 'a', spend: 0.1, requests: 0, model: 'm' }, { name: 'b', spend: 0.2, requests: 0, model: 'm' }])).toBe(0.3)
  })
  it('matches the sample data', () => {
    // 18.42 + 9.10 + 6.75 + 4.30 + 2.18 = 40.75
    expect(totalSpend(SAMPLE_GADGET_COSTS)).toBe(40.75)
  })
  it('is 0 for an empty list', () => {
    expect(totalSpend([])).toBe(0)
  })
})

describe('totalRequests', () => {
  it('sums request counts', () => {
    expect(totalRequests(SAMPLE_GADGET_COSTS)).toBe(12840 + 6210 + 2480 + 3910 + 1720)
  })
})

describe('seriesMax', () => {
  it('returns the max of the series', () => {
    expect(seriesMax(SPEND_SERIES)).toBe(3.4)
  })
  it('returns 0 for an empty series', () => {
    expect(seriesMax([])).toBe(0)
  })
})
