import { describe, expect, it } from 'vitest'
import type { CloudflareUsageInfo } from '@gadgets/workshop-shared/api'
import {
  METRICS,
  METRIC_META,
  SAMPLE_GADGET_METRICS,
  type GadgetMetric,
  aggregateSeries,
  avgErrorRate,
  avgP95,
  formatMetric,
  summarizeUsage,
  totalRequests,
  trendDirection,
} from './metrics'

/**
 * Metrics pure helpers — the derived logic behind the /metrics demo surface. Extracted + unit-tested
 * per the "pure-logic unit test beats mutable-account verify" lesson: aggregation, averages, trend
 * and formatting are deterministic + provable here; the live surface is covered by verify-metrics.
 */

const mk = (name: string, requests24h: number, errorRate: number, p95ms: number, series: GadgetMetric['series']): GadgetMetric => ({
  id: Math.random().toString(36).slice(2),
  name,
  requests24h,
  errorRate,
  p95ms,
  series,
})

const flat = (v: number, n = 4) => Array.from({ length: n }, () => v)

describe('formatMetric', () => {
  it('formats per kind + unit', () => {
    expect(formatMetric('requests', 128_400)).toBe('128,400')
    expect(formatMetric('errors', 1.3)).toBe('1.3%')
    expect(formatMetric('latency', 180)).toBe('180 ms')
  })
})

describe('totals + averages', () => {
  const gs = [
    mk('a', 100, 1.0, 10, { requests: flat(1), errors: flat(1), latency: flat(10) }),
    mk('b', 300, 2.0, 30, { requests: flat(3), errors: flat(3), latency: flat(30) }),
  ]
  it('totalRequests sums', () => expect(totalRequests(gs)).toBe(400))
  it('avgErrorRate is the 1dp mean', () => expect(avgErrorRate(gs)).toBe(1.5))
  it('avgP95 is the rounded mean', () => expect(avgP95(gs)).toBe(20))
  it('are 0 for an empty list', () => {
    expect(avgErrorRate([])).toBe(0)
    expect(avgP95([])).toBe(0)
  })
})

describe('aggregateSeries', () => {
  const gs = [
    mk('a', 0, 0, 0, { requests: [10, 20], errors: [1, 3], latency: [100, 200] }),
    mk('b', 0, 0, 0, { requests: [30, 40], errors: [3, 5], latency: [300, 400] }),
  ]
  it('SUMS requests element-wise (total traffic)', () => {
    expect(aggregateSeries(gs, 'requests')).toEqual([40, 60])
  })
  it('AVERAGES errors + latency element-wise (rates do not sum)', () => {
    expect(aggregateSeries(gs, 'errors')).toEqual([2, 4])
    expect(aggregateSeries(gs, 'latency')).toEqual([200, 300])
  })
  it('returns a single gadget series unchanged (requests)', () => {
    expect(aggregateSeries([gs[0]], 'requests')).toEqual([10, 20])
  })
})

describe('trendDirection', () => {
  it('detects up / down / flat (±5% band)', () => {
    expect(trendDirection([40, 43])).toBe('up') // 43 > 40*1.05=42
    expect(trendDirection([60, 44])).toBe('down')
    expect(trendDirection([100, 102])).toBe('flat') // within ±5%
    expect(trendDirection([5])).toBe('flat')
  })
})

describe('metadata', () => {
  it('has a label for every metric', () => {
    for (const m of METRICS) expect(METRIC_META[m].label.length).toBeGreaterThan(0)
  })
  it('SAMPLE_GADGET_METRICS has an 8-point series for every metric on every gadget', () => {
    for (const g of SAMPLE_GADGET_METRICS) {
      for (const m of METRICS) expect(g.series[m]).toHaveLength(8)
    }
  })
})

describe('summarizeUsage (DEPTH: live AI-usage band)', () => {
  // Same fixture shape as /ai-gateway's deriveGatewayStatus test — the two read the SAME RPC.
  const mk = (over: Partial<CloudflareUsageInfo>): CloudflareUsageInfo => ({
    cloudflareLimitsEnabled: true,
    unlimited: false,
    dailyUsed: 0,
    dailyLimit: 10000,
    remaining: 10000,
    connected: true,
    balance: null,
    ...over,
  })

  it('is a loading state before the RPC resolves', () => {
    const s = summarizeUsage(null, false)
    expect(s.state).toBe('loading')
    expect(s.pct).toBeNull()
  })
  it('is unavailable when the RPC returned nothing (fail-soft)', () => {
    expect(summarizeUsage(null, true).state).toBe('unavailable')
  })
  it('reports Unlimited when limits are off (names the account)', () => {
    const s = summarizeUsage(mk({ unlimited: true, accountName: 'Acme', connected: true }), true)
    expect(s.state).toBe('unlimited')
    expect(s.headline).toBe('Unlimited')
    expect(s.sub).toContain('Acme')
    expect(s.pct).toBeNull()
  })
  it('reports Unlimited when the limits flow is disabled entirely', () => {
    expect(summarizeUsage(mk({ cloudflareLimitsEnabled: false }), true).state).toBe('unlimited')
  })
  it('reports metered daily AI usage + a percentage', () => {
    const s = summarizeUsage(mk({ dailyUsed: 2500, dailyLimit: 10000, remaining: 7500, accountName: 'My CF' }), true)
    expect(s.state).toBe('metered')
    expect(s.headline).toBe('2,500 / 10,000')
    expect(s.sub).toContain('7,500 AI requests left today')
    expect(s.sub).toContain('My CF')
    expect(s.pct).toBe(25)
  })
  it('clamps the percentage at 100 when over the daily limit', () => {
    expect(summarizeUsage(mk({ dailyUsed: 15000, dailyLimit: 10000, remaining: 0 }), true).pct).toBe(100)
  })
  it('is div-0-safe on the usage percentage', () => {
    expect(summarizeUsage(mk({ dailyUsed: 5, dailyLimit: 0 }), true).pct).toBeNull()
  })
})
