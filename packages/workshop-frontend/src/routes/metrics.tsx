import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, Broadcast, ChartLineUp, Cpu, Minus } from '@phosphor-icons/react'
import type { CloudflareUsageInfo } from '@gadgets/workshop-shared/api'
import { useDocumentTitle } from '../useDocumentTitle'
import { useAuthenticatedApi } from '../AuthContext'
import {
  METRICS,
  METRIC_META,
  SAMPLE_GADGET_METRICS,
  type MetricKind,
  aggregateSeries,
  avgErrorRate,
  avgP95,
  formatMetric,
  summarizeUsage,
  totalRequests,
  trendDirection,
} from '../metrics'

/**
 * Metrics — per-gadget activity over time (the ResourcesPanel "Metrics" card): requests, error-rate
 * and p95 latency as a trend you can slice by gadget. Distinct from /compute (runtime) and the /admin
 * workspace-level mock tab. The signature interactions: a metric toggle + a gadget selector re-draw
 * the chart (pure `aggregateSeries`); the surface cross-links to Analytics + Compute.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE series; the live bridge (Workers Analytics Engine) is a
 * later slice. Derived logic (aggregation, trend, formatting) unit-proven in metrics.test.ts.
 */
export const Route = createFileRoute('/metrics')({
  component: MetricsPage,
})

const TREND_ICON = { up: ArrowUp, down: ArrowDown, flat: Minus }

function MetricsPage() {
  useDocumentTitle('Metrics')
  const navigate = useNavigate()
  const { authenticatedApi } = useAuthenticatedApi()
  const [metric, setMetric] = useState<MetricKind>('requests')
  const [gadgetId, setGadgetId] = useState<string>('all')
  const [usage, setUsage] = useState<CloudflareUsageInfo | null>(null)
  const [usageLoaded, setUsageLoaded] = useState(false)
  useEffect(() => {
    let cancelled = false
    // LIVE (DEPTH): the REAL account-wide daily AI usage (getCloudflareUsage) — the one true activity
    // number. Fail-soft; always resolves a real account state (unlimited or metered), never empty.
    authenticatedApi.getCloudflareUsage()
      .then((u) => { if (!cancelled) { setUsage(u); setUsageLoaded(true) } })
      .catch(() => { if (!cancelled) setUsageLoaded(true) })
    return () => { cancelled = true }
  }, [authenticatedApi])
  const usageSummary = summarizeUsage(usage, usageLoaded)

  const selectedGadgets = useMemo(
    () => (gadgetId === 'all' ? SAMPLE_GADGET_METRICS : SAMPLE_GADGET_METRICS.filter((g) => g.id === gadgetId)),
    [gadgetId],
  )
  const series = useMemo(() => aggregateSeries(selectedGadgets, metric), [selectedGadgets, metric])
  const chartMax = Math.max(1, ...series)
  const gadgetLabel = gadgetId === 'all' ? 'All gadgets' : (SAMPLE_GADGET_METRICS.find((g) => g.id === gadgetId)?.name ?? 'All gadgets')
  const latest = series.length ? series[series.length - 1] : 0
  const mMeta = METRIC_META[metric]

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Requests 24h', value: totalRequests(SAMPLE_GADGET_METRICS).toLocaleString() },
    { label: 'Avg error rate', value: `${avgErrorRate(SAMPLE_GADGET_METRICS)}%` },
    { label: 'Avg p95', value: `${avgP95(SAMPLE_GADGET_METRICS)} ms` },
    { label: 'Gadgets', value: String(SAMPLE_GADGET_METRICS.length) },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Metrics"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Metrics</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Per-gadget activity over time — requests, error rate and p95 latency. Slice by gadget and metric.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Broadcast size={13} weight="bold" className="text-kumo-brand" />
          Live AI usage · sample series
        </span>
      </header>

      {/* LIVE AI usage — the REAL account-wide daily AI-request usage (getCloudflareUsage), the one true
          activity number anchoring the sample per-gadget series below (DEPTH, fire-205). */}
      <section aria-label="Live AI usage" className="rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          {/* brand DOT is graphical (AA-exempt); the "Live" word is a neutral token (per kumo-accent-text-not-aa). */}
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· AI requests today</span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-[18px] font-semibold leading-none tabular-nums text-kumo-strong">{usageSummary.headline}</p>
          <p className="text-[12px] text-kumo-subtle">{usageSummary.sub}</p>
        </div>
        {usageSummary.pct !== null && (
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-kumo-fill" aria-hidden>
            <div className="h-full rounded-full bg-kumo-brand transition-[width]" style={{ width: `${usageSummary.pct}%` }} />
          </div>
        )}
      </section>

      {/* Stat strip — sample per-gadget series */}
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {headline.map((s) => (
          <li key={s.label} className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <p className="text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">{s.label}</p>
            <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.6px] tabular-nums text-kumo-strong">{s.value}</p>
          </li>
        ))}
      </ul>

      {/* Controls: metric toggle + gadget selector + cross-links */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Metric">
          {METRICS.map((m) => (
            <Pill key={m} label={METRIC_META[m].label} active={metric === m} onClick={() => setMetric(m)} />
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigate({ to: '/analytics' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <ChartLineUp size={13} weight="bold" className="text-kumo-brand" />
            Full analytics
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: '/compute' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Cpu size={13} weight="bold" className="text-kumo-brand" />
            Runtime
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
        </div>
      </div>

      {/* Gadget selector */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="Gadget">
        <Pill label="All gadgets" active={gadgetId === 'all'} onClick={() => setGadgetId('all')} />
        {SAMPLE_GADGET_METRICS.map((g) => (
          <Pill key={g.id} label={g.name} active={gadgetId === g.id} onClick={() => setGadgetId(g.id)} mono />
        ))}
      </div>

      {/* Chart */}
      <section aria-label="Metric chart" className="mt-4 rounded-2xl border border-kumo-line bg-kumo-base p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[14px] font-semibold text-kumo-strong">
            <span className="font-mono">{gadgetLabel}</span> · {mMeta.label}
          </h2>
          <span className="text-[13px] font-semibold tabular-nums text-kumo-default">
            {formatMetric(metric, latest)} <span className="text-[11px] font-medium text-kumo-inactive">latest</span>
          </span>
        </div>
        <div className="mt-4 flex h-40 items-end gap-2">
          {series.map((v, i) => (
            <div key={i} className="min-w-0 flex-1 rounded-t bg-kumo-brand/70 transition-[height]" style={{ height: `${Math.max(3, (v / chartMax) * 100)}%` }} aria-hidden />
          ))}
        </div>
        <p className="mt-2 text-[11px] text-kumo-inactive">Last 8 intervals · {mMeta.label.toLowerCase()}{mMeta.unit ? ` (${mMeta.unit})` : ''}.</p>
      </section>

      {/* Per-gadget table */}
      <section aria-label="Per-gadget metrics" className="mt-4 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
        <div className="grid grid-cols-[minmax(0,1fr)_80px_72px_72px_28px] gap-2 border-b border-kumo-line px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-kumo-subtle">
          <span>Gadget</span><span className="text-right">Requests</span><span className="text-right">Err %</span><span className="text-right">p95</span><span className="text-right">Trend</span>
        </div>
        <ul>
          {SAMPLE_GADGET_METRICS.map((g) => {
            const dir = trendDirection(g.series.requests)
            const TrendIcon = TREND_ICON[dir]
            return (
              <li key={g.id}>
                <button
                  type="button"
                  onClick={() => setGadgetId(g.id)}
                  aria-label={`Metrics for ${g.name}`}
                  className={`grid w-full grid-cols-[minmax(0,1fr)_80px_72px_72px_28px] items-center gap-2 border-b border-kumo-line/60 px-4 py-2.5 text-left outline-none transition-colors last:border-b-0 focus-visible:ring-2 focus-visible:ring-kumo-ring ${gadgetId === g.id ? 'bg-kumo-fill' : 'hover:bg-kumo-fill/60'}`}
                >
                  <span className="truncate font-mono text-[12px] font-medium text-kumo-default">{g.name}</span>
                  <span className="text-right text-[12px] tabular-nums text-kumo-subtle">{g.requests24h.toLocaleString()}</span>
                  <span className="text-right text-[12px] tabular-nums text-kumo-subtle">{g.errorRate}%</span>
                  <span className="text-right text-[12px] tabular-nums text-kumo-subtle">{g.p95ms}ms</span>
                  <span className="flex justify-end text-kumo-inactive" title={`Trend: ${dir}`}>
                    <TrendIcon size={13} weight="bold" aria-label={`Trend ${dir}`} />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

function Pill({ label, active, onClick, mono }: { label: string; active: boolean; onClick: () => void; mono?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`press inline-flex cursor-pointer items-center rounded-lg border px-2.5 py-1.5 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${mono ? 'font-mono text-[11px]' : ''} ${
        active ? 'border-kumo-line bg-kumo-fill text-kumo-strong' : 'border-transparent text-kumo-subtle hover:bg-kumo-tint hover:text-kumo-default'
      }`}
    >
      {label}
    </button>
  )
}
