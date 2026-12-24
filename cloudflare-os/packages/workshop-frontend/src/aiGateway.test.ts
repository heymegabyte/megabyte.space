import { describe, expect, it } from 'vitest'
import type { CloudflareUsageInfo } from '@gadgets/workshop-shared/api'
import {
  PROVIDERS,
  PROVIDER_META,
  SAMPLE_REQUESTS,
  type GatewayRequest,
  avgLatency,
  cacheHitRate,
  costSaved,
  deriveGatewayStatus,
  filterRequests,
  providerCounts,
  totalRequests,
} from './aiGateway'

/**
 * AI Gateway pure helpers — the derived logic behind the /ai-gateway demo surface. Extracted +
 * unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: cache rate, savings,
 * averages and filtering are deterministic + provable here; the live surface is covered by
 * verify-ai-gateway.
 */

const mk = (provider: GatewayRequest['provider'], model: string, cached: boolean, latencyMs = 0, costUsd = 0, status: GatewayRequest['status'] = 'ok'): GatewayRequest => ({
  id: Math.random().toString(36).slice(2),
  ts: '00:00:00',
  provider,
  model,
  cached,
  latencyMs,
  status,
  costUsd,
})

describe('cacheHitRate', () => {
  it('is cached/total as a 1-decimal percent', () => {
    const r = [mk('openai', 'a', true), mk('openai', 'b', false), mk('openai', 'c', true), mk('openai', 'd', false)]
    expect(cacheHitRate(r)).toBe(50)
  })
  it('is 0 for an empty list', () => expect(cacheHitRate([])).toBe(0))
  it('matches the sample (6 of 12 cached)', () => expect(cacheHitRate(SAMPLE_REQUESTS)).toBe(50))
})

describe('costSaved', () => {
  it('sums the cost of cache-served requests', () => {
    const r = [mk('anthropic', 'a', true, 0, 0.02), mk('anthropic', 'b', false, 0, 0.02), mk('openai', 'c', true, 0, 0.015)]
    expect(costSaved(r)).toBe(0.035)
  })
})

describe('avgLatency', () => {
  it('is the rounded mean latency', () => {
    expect(avgLatency([mk('openai', 'a', false, 100), mk('openai', 'b', true, 10), mk('openai', 'c', false, 40)])).toBe(50) // 150/3
  })
  it('is 0 for an empty list', () => expect(avgLatency([])).toBe(0))
})

describe('providerCounts + totalRequests', () => {
  it('counts by provider + totals', () => {
    const r = [mk('anthropic', 'a', false), mk('anthropic', 'b', true), mk('deepseek', 'c', false), mk('workers-ai', 'd', true)]
    expect(totalRequests(r)).toBe(4)
    expect(providerCounts(r)).toEqual({ anthropic: 2, openai: 0, google: 0, deepseek: 1, 'workers-ai': 1 })
  })
})

describe('filterRequests', () => {
  const r = [
    mk('deepseek', 'deepseek-chat', false),
    mk('anthropic', 'claude-opus-4', true),
    mk('openai', 'gpt-4o', false),
    mk('deepseek', 'deepseek-chat', true),
  ]
  it("provider 'all' + empty query returns everything, order preserved", () => {
    expect(filterRequests(r, 'all', '')).toHaveLength(4)
    expect(filterRequests(r, 'all', '')[0].model).toBe('deepseek-chat')
  })
  it('filters by exact provider', () => {
    expect(filterRequests(r, 'deepseek', '')).toHaveLength(2)
    expect(filterRequests(r, 'openai', '').map((x) => x.model)).toEqual(['gpt-4o'])
  })
  it('query matches provider label + model case-insensitively', () => {
    expect(filterRequests(r, 'all', 'CLAUDE')).toHaveLength(1)
    expect(filterRequests(r, 'all', 'anthropic')).toHaveLength(1)
  })
  it('combines provider + query (AND)', () => {
    expect(filterRequests(r, 'deepseek', 'chat')).toHaveLength(2)
    expect(filterRequests(r, 'openai', 'claude')).toHaveLength(0)
  })
})

describe('metadata', () => {
  it('has a bg-kumo dot + label for every provider', () => {
    for (const p of PROVIDERS) {
      expect(PROVIDER_META[p].dot).toMatch(/^bg-kumo-/)
      expect(PROVIDER_META[p].label.length).toBeGreaterThan(0)
    }
  })
  it('SAMPLE_REQUESTS spans multiple providers + has cached + uncached', () => {
    const c = providerCounts(SAMPLE_REQUESTS)
    expect(PROVIDERS.filter((p) => c[p] > 0).length).toBeGreaterThanOrEqual(4)
    expect(SAMPLE_REQUESTS.some((r) => r.cached)).toBe(true)
    expect(SAMPLE_REQUESTS.some((r) => !r.cached)).toBe(true)
  })
})

describe('deriveGatewayStatus', () => {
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
    const s = deriveGatewayStatus(null, false)
    expect(s.state).toBe('loading')
    expect(s.balance).toBeNull()
  })
  it('is unavailable when the RPC returned nothing (fail-soft)', () => {
    expect(deriveGatewayStatus(null, true).state).toBe('unavailable')
  })
  it('reports Unlimited when limits are off', () => {
    const s = deriveGatewayStatus(mk({ unlimited: true, accountName: 'Acme', connected: true }), true)
    expect(s.state).toBe('unlimited')
    expect(s.headline).toBe('Unlimited')
    expect(s.sub).toContain('Acme')
  })
  it('reports metered daily usage + a percentage', () => {
    const s = deriveGatewayStatus(mk({ dailyUsed: 2500, dailyLimit: 10000, remaining: 7500, accountName: 'My CF' }), true)
    expect(s.state).toBe('metered')
    expect(s.headline).toBe('2,500 / 10,000')
    expect(s.sub).toContain('7,500 left today')
    expect(s.sub).toContain('My CF')
    expect(s.pct).toBe(25)
  })
  it('is div-0-safe on the usage percentage', () => {
    expect(deriveGatewayStatus(mk({ dailyUsed: 5, dailyLimit: 0 }), true).pct).toBeNull()
  })
  it('formats the balance when present, null otherwise', () => {
    expect(deriveGatewayStatus(mk({ balance: 12.5 }), true).balance).toBe('$12.50')
    expect(deriveGatewayStatus(mk({ balance: null }), true).balance).toBeNull()
  })
})
