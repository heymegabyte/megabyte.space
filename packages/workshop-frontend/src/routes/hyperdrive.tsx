import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowRight, Database, HardDrives, Lightning, MagnifyingGlass } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import {
  ENGINES,
  ENGINE_META,
  SAMPLE_CONFIGS,
  STATUS_META,
  type DbEngine,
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
} from '../hyperdrive'

/**
 * Hyperdrive — Cloudflare's edge connection-pooler + query-cache for EXTERNAL databases (Postgres / MySQL:
 * Neon, Supabase, RDS, PlanetScale). It makes your own DBs fast from Workers by pooling connections +
 * caching queries at the edge. DISTINCT from /storage (CF-native D1/KV/R2), /database (the D1 schema) and
 * /connections (integration accounts) — this is the pooled+cached proxy to external DBs. The signature
 * interactions: an engine filter + search narrow the configs (pure filterConfigs), and a per-config caching
 * toggle flips query caching on/off (pure applyCacheToggles). Cross-links Database + Storage.
 *
 * DEMO-LEVEL + HONEST: SAMPLE configs with MASKED hosts ("Preview · sample data"); the live binding (real
 * Hyperdrive configs + query analytics) is a later slice. Derived logic (counts, totals, cache hit) is unit-proven.
 */
export const Route = createFileRoute('/hyperdrive')({
  component: HyperdrivePage,
})

function HyperdrivePage() {
  useDocumentTitle('Hyperdrive')
  const navigate = useNavigate()
  const [engine, setEngine] = useState<DbEngine | 'all'>('all')
  const [query, setQuery] = useState('')
  const [toggles, setToggles] = useState<Record<string, boolean>>({})

  const base = useMemo(() => applyCacheToggles(SAMPLE_CONFIGS, toggles), [toggles])
  const counts = useMemo(() => engineCounts(base), [base])
  const visible = useMemo(() => filterConfigs(base, engine, query), [base, engine, query])
  const filtered = engine !== 'all' || query.trim() !== ''

  function toggleCache(id: string, next: boolean) {
    setToggles((t) => ({ ...t, [id]: next }))
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Configs', value: String(base.length) },
    { label: 'Queries · 24h', value: fmtCount(totalQueries(base)) },
    { label: 'Avg cache hit', value: `${avgCacheHit(base)}%`, dot: 'bg-kumo-success' },
    { label: 'Pooled conns', value: String(totalPooled(base)) },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Hyperdrive"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Hyperdrive</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Your external Postgres and MySQL databases, made fast from the edge — Hyperdrive pools connections and caches queries so Workers hit them in milliseconds.
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/database' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Database size={13} weight="bold" className="text-kumo-brand" />
            Database
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: '/storage' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <HardDrives size={13} weight="bold" className="text-kumo-brand" />
            Storage
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <Lightning size={13} weight="bold" className="text-kumo-brand" />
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

      {/* Controls: engine filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by engine">
          <FilterPill label="All" count={base.length} active={engine === 'all'} onClick={() => setEngine('all')} />
          {ENGINES.map((e) => (
            <FilterPill key={e} label={ENGINE_META[e].label} count={counts[e]} dot={ENGINE_META[e].dot} active={engine === e} onClick={() => setEngine(e)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search configs…"
            aria-label="Search configs"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      {/* Config list */}
      <section aria-label="Hyperdrive configs" className="mt-4 flex flex-col gap-3">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-6 py-16 text-center">
            <Lightning size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No configs match these filters.</p>
            <button type="button" onClick={() => { setEngine('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          visible.map((h) => <ConfigCard key={h.id} config={h} onToggle={toggleCache} />)
        )}
      </section>

      <p className="mt-4 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {base.length} · <button type="button" onClick={() => { setEngine('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{base.length} configs · {fmtCount(totalQueries(base))} queries in 24h · {avgCacheHit(base)}% avg cache hit · {totalPooled(base)} pooled connections.</>
        )}
      </p>
    </div>
  )
}

/** A single labeled latency bar — width ∝ the latency against the slowest (direct) baseline. The fill is
 * graphical (aria-hidden); the visible label + ms value carry the meaning for assistive tech (AA-safe). */
function LatencyBar({ label, ms, pct, tone }: { label: string; ms: number; pct: number; tone: 'edge' | 'direct' }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-10 shrink-0 text-[10px] text-kumo-inactive">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-kumo-tint" aria-hidden>
        <div
          className={`h-full rounded-full transition-[width] duration-700 ease-out ${tone === 'edge' ? 'bg-kumo-brand' : 'bg-kumo-inactive'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-12 shrink-0 text-right tabular-nums text-[10px] text-kumo-default">{ms}ms</span>
    </div>
  )
}

function ConfigCard({ config, onToggle }: { config: HyperdriveConfig; onToggle: (id: string, next: boolean) => void }) {
  const eng = ENGINE_META[config.engine]
  const st = STATUS_META[config.status]
  const speedup = speedupFactor(config)
  const edgePct = cachedBarPct(config)
  return (
    <article className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <span className={`h-2 w-2 shrink-0 rounded-full ${st.dot}`} />
        <span className="text-[14px] font-semibold text-kumo-strong">{config.name}</span>
        <span className={`inline-flex items-center gap-1 rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle`}>
          <span className={`h-1.5 w-1.5 rounded-full ${eng.dot}`} />
          {eng.label}
        </span>
        <span className="font-mono text-[11px] text-kumo-inactive">{config.host}</span>
        <span className="text-[12px] text-kumo-subtle">{st.label}</span>
        <button
          type="button"
          onClick={() => onToggle(config.id, !config.cachingEnabled)}
          aria-pressed={config.cachingEnabled}
          className={`press ml-auto inline-flex shrink-0 cursor-pointer items-center rounded-lg px-2.5 py-1.5 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${
            config.cachingEnabled ? 'border border-kumo-line text-kumo-default hover:bg-kumo-tint' : 'bg-kumo-brand font-semibold text-kumo-inverse hover:opacity-90'
          }`}
        >
          {config.cachingEnabled ? 'Disable' : 'Enable'}
        </button>
      </div>
      <p className="mt-2 tabular-nums text-[11px] text-kumo-inactive">
        Pool {config.poolSize} · cache {config.cacheHitPct}% · {fmtCount(config.queries24h)} queries/24h · p50 {config.p50Ms}ms / p99 {config.p99Ms}ms
      </p>

      {/* The value story: the SAME query's p50 WITH vs WITHOUT Hyperdrive's pooling+cache. Two bars
          (edge cyan vs direct neutral, width ∝ latency) make the speedup legible at a glance. */}
      <div className="mt-3 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-kumo-subtle">Edge vs direct · p50</span>
          {speedup > 0 ? (
            <span className="rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-kumo-default">{speedup}× faster</span>
          ) : (
            <span className="text-[10px] text-kumo-inactive">{config.cachingEnabled ? 'no cache gain' : 'caching off'}</span>
          )}
        </div>
        <LatencyBar label="edge" ms={config.p50Ms} pct={edgePct} tone="edge" />
        <LatencyBar label="direct" ms={config.directP50Ms} pct={100} tone="direct" />
      </div>
    </article>
  )
}
