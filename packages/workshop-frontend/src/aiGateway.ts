/**
 * AI Gateway data model + pure helpers (the AI-proxy surface — a NEW Resources panel). Every model
 * call a gadget makes routes through Cloudflare AI Gateway `megabyte-os` (CLAUDE.md: "AI models flow
 * through AI Gateway megabyte-os (Workers AI, keyless)"), which adds caching, rate-limiting, fallback,
 * cost tracking + logs. This surface shows the gateway's request log + per-provider rollup. Distinct
 * from /models (the catalog) and /billing (spend): this is the PROXY layer. The route is a thin view;
 * the derived logic (totals, cache rate, savings, filtering) is pure + unit-proven in aiGateway.test.ts.
 *
 * HYBRID + HONEST: the request log + per-provider rollup are SAMPLE traffic ("sample traffic"); the
 * Gateway-status band is LIVE — real daily AI usage + AI Gateway credit balance from
 * AuthenticatedApi.getCloudflareUsage (the same RPC /billing uses), via deriveGatewayStatus below.
 */

import type { CloudflareUsageInfo } from '@gadgets/workshop-shared/api'

export type GatewayProvider = 'anthropic' | 'openai' | 'google' | 'deepseek' | 'workers-ai'

export const PROVIDER_META: Record<GatewayProvider, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  anthropic: { label: 'Anthropic', dot: 'bg-kumo-brand' },
  openai: { label: 'OpenAI', dot: 'bg-kumo-success' },
  google: { label: 'Google', dot: 'bg-kumo-warning' },
  deepseek: { label: 'DeepSeek', dot: 'bg-kumo-inactive' },
  'workers-ai': { label: 'Workers AI', dot: 'bg-kumo-danger' },
}

export const PROVIDERS: GatewayProvider[] = ['anthropic', 'openai', 'google', 'deepseek', 'workers-ai']

export type GatewayRequest = {
  id: string
  ts: string
  provider: GatewayProvider
  model: string
  cached: boolean
  latencyMs: number
  status: 'ok' | 'error'
  costUsd: number // what the call would cost uncached
}

/** Total requests in the (sample) window. Pure. */
export function totalRequests(reqs: GatewayRequest[]): number {
  return reqs.length
}

/** Cache hit rate as a 1-decimal percent (0 for an empty list). Pure. */
export function cacheHitRate(reqs: GatewayRequest[]): number {
  if (reqs.length === 0) return 0
  const hits = reqs.filter((r) => r.cached).length
  return Math.round((hits / reqs.length) * 1000) / 10
}

/** Cost saved by cache = the cost of every request served from cache. Pure. */
export function costSaved(reqs: GatewayRequest[]): number {
  return Math.round(reqs.filter((r) => r.cached).reduce((n, r) => n + r.costUsd, 0) * 10000) / 10000
}

/** Mean latency across requests, rounded (0 for an empty list). Pure. */
export function avgLatency(reqs: GatewayRequest[]): number {
  if (reqs.length === 0) return 0
  return Math.round(reqs.reduce((n, r) => n + r.latencyMs, 0) / reqs.length)
}

/** Count requests by provider (for the rollup + per-provider filter counts). Pure. */
export function providerCounts(reqs: GatewayRequest[]): Record<GatewayProvider, number> {
  const counts: Record<GatewayProvider, number> = { anthropic: 0, openai: 0, google: 0, deepseek: 0, 'workers-ai': 0 }
  for (const r of reqs) counts[r.provider]++
  return counts
}

/**
 * Filter by provider ('all' = no provider filter) + a free-text query (case-insensitive substring over
 * provider label + model). Order preserved. Pure — the interactive log runs entirely through this.
 */
export function filterRequests(reqs: GatewayRequest[], provider: GatewayProvider | 'all', query: string): GatewayRequest[] {
  const q = query.trim().toLowerCase()
  return reqs.filter((r) => {
    if (provider !== 'all' && r.provider !== provider) return false
    if (!q) return true
    return `${PROVIDER_META[r.provider].label} ${r.model}`.toLowerCase().includes(q)
  })
}

/**
 * The LIVE AI Gateway status, derived from the real CloudflareUsageInfo (getCloudflareUsage). Resolves the
 * account's daily AI usage + AI Gateway credit balance into display-ready fields, handling the loading /
 * unavailable / unlimited / metered states (mirrors the /billing usage card so the two stay consistent).
 * Pure — this is the DEPTH data point: real numbers behind the sample traffic. Unit-proven in the test.
 */
export type GatewayLiveStatus = {
  headline: string
  sub: string
  pct: number | null
  balance: string | null
  state: 'loading' | 'unavailable' | 'unlimited' | 'metered'
}

export function deriveGatewayStatus(usage: CloudflareUsageInfo | null, loaded: boolean): GatewayLiveStatus {
  if (!loaded) return { headline: 'Loading…', sub: 'Reading your AI Gateway usage', pct: null, balance: null, state: 'loading' }
  if (!usage) return { headline: 'Usage unavailable', sub: 'Could not read usage right now', pct: null, balance: null, state: 'unavailable' }
  const balance = usage.balance !== null ? `$${usage.balance.toFixed(2)}` : null
  if (usage.unlimited || !usage.cloudflareLimitsEnabled) {
    return {
      headline: 'Unlimited',
      sub: usage.connected && usage.accountName ? `Limits off · ${usage.accountName}` : 'Limits disabled for this workspace',
      pct: null,
      balance,
      state: 'unlimited',
    }
  }
  const pct = usage.dailyLimit > 0 ? Math.min(100, Math.round((usage.dailyUsed / usage.dailyLimit) * 100)) : null
  return {
    headline: `${usage.dailyUsed.toLocaleString('en-US')} / ${usage.dailyLimit.toLocaleString('en-US')}`,
    sub: `${usage.remaining.toLocaleString('en-US')} left today${usage.connected && usage.accountName ? ` · ${usage.accountName}` : ''}`,
    pct,
    balance,
    state: 'metered',
  }
}

export const SAMPLE_REQUESTS: GatewayRequest[] = [
  { id: 'r1', ts: '14:02:51', provider: 'deepseek', model: 'deepseek-chat', cached: false, latencyMs: 820, status: 'ok', costUsd: 0.0004 },
  { id: 'r2', ts: '14:02:50', provider: 'anthropic', model: 'claude-opus-4', cached: true, latencyMs: 12, status: 'ok', costUsd: 0.021 },
  { id: 'r3', ts: '14:02:49', provider: 'deepseek', model: 'deepseek-chat', cached: true, latencyMs: 9, status: 'ok', costUsd: 0.0004 },
  { id: 'r4', ts: '14:02:48', provider: 'openai', model: 'gpt-4o', cached: false, latencyMs: 1_240, status: 'ok', costUsd: 0.015 },
  { id: 'r5', ts: '14:02:47', provider: 'anthropic', model: 'claude-opus-4', cached: false, latencyMs: 2_100, status: 'error', costUsd: 0 },
  { id: 'r6', ts: '14:02:46', provider: 'workers-ai', model: 'llama-4-scout', cached: false, latencyMs: 180, status: 'ok', costUsd: 0 },
  { id: 'r7', ts: '14:02:45', provider: 'deepseek', model: 'deepseek-chat', cached: true, latencyMs: 8, status: 'ok', costUsd: 0.0004 },
  { id: 'r8', ts: '14:02:44', provider: 'google', model: 'gemini-2.5-pro', cached: false, latencyMs: 940, status: 'ok', costUsd: 0.009 },
  { id: 'r9', ts: '14:02:43', provider: 'anthropic', model: 'claude-opus-4', cached: true, latencyMs: 11, status: 'ok', costUsd: 0.021 },
  { id: 'r10', ts: '14:02:42', provider: 'deepseek', model: 'deepseek-chat', cached: false, latencyMs: 760, status: 'ok', costUsd: 0.0004 },
  { id: 'r11', ts: '14:02:41', provider: 'workers-ai', model: 'llama-4-scout', cached: true, latencyMs: 6, status: 'ok', costUsd: 0 },
  { id: 'r12', ts: '14:02:40', provider: 'openai', model: 'gpt-4o', cached: true, latencyMs: 10, status: 'ok', costUsd: 0.015 },
]
