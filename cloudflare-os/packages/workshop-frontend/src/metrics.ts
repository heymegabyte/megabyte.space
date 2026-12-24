/**
 * Metrics data model + pure helpers (the per-gadget activity surface — the ResourcesPanel "Metrics"
 * card: "This gadget's activity + latency · Requests · errors · p95"). Distinct from /compute (edge
 * runtime: invocations/CPU/regions) and from the /admin workspace-level Metrics mock tab: this is
 * per-gadget time-series — requests / error-rate / p95 latency over a window, with a metric toggle
 * and a gadget selector. The route is a thin view; the derived logic (aggregation, trend, formatting)
 * is pure + unit-proven in metrics.test.ts.
 *
 * DEMO-LEVEL + HONEST: the per-gadget SERIES is SAMPLE ("sample series"); the live bridge (Workers
 * Analytics Engine / a metrics pipeline) is a later slice. DEPTH (fire-205): the "AI requests today"
 * band that anchors the series is LIVE — real getCloudflareUsage via summarizeUsage below.
 */

import type { CloudflareUsageInfo } from '@gadgets/workshop-shared/api'

export type MetricKind = 'requests' | 'errors' | 'latency'

export const METRIC_META: Record<MetricKind, { label: string; unit: string }> = {
  requests: { label: 'Requests', unit: '' },
  errors: { label: 'Error rate', unit: '%' },
  latency: { label: 'Latency p95', unit: 'ms' },
}

export const METRICS: MetricKind[] = ['requests', 'errors', 'latency']

export type GadgetMetric = {
  id: string
  name: string
  requests24h: number
  errorRate: number // percent
  p95ms: number
  series: Record<MetricKind, number[]> // 8-point time series per metric
}

/** Format a metric value with its unit (requests get thousands separators). Pure. */
export function formatMetric(kind: MetricKind, value: number): string {
  if (kind === 'requests') return value.toLocaleString()
  if (kind === 'errors') return `${value}%`
  return `${value} ms`
}

/** Total requests across all gadgets (24h). Pure. */
export function totalRequests(gadgets: GadgetMetric[]): number {
  return gadgets.reduce((n, g) => n + g.requests24h, 0)
}

/** Mean error rate across gadgets, 1 decimal (0 for an empty list). Pure. */
export function avgErrorRate(gadgets: GadgetMetric[]): number {
  if (gadgets.length === 0) return 0
  return Math.round((gadgets.reduce((n, g) => n + g.errorRate, 0) / gadgets.length) * 10) / 10
}

/** Mean p95 across gadgets, rounded (0 for an empty list). Pure. */
export function avgP95(gadgets: GadgetMetric[]): number {
  if (gadgets.length === 0) return 0
  return Math.round(gadgets.reduce((n, g) => n + g.p95ms, 0) / gadgets.length)
}

/**
 * The series to chart for a metric across a set of gadgets: requests SUM element-wise (total traffic),
 * errors/latency AVERAGE element-wise (rates don't sum). One gadget → its own series. Pure.
 */
export function aggregateSeries(gadgets: GadgetMetric[], kind: MetricKind): number[] {
  if (gadgets.length === 0) return []
  const len = gadgets[0].series[kind].length
  const out: number[] = []
  for (let i = 0; i < len; i++) {
    const sum = gadgets.reduce((n, g) => n + (g.series[kind][i] ?? 0), 0)
    out.push(kind === 'requests' ? sum : Math.round(sum / gadgets.length))
  }
  return out
}

/** Trend direction of a series (last vs first, ±5% band). Pure. */
export function trendDirection(series: number[]): 'up' | 'down' | 'flat' {
  if (series.length < 2) return 'flat'
  const first = series[0], last = series[series.length - 1]
  if (last > first * 1.05) return 'up'
  if (last < first * 0.95) return 'down'
  return 'flat'
}

/**
 * The LIVE AI-usage status that anchors the sample per-gadget series — derived from the REAL
 * CloudflareUsageInfo (AuthenticatedApi.getCloudflareUsage, the same RPC /billing + /ai-gateway read).
 * Metrics is about request activity, so this surfaces the ONE true activity number we have: today's AI
 * requests against the account limit. Fail-soft: loading / unavailable / unlimited (limits off) /
 * metered (used-of-limit, with a percentage for the bar). Pure — the DEPTH band runs entirely through
 * this (mirrors /ai-gateway's deriveGatewayStatus; metrics-framed copy). GUARANTEED non-empty:
 * getCloudflareUsage always resolves a real account state (unlimited or metered), never an empty
 * placeholder (unlike the fire-202 connected-accounts case).
 */
export type UsageSummary = {
  headline: string
  sub: string
  pct: number | null
  state: 'loading' | 'unavailable' | 'unlimited' | 'metered'
}

export function summarizeUsage(usage: CloudflareUsageInfo | null, loaded: boolean): UsageSummary {
  if (!loaded) return { headline: 'Loading…', sub: 'Reading your AI usage today', pct: null, state: 'loading' }
  if (!usage) return { headline: 'Unavailable', sub: "Couldn't read AI usage right now", pct: null, state: 'unavailable' }
  if (usage.unlimited || !usage.cloudflareLimitsEnabled) {
    return {
      headline: 'Unlimited',
      sub: usage.connected && usage.accountName ? `AI limits off · ${usage.accountName}` : 'AI request limits disabled',
      pct: null,
      state: 'unlimited',
    }
  }
  const pct = usage.dailyLimit > 0 ? Math.min(100, Math.round((usage.dailyUsed / usage.dailyLimit) * 100)) : null
  return {
    headline: `${usage.dailyUsed.toLocaleString('en-US')} / ${usage.dailyLimit.toLocaleString('en-US')}`,
    sub: `${usage.remaining.toLocaleString('en-US')} AI requests left today${usage.connected && usage.accountName ? ` · ${usage.accountName}` : ''}`,
    pct,
    state: 'metered',
  }
}

export const SAMPLE_GADGET_METRICS: GadgetMetric[] = [
  { id: 'g1', name: 'click-counter', requests24h: 128_400, errorRate: 0.1, p95ms: 9, series: { requests: [92, 88, 101, 110, 118, 124, 130, 128], errors: [0.1, 0.1, 0.2, 0.1, 0.1, 0.1, 0.1, 0.1], latency: [8, 9, 9, 10, 9, 9, 8, 9] } },
  { id: 'g2', name: 'lead-scorer', requests24h: 42_900, errorRate: 1.3, p95ms: 180, series: { requests: [40, 42, 38, 45, 60, 58, 44, 43], errors: [0.4, 0.5, 0.6, 0.9, 1.6, 2.1, 1.4, 1.3], latency: [120, 128, 140, 165, 190, 210, 185, 180] } },
  { id: 'g3', name: 'inbox-agent', requests24h: 88_100, errorRate: 0.05, p95ms: 48, series: { requests: [70, 72, 68, 80, 78, 90, 88, 88], errors: [0, 0.1, 0, 0.1, 0, 0.1, 0, 0.05], latency: [44, 46, 50, 48, 52, 49, 47, 48] } },
  { id: 'g4', name: 'booking-agent', requests24h: 23_700, errorRate: 0.03, p95ms: 32, series: { requests: [20, 22, 25, 28, 30, 27, 24, 24], errors: [0, 0, 0.1, 0, 0, 0.1, 0, 0.03], latency: [28, 30, 34, 32, 33, 31, 30, 32] } },
  { id: 'g5', name: 'media-orchestrator', requests24h: 15_200, errorRate: 0.13, p95ms: 240, series: { requests: [30, 35, 48, 52, 50, 46, 40, 38], errors: [0.1, 0.1, 0.2, 0.2, 0.1, 0.1, 0.1, 0.13], latency: [210, 225, 248, 260, 255, 240, 235, 240] } },
]
