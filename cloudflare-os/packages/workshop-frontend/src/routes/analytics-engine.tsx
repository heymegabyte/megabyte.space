import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, ChartBar, ChartScatter, Copy, Database, MagnifyingGlass } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import { sparklinePoints } from '../analytics'
import {
  CACHE_HIT_PCT,
  CATEGORIES,
  CATEGORY_META,
  SAMPLE_DATASETS,
  SAMPLE_QUERY,
  SAMPLE_QUERY_ROWS,
  type DatasetCategory,
  type AnalyticsDataset,
  avgSamplingPct,
  categoryCounts,
  datasetVolumeTrend,
  filterDatasets,
  fmtCount,
  totalDataPoints,
} from '../analyticsEngine'

/**
 * Analytics Engine — Cloudflare's RAW telemetry layer (a NEW Resources panel): custom time-series event
 * datasets (writeDataPoint), with sampling + a SQL-over-events API. DISTINCT from /analytics (the visitor
 * FUNNEL) and /metrics (per-gadget latency) — this is the dataset/sampling/SQL PRIMITIVE those dashboards
 * are built on. The signature interactions: a category filter + search narrow the dataset list (pure
 * filterDatasets); a read-only sample SQL query shows the SQL-over-events capability. Cross-links Analytics
 * + Metrics.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE datasets + query; the live SQL API over the account's real
 * datasets is a later slice. Derived logic (counts, totals, sampling) is unit-proven.
 */
export const Route = createFileRoute('/analytics-engine')({
  component: AnalyticsEnginePage,
})

function AnalyticsEnginePage() {
  useDocumentTitle('Analytics Engine')
  const navigate = useNavigate()
  const [category, setCategory] = useState<DatasetCategory | 'all'>('all')
  const [query, setQuery] = useState('')
  const [copiedQuery, setCopiedQuery] = useState(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current) }, [])

  // Copy the sample SQL to the clipboard with a transient confirm. Fails quietly where the clipboard is
  // unavailable (insecure context / denied) — the query text stays visible to copy by hand; never throws.
  const copyQuery = useCallback(async () => {
    let ok = false
    try {
      await navigator.clipboard.writeText(SAMPLE_QUERY)
      ok = true
    } catch {
      /* clipboard blocked — fall through; no console noise */
    }
    setCopiedQuery(ok)
    if (copyTimer.current) clearTimeout(copyTimer.current)
    if (ok) copyTimer.current = setTimeout(() => setCopiedQuery(false), 1800)
  }, [])

  const counts = useMemo(() => categoryCounts(SAMPLE_DATASETS), [])
  const visible = useMemo(() => filterDatasets(SAMPLE_DATASETS, category, query), [category, query])
  const filtered = category !== 'all' || query.trim() !== ''

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Datasets', value: String(SAMPLE_DATASETS.length) },
    { label: 'Data points · 24h', value: fmtCount(totalDataPoints(SAMPLE_DATASETS)) },
    { label: 'Avg sampling', value: `${avgSamplingPct(SAMPLE_DATASETS)}%` },
    { label: 'HTTP cache hit', value: `${CACHE_HIT_PCT}%`, dot: 'bg-kumo-success' },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Analytics Engine"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Analytics Engine</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Cloudflare's raw telemetry layer — write custom time-series events, sample them, and query with SQL. The primitive your Analytics and Metrics dashboards are built on.
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/analytics' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <ChartBar size={13} weight="bold" className="text-kumo-brand" />
            Analytics
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <ChartScatter size={13} weight="bold" className="text-kumo-brand" />
            Preview · sample data
          </span>
        </div>
      </header>

      {/* Stat strip */}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {headline.map((s) => (
          <li key={s.label} className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <p className="flex items-center gap-1.5 text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">
              {s.dot && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${s.dot}`} />}
              {s.label}
            </p>
            <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.6px] tabular-nums text-kumo-strong">{s.value}</p>
          </li>
        ))}
      </ul>

      {/* Controls: category filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by category">
          <FilterPill label="All" count={SAMPLE_DATASETS.length} active={category === 'all'} onClick={() => setCategory('all')} />
          {CATEGORIES.map((c) => (
            <FilterPill key={c} label={CATEGORY_META[c].label} count={counts[c]} dot={CATEGORY_META[c].dot} active={category === c} onClick={() => setCategory(c)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search datasets…"
            aria-label="Search datasets"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      {/* Dataset list */}
      <section aria-label="Analytics Engine datasets" className="mt-4 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <ChartScatter size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No datasets match these filters.</p>
            <button type="button" onClick={() => { setCategory('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          <ul className="divide-y divide-kumo-line/60">
            {visible.map((d) => <DatasetRow key={d.id} ds={d} />)}
          </ul>
        )}
      </section>

      {/* Signature: a sample SQL-over-events query + results — the Analytics Engine SQL API. */}
      <section aria-label="Sample query" className="mt-4 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
        <div className="flex items-center gap-1.5 border-b border-kumo-line px-4 py-2.5">
          <Database size={13} weight="bold" className="text-kumo-brand" />
          <span className="text-[12px] font-semibold text-kumo-strong">Sample SQL query</span>
          <span className="hidden text-[11px] text-kumo-inactive sm:inline">· top routes by estimated traffic (last 24h)</span>
          <button
            type="button"
            onClick={copyQuery}
            title="Copy the SQL query to the clipboard"
            className={`press ml-auto inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${copiedQuery ? 'border-kumo-brand/40 bg-kumo-brand/15 text-kumo-brand' : 'border-kumo-line text-kumo-default hover:bg-kumo-tint'}`}
          >
            {copiedQuery ? <Check size={12} weight="bold" /> : <Copy size={12} weight="bold" />}
            <span className="min-w-[7ch] text-left">{copiedQuery ? 'Copied' : 'Copy query'}</span>
          </button>
        </div>
        <pre className="overflow-x-auto px-4 py-3 font-mono text-[11px] leading-[16px] text-kumo-subtle">{SAMPLE_QUERY}</pre>
        <table className="w-full border-t border-kumo-line text-[12px]">
          <thead>
            <tr className="text-kumo-inactive">
              <th className="px-4 py-2 text-left font-medium">route</th>
              <th className="px-4 py-2 text-right font-medium">requests</th>
              <th className="px-4 py-2 text-right font-medium">est_total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-kumo-line/60 font-mono">
            {SAMPLE_QUERY_ROWS.map((r) => (
              <tr key={r.route}>
                <td className="px-4 py-1.5 text-kumo-default">{r.route}</td>
                <td className="px-4 py-1.5 text-right tabular-nums text-kumo-subtle">{fmtCount(r.requests)}</td>
                <td className="px-4 py-1.5 text-right tabular-nums text-kumo-subtle">{fmtCount(r.estTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <p className="mt-3 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {SAMPLE_DATASETS.length} datasets · <button type="button" onClick={() => { setCategory('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{SAMPLE_DATASETS.length} datasets · {fmtCount(totalDataPoints(SAMPLE_DATASETS))} data points in 24h · {avgSamplingPct(SAMPLE_DATASETS)}% avg sampling · queryable with SQL.</>
        )}
      </p>
    </div>
  )
}

function DatasetRow({ ds }: { ds: AnalyticsDataset }) {
  const meta = CATEGORY_META[ds.category]
  // A deterministic, seeded 24h write-volume series (pure, unit-proven) → a crisp cyan sparkline.
  const trend = useMemo(() => datasetVolumeTrend(ds), [ds])
  const spark = sparklinePoints(trend, 56, 18)
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
      <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
      <span className="font-mono text-[13px] font-semibold text-kumo-strong">{ds.name}</span>
      <span className="rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">{meta.label}</span>
      <div className="ml-auto flex items-center gap-3">
        {/* 24h write-volume sparkline — a graphical readout of the dataset's shape; the numeric total beside
            it is the accessible value, so the svg is decorative (aria-hidden). */}
        <svg
          viewBox="0 0 56 18"
          width={56}
          height={18}
          preserveAspectRatio="none"
          aria-hidden
          className="ae-spark shrink-0 overflow-visible"
          shapeRendering="geometricPrecision"
        >
          <polygon points={`${spark} 56,18 0,18`} className="fill-kumo-brand/10" />
          <polyline
            points={spark}
            fill="none"
            className="stroke-kumo-brand"
            strokeWidth={1.25}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span className="tabular-nums text-[11px] text-kumo-inactive">
          {fmtCount(ds.dataPoints24h)} pts · {ds.samplingPct}% sampled · {ds.retentionDays}d retention · {ds.lastWrite}
        </span>
      </div>
    </li>
  )
}
