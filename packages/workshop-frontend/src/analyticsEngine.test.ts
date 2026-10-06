import { describe, expect, it } from 'vitest'
import {
  SAMPLE_DATASETS,
  CATEGORIES,
  type AnalyticsDataset,
  avgSamplingPct,
  categoryCounts,
  filterDatasets,
  fmtCount,
  totalDataPoints,
} from './analyticsEngine'

/**
 * Analytics Engine pure helpers — the derived logic behind the CF-telemetry demo. Extracted + unit-tested
 * per the "pure-logic unit test beats mutable-account verify" lesson: counts, filtering, totals, average
 * sampling and the compact formatter are deterministic + provable here; the live surface is covered by
 * verify-analytics-engine.
 */

const mk = (over: Partial<AnalyticsDataset>): AnalyticsDataset => ({
  id: 'x',
  name: 'ds',
  category: 'custom',
  dataPoints24h: 0,
  samplingPct: 100,
  retentionDays: 30,
  lastWrite: 'now',
  ...over,
})

describe('categoryCounts', () => {
  it('counts every dataset by category and zero-fills the rest', () => {
    expect(categoryCounts(SAMPLE_DATASETS)).toEqual({ http: 1, custom: 3, bot: 1, perf: 2 })
  })
  it('zero-fills every category for an empty list', () => {
    const c = categoryCounts([])
    for (const k of CATEGORIES) expect(c[k]).toBe(0)
  })
})

describe('filterDatasets', () => {
  it("returns everything for 'all' + empty query", () => {
    expect(filterDatasets(SAMPLE_DATASETS, 'all', '')).toHaveLength(SAMPLE_DATASETS.length)
  })
  it('narrows to a single category', () => {
    const custom = filterDatasets(SAMPLE_DATASETS, 'custom', '')
    expect(custom).toHaveLength(3)
    expect(custom.every((d) => d.category === 'custom')).toBe(true)
  })
  it('matches name / category label, case-insensitively', () => {
    expect(filterDatasets(SAMPLE_DATASETS, 'all', 'BOT').map((d) => d.id)).toEqual(['ds4'])
    expect(filterDatasets(SAMPLE_DATASETS, 'all', 'inference').map((d) => d.id)).toEqual(['ds3'])
  })
  it('intersects category + query', () => {
    expect(filterDatasets(SAMPLE_DATASETS, 'http', 'inference')).toHaveLength(0)
    expect(filterDatasets(SAMPLE_DATASETS, 'custom', 'inference').map((d) => d.id)).toEqual(['ds3'])
  })
  it('preserves order', () => {
    expect(filterDatasets(SAMPLE_DATASETS, 'all', '').map((d) => d.id)).toEqual(SAMPLE_DATASETS.map((d) => d.id))
  })
})

describe('totalDataPoints', () => {
  it('sums 24h data points across datasets', () => {
    expect(totalDataPoints(SAMPLE_DATASETS)).toBe(9_194_000)
  })
  it('is 0 for an empty list', () => {
    expect(totalDataPoints([])).toBe(0)
  })
})

describe('avgSamplingPct', () => {
  it('averages the sampling rate, rounded', () => {
    // (10+100+100+100+10+100+25)/7 = 63.57 → 64
    expect(avgSamplingPct(SAMPLE_DATASETS)).toBe(64)
  })
  it('is div-0-safe for an empty list', () => {
    expect(avgSamplingPct([])).toBe(0)
  })
  it('is 100 when all unsampled', () => {
    expect(avgSamplingPct([mk({ samplingPct: 100 }), mk({ samplingPct: 100 })])).toBe(100)
  })
})

describe('fmtCount', () => {
  it('formats millions / thousands / units', () => {
    expect(fmtCount(4_200_000)).toBe('4.2M')
    expect(fmtCount(38_000)).toBe('38.0K')
    expect(fmtCount(420)).toBe('420')
    expect(fmtCount(0)).toBe('0')
  })
})
