import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Cpu, MagnifyingGlass, Terminal } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import { useAuthenticatedApi } from '../AuthContext'
import {
  SAMPLE_WORKERS,
  STATUSES,
  STATUS_META,
  type ComputeStatus,
  type GadgetLike,
  avgP95,
  errorRate,
  filterCompute,
  statusCounts,
  summarizeComputeWorkers,
  totalErrors,
  totalInvocations,
} from '../compute'
import { accentBorder } from '../surfaceAccent'

/**
 * Compute — the edge runtime that runs your gadgets (the ResourcesPanel "Compute" card): each gadget
 * is a Cloudflare Worker, shown with invocations, CPU time (p50/p95), error rate, regions and a
 * request trend. The signature interactions: a status filter + search narrow the list (pure
 * `filterCompute`), clicking a worker opens its detail, and the detail links to its runtime Logs.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE data; the live bridge (Workers Analytics Engine) is a
 * later slice. Derived logic (error rate, averages, totals) unit-proven in compute.test.ts.
 */
export const Route = createFileRoute('/compute')({
  component: ComputePage,
})

function ComputePage() {
  useDocumentTitle('Compute')
  const navigate = useNavigate()
  const { authenticatedApi } = useAuthenticatedApi()
  const [status, setStatus] = useState<ComputeStatus | 'all'>('all')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(SAMPLE_WORKERS[0].id)

  // DEPTH: the live "your workers" band — the user's REAL gadgets (listWorkspaces), each deployed as a
  // Cloudflare Worker, fail-soft. Deepens the sample "Workers" stat below; the per-worker runtime
  // metrics stay sample (augment-not-replace). Pure summary (summarizeComputeWorkers, unit-proven).
  const [liveGadgets, setLiveGadgets] = useState<GadgetLike[] | null>(null)
  const [gadgetsLoaded, setGadgetsLoaded] = useState(false)
  useEffect(() => {
    let cancelled = false
    authenticatedApi
      .listWorkspaces()
      .then((g) => {
        if (!cancelled) {
          setLiveGadgets(g.map((x) => ({ title: x.title })))
          setGadgetsLoaded(true)
        }
      })
      .catch(() => {
        // Fail-soft: the sample runtime view stays fully usable; the band just reads "unavailable".
        if (!cancelled) setGadgetsLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [authenticatedApi])
  const liveWorkers = summarizeComputeWorkers(liveGadgets, gadgetsLoaded)

  const counts = useMemo(() => statusCounts(SAMPLE_WORKERS), [])
  const visible = useMemo(() => filterCompute(SAMPLE_WORKERS, status, query), [status, query])
  const selected = useMemo(
    () => visible.find((w) => w.id === selectedId) ?? visible[0] ?? SAMPLE_WORKERS.find((w) => w.id === selectedId) ?? SAMPLE_WORKERS[0],
    [visible, selectedId],
  )

  const errs = totalErrors(SAMPLE_WORKERS)
  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Workers', value: String(SAMPLE_WORKERS.length) },
    { label: 'Invocations 24h', value: totalInvocations(SAMPLE_WORKERS).toLocaleString() },
    { label: 'Avg p95', value: `${avgP95(SAMPLE_WORKERS)} ms` },
    { label: 'Errors 24h', value: errs.toLocaleString(), dot: errs > 0 ? 'bg-kumo-danger' : undefined },
  ]

  const sMeta = STATUS_META[selected.status]
  const detailStats = [
    { label: 'Invocations', value: selected.invocations24h.toLocaleString() },
    { label: 'CPU p50', value: `${selected.cpuP50ms} ms` },
    { label: 'CPU p95', value: `${selected.cpuP95ms} ms` },
    { label: 'Error rate', value: `${errorRate(selected)}%` },
  ]
  const trendMax = Math.max(1, ...selected.trend)

  return (
    <div
      tabIndex={0}
      aria-label="Compute"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Compute</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            The edge runtime your gadgets run on — Cloudflare Workers, global. Invocations, CPU time, errors and regions.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Cpu size={13} weight="bold" className="text-kumo-brand" />
          Live workers · sample runtime
        </span>
      </header>

      {/* DEPTH: the LIVE band — the user's REAL gadgets (listWorkspaces), each deployed as a Cloudflare Worker,
          deepening the sample "Workers" stat below (augment-not-replace). AA-safe: the brand dot is graphical;
          "Live" is a neutral high-contrast token (per the kumo-accent-text-not-aa lesson). */}
      <section aria-label="Live workers" className="mb-4 rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" aria-hidden />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· your workspaces deployed as Workers · sample runtime below</span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-[18px] font-semibold leading-none text-kumo-strong">{liveWorkers.headline}</p>
          <p className="text-[12px] text-kumo-subtle">{liveWorkers.sub}</p>
        </div>
      </section>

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

      {/* Controls: status filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
          <FilterPill label="All" count={SAMPLE_WORKERS.length} active={status === 'all'} onClick={() => setStatus('all')} />
          {STATUSES.map((s) => (
            <FilterPill key={s} label={STATUS_META[s].label} count={counts[s]} dot={STATUS_META[s].dot} active={status === s} onClick={() => setStatus(s)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search worker…"
            aria-label="Search compute"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Worker list */}
        <section aria-label="Workers" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <Cpu size={24} weight="light" className="text-kumo-inactive" />
              <p className="text-[13px] text-kumo-subtle">No workers match.</p>
              <button type="button" onClick={() => { setStatus('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
            </div>
          ) : (
            <ul>
              {visible.map((w) => {
                const meta = STATUS_META[w.status]
                const active = w.id === selected.id
                return (
                  <li key={w.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(w.id)}
                      aria-pressed={active}
                      aria-label={`Worker: ${w.name}`}
                      className={`flex w-full items-center gap-3 border-b border-l-2 border-kumo-line/70 px-4 py-3 text-left outline-none transition-colors last:border-b-0 focus-visible:ring-2 focus-visible:ring-kumo-ring ${accentBorder(meta.accent)} ${active ? 'bg-kumo-fill' : 'hover:bg-kumo-fill/60'}`}
                    >
                      <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-mono text-[12px] font-medium text-kumo-default">{w.name}</span>
                        <span className="mt-0.5 block truncate text-[11px] text-kumo-inactive">{w.invocations24h.toLocaleString()} inv · p95 {w.cpuP95ms}ms · {errorRate(w)}% err</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* Selected worker detail */}
        <aside aria-label={`Worker: ${selected.name}`} className="flex min-w-0 flex-col gap-4 rounded-2xl border border-kumo-line bg-kumo-base p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate font-mono text-[15px] font-semibold tracking-[-0.2px] text-kumo-strong">{selected.name}</h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-kumo-subtle">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${sMeta.dot}`} />
                {sMeta.label} · {selected.regions.toLocaleString()} regions · Cloudflare Workers
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ to: '/logs' })}
              className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
            >
              <Terminal size={13} weight="bold" className="text-kumo-brand" />
              View logs
              <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
            </button>
          </div>

          {/* Detail stats */}
          <ul className="grid grid-cols-4 gap-2 border-t border-kumo-line pt-3">
            {detailStats.map((s) => (
              <li key={s.label}>
                <p className="text-[11px] font-medium text-kumo-subtle">{s.label}</p>
                <p className="mt-1 text-[16px] font-semibold tabular-nums leading-none text-kumo-strong">{s.value}</p>
              </li>
            ))}
          </ul>

          {/* Request trend sparkline */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-kumo-subtle">Requests (last 7 intervals)</p>
            <div className="mt-2 flex h-20 items-end gap-1.5">
              {selected.trend.map((v, i) => (
                <div key={i} className="min-w-0 flex-1 rounded-t bg-kumo-brand/70 transition-[height]" style={{ height: `${Math.max(4, (v / trendMax) * 100)}%` }} aria-hidden />
              ))}
            </div>
            <p className="mt-2 text-[11px] text-kumo-inactive">
              {selected.invocations24h.toLocaleString()} invocations · p50 {selected.cpuP50ms}ms / p95 {selected.cpuP95ms}ms · {selected.errors24h.toLocaleString()} errors in 24h.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
