import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Cube, CurrencyDollar, Gauge, MagnifyingGlass, Receipt } from '@phosphor-icons/react'
import type { CloudflareUsageInfo } from '@gadgets/workshop-shared/api'
import { useAuthenticatedApi } from '../AuthContext'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  PROVIDERS,
  PROVIDER_META,
  SAMPLE_REQUESTS,
  type GatewayProvider,
  avgLatency,
  cacheHitRate,
  costSaved,
  deriveGatewayStatus,
  filterRequests,
  providerCounts,
  totalRequests,
} from '../aiGateway'

/**
 * AI Gateway — the proxy every model call routes through (Cloudflare AI Gateway `megabyte-os`; a new
 * Resources panel). It adds caching, rate-limiting, fallback + cost tracking, so this surface shows
 * the request log + per-provider rollup. Distinct from /models (catalog) and /billing (spend): this is
 * the PROXY layer. The signature interactions: a provider filter + search narrow the log (pure
 * `filterRequests`); cached requests are flagged (that's the savings); cross-links to Models + Costs.
 *
 * HYBRID + HONEST: the Gateway-status band is LIVE — real daily AI usage + AI Gateway credit balance
 * from getCloudflareUsage (the same RPC /billing uses), fail-soft; the per-provider rollup + request log
 * are SAMPLE traffic (the per-request analytics API is a later slice). Derived logic (cache rate, savings,
 * averages, the live-status resolution) unit-proven in aiGateway.test.ts.
 */
export const Route = createFileRoute('/ai-gateway')({
  component: AiGatewayPage,
})

function AiGatewayPage() {
  useDocumentTitle('AI Gateway')
  const navigate = useNavigate()
  const { authenticatedApi } = useAuthenticatedApi()
  const [provider, setProvider] = useState<GatewayProvider | 'all'>('all')
  const [query, setQuery] = useState('')
  const [usage, setUsage] = useState<CloudflareUsageInfo | null>(null)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    let cancelled = false
    // LIVE: real daily AI usage + AI Gateway credit balance (the same RPC /billing uses). Fail-soft.
    authenticatedApi.getCloudflareUsage()
      .then((u) => { if (!cancelled) { setUsage(u); setLoaded(true) } })
      .catch(() => { if (!cancelled) setLoaded(true) })
    return () => { cancelled = true }
  }, [authenticatedApi])
  const status = deriveGatewayStatus(usage, loaded)

  const counts = useMemo(() => providerCounts(SAMPLE_REQUESTS), [])
  const visible = useMemo(() => filterRequests(SAMPLE_REQUESTS, provider, query), [provider, query])
  const filtered = provider !== 'all' || query.trim() !== ''

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Requests', value: totalRequests(SAMPLE_REQUESTS).toLocaleString() },
    { label: 'Cache hit rate', value: `${cacheHitRate(SAMPLE_REQUESTS)}%`, dot: 'bg-kumo-success' },
    { label: 'Cost saved', value: `$${costSaved(SAMPLE_REQUESTS).toFixed(4)}` },
    { label: 'Avg latency', value: `${avgLatency(SAMPLE_REQUESTS)} ms` },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="AI Gateway"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">AI Gateway</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Every model call routes through the gateway — caching, rate-limits, fallback and cost tracking across providers.
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/models' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Cube size={13} weight="bold" className="text-kumo-brand" />
            Models
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: '/billing' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Receipt size={13} weight="bold" className="text-kumo-brand" />
            Costs
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <Gauge size={13} weight="bold" className="text-kumo-brand" />
            Live usage · sample traffic
          </span>
        </div>
      </header>

      {/* LIVE Gateway status — REAL data from getCloudflareUsage (the same RPC /billing uses), not sample.
          Leads with the real numbers; the per-provider rollup + request log below are sample traffic. */}
      <section aria-label="Live gateway status" className="rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          {/* brand DOT is graphical (AA-exempt); the "Live" word is a neutral token (per kumo-accent-text-not-aa). */}
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· from your Cloudflare account</span>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
          <div>
            <p className="flex items-center gap-1.5 text-[12px] font-medium text-kumo-subtle">
              <CurrencyDollar size={13} weight="bold" className="text-kumo-brand" />
              AI Gateway balance
            </p>
            <p className="mt-1 text-[22px] font-semibold leading-none tabular-nums text-kumo-strong">{status.balance ?? 'Not tracked'}</p>
          </div>
          <div>
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-kumo-subtle">Daily AI usage</span>
              <span className="tabular-nums font-medium text-kumo-default">{status.headline}</span>
            </div>
            {status.pct !== null && (
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-kumo-tint" role="presentation">
                <div className="h-full rounded-full bg-kumo-brand" style={{ width: `${Math.max(2, status.pct)}%` }} />
              </div>
            )}
            <p className="mt-1.5 text-[11px] text-kumo-inactive">{status.sub}</p>
          </div>
        </div>
      </section>

      {/* Stat strip — sample per-provider rollup */}
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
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

      {/* Controls: provider filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by provider">
          <FilterPill label="All" count={SAMPLE_REQUESTS.length} active={provider === 'all'} onClick={() => setProvider('all')} />
          {PROVIDERS.map((p) => (
            <FilterPill key={p} label={PROVIDER_META[p].label} count={counts[p]} dot={PROVIDER_META[p].dot} active={provider === p} onClick={() => setProvider(p)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search provider or model…"
            aria-label="Search gateway"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      {/* Request log */}
      <section aria-label="Gateway requests" className="mt-4 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <Gauge size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No requests match these filters.</p>
            <button type="button" onClick={() => { setProvider('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          <ul className="divide-y divide-kumo-line/60 font-mono">
            {visible.map((r) => {
              const meta = PROVIDER_META[r.provider]
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-[12px]">
                  <span className="shrink-0 tabular-nums text-kumo-inactive">{r.ts}</span>
                  <span className="inline-flex shrink-0 items-center gap-1.5">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                    <span className="not-italic text-kumo-subtle">{meta.label}</span>
                  </span>
                  <span className="min-w-0 flex-1 truncate text-kumo-default">{r.model}</span>
                  {r.cached ? (
                    <span className="shrink-0 rounded-full bg-kumo-success/15 px-1.5 py-0.5 text-[10px] font-medium text-kumo-default">Cached</span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">Live</span>
                  )}
                  {r.status === 'error' && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-kumo-default">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-kumo-danger" />
                      error
                    </span>
                  )}
                  <span className="w-16 shrink-0 text-right tabular-nums text-kumo-inactive">{r.latencyMs.toLocaleString()}ms</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <p className="mt-3 px-1 font-sans text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {SAMPLE_REQUESTS.length} requests · <button type="button" onClick={() => { setProvider('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{SAMPLE_REQUESTS.length} requests · {cacheHitRate(SAMPLE_REQUESTS)}% served from cache · ${costSaved(SAMPLE_REQUESTS).toFixed(4)} saved.</>
        )}
      </p>
    </div>
  )
}

function FilterPill({ label, count, dot, active, onClick }: { label: string; count: number; dot?: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${
        active ? 'border-kumo-line bg-kumo-fill text-kumo-strong' : 'border-transparent text-kumo-subtle hover:bg-kumo-tint hover:text-kumo-default'
      }`}
    >
      {dot && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />}
      {label}
      <span className="tabular-nums text-kumo-inactive">{count}</span>
    </button>
  )
}
