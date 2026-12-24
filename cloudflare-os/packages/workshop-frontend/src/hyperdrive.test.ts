import { describe, expect, it } from 'vitest'
import {
  SAMPLE_CONFIGS,
  ENGINES,
  type HyperdriveConfig,
  applyCacheToggles,
  avgCacheHit,
  cachedBarPct,
  engineCounts,
  filterConfigs,
  fmtCount,
  speedupFactor,
  totalPooled,
  totalQueries,
} from './hyperdrive'

/**
 * Hyperdrive pure helpers — the derived logic behind the connection-pooling demo. Extracted + unit-tested
 * per the "pure-logic unit test beats mutable-account verify" lesson: counts, filtering, totals, average
 * cache hit and the caching toggle are deterministic + provable here; the live surface is covered by
 * verify-hyperdrive.
 */

const mk = (over: Partial<HyperdriveConfig>): HyperdriveConfig => ({
  id: 'x',
  name: 'db',
  engine: 'postgres',
  host: 'db.••••.host',
  poolSize: 10,
  cacheHitPct: 80,
  queries24h: 0,
  p50Ms: 10,
  directP50Ms: 120,
  p99Ms: 50,
  status: 'healthy',
  cachingEnabled: true,
  ...over,
})

describe('engineCounts', () => {
  it('counts every config by engine', () => {
    expect(engineCounts(SAMPLE_CONFIGS)).toEqual({ postgres: 4, mysql: 2 })
  })
  it('zero-fills every engine for an empty list', () => {
    const c = engineCounts([])
    for (const e of ENGINES) expect(c[e]).toBe(0)
  })
})

describe('filterConfigs', () => {
  it("returns everything for 'all' + empty query", () => {
    expect(filterConfigs(SAMPLE_CONFIGS, 'all', '')).toHaveLength(SAMPLE_CONFIGS.length)
  })
  it('narrows to a single engine', () => {
    const pg = filterConfigs(SAMPLE_CONFIGS, 'postgres', '')
    expect(pg).toHaveLength(4)
    expect(pg.every((h) => h.engine === 'postgres')).toBe(true)
  })
  it('matches name / host / engine label, case-insensitively', () => {
    expect(filterConfigs(SAMPLE_CONFIGS, 'all', 'BILLING').map((h) => h.id)).toEqual(['hd3'])
    expect(filterConfigs(SAMPLE_CONFIGS, 'all', 'planetscale').map((h) => h.id)).toEqual(['hd4'])
  })
  it('intersects engine + query', () => {
    expect(filterConfigs(SAMPLE_CONFIGS, 'postgres', 'planetscale')).toHaveLength(0)
    expect(filterConfigs(SAMPLE_CONFIGS, 'mysql', 'planetscale').map((h) => h.id)).toEqual(['hd4'])
  })
  it('preserves order', () => {
    expect(filterConfigs(SAMPLE_CONFIGS, 'all', '').map((h) => h.id)).toEqual(SAMPLE_CONFIGS.map((h) => h.id))
  })
})

describe('totalQueries / totalPooled / avgCacheHit', () => {
  it('sums queries + pooled connections', () => {
    expect(totalQueries(SAMPLE_CONFIGS)).toBe(4_930_000)
    expect(totalPooled(SAMPLE_CONFIGS)).toBe(122)
  })
  it('averages cache hit, rounded, div-0-safe', () => {
    // (88+72+94+61+0+79)/6 = 65.67 → 66
    expect(avgCacheHit(SAMPLE_CONFIGS)).toBe(66)
    expect(avgCacheHit([])).toBe(0)
  })
})

describe('applyCacheToggles', () => {
  it('disabling caching flips the flag + sets status caching-off', () => {
    const next = applyCacheToggles(SAMPLE_CONFIGS, { hd1: false })
    const hd1 = next.find((h) => h.id === 'hd1')!
    expect(hd1.cachingEnabled).toBe(false)
    expect(hd1.status).toBe('caching-off')
    expect(next.find((h) => h.id === 'hd2')!.cachingEnabled).toBe(true) // untouched
  })
  it('re-enabling a caching-off config restores it to healthy', () => {
    const next = applyCacheToggles(SAMPLE_CONFIGS, { hd5: true })
    const hd5 = next.find((h) => h.id === 'hd5')!
    expect(hd5.cachingEnabled).toBe(true)
    expect(hd5.status).toBe('healthy')
  })
  it('preserves a non-caching status (degraded) when re-enabled', () => {
    const next = applyCacheToggles([mk({ id: 'd', status: 'degraded', cachingEnabled: true })], { d: true })
    expect(next[0].status).toBe('degraded')
  })
  it('is a no-op for an empty toggle map', () => {
    expect(applyCacheToggles(SAMPLE_CONFIGS, {})).toEqual(SAMPLE_CONFIGS)
  })
})

describe('fmtCount', () => {
  it('formats millions / thousands / units', () => {
    expect(fmtCount(2_400_000)).toBe('2.4M')
    expect(fmtCount(480_000)).toBe('480.0K')
    expect(fmtCount(90)).toBe('90')
  })
})

describe('speedupFactor — the cached-vs-direct value story', () => {
  it('is the integer ratio of the direct-origin p50 to the edge p50', () => {
    expect(speedupFactor(mk({ p50Ms: 10, directP50Ms: 200, cachingEnabled: true }))).toBe(20)
    expect(speedupFactor(mk({ p50Ms: 11, directP50Ms: 176, cachingEnabled: true }))).toBe(16)
  })
  it('is 0 when caching is off (no cache benefit to claim)', () => {
    expect(speedupFactor(mk({ p50Ms: 10, directP50Ms: 200, cachingEnabled: false }))).toBe(0)
  })
  it('is 0 when there is no real gain (direct ≤ edge) or edge p50 is 0', () => {
    expect(speedupFactor(mk({ p50Ms: 50, directP50Ms: 45, cachingEnabled: true }))).toBe(0)
    expect(speedupFactor(mk({ p50Ms: 0, directP50Ms: 100, cachingEnabled: true }))).toBe(0)
  })
  it('reports the real speedup for the lead sample config (hd1)', () => {
    const hd1 = SAMPLE_CONFIGS.find((h) => h.id === 'hd1')!
    expect(speedupFactor(hd1)).toBe(Math.round(hd1.directP50Ms / hd1.p50Ms))
    expect(speedupFactor(hd1)).toBeGreaterThanOrEqual(2)
  })
})

describe('cachedBarPct — the edge bar width against the direct track', () => {
  it('is the edge p50 as a rounded percentage of the direct p50', () => {
    expect(cachedBarPct(mk({ p50Ms: 50, directP50Ms: 100 }))).toBe(50)
    expect(cachedBarPct(mk({ p50Ms: 10, directP50Ms: 200 }))).toBe(5)
  })
  it('clamps to a visible 2..100 band', () => {
    expect(cachedBarPct(mk({ p50Ms: 1, directP50Ms: 1000 }))).toBe(2) // would round to 0 → floor 2
    expect(cachedBarPct(mk({ p50Ms: 100, directP50Ms: 50 }))).toBe(100) // would exceed → cap 100
  })
  it('falls back to a full bar when there is no direct baseline', () => {
    expect(cachedBarPct(mk({ p50Ms: 10, directP50Ms: 0 }))).toBe(100)
  })
})

describe('demo honesty — the direct baseline is coherent', () => {
  it('every caching-enabled sample config has a slower direct origin than its edge p50 (a real speedup to show)', () => {
    for (const h of SAMPLE_CONFIGS) {
      if (h.cachingEnabled) expect(h.directP50Ms).toBeGreaterThan(h.p50Ms)
    }
  })
})
