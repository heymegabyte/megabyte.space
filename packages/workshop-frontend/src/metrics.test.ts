import { describe, expect, it } from 'vitest'
import {
  METRICS,
  METRIC_META,
  SAMPLE_GADGET_METRICS,
  type GadgetMetric,
  aggregateSeries,
  avgErrorRate,
  avgP95,
  formatMetric,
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
