import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowRight, Cpu, HardDrives, MagnifyingGlass, Shapes } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import {
  STATUSES,
  STATUS_META,
  SAMPLE_NAMESPACES,
  type DoStatus,
  applyWake,
  filterNamespaces,
  formatBytes,
  statusCounts,
  totalInstances,
  totalStorage,
} from '../durableObjects'

/**
 * Durable Objects — stateful coordination primitives (a new Resources panel). Each Durable Object is a
 * single-threaded, addressable, STATEFUL object with its own SQLite storage; idle ones HIBERNATE.
 * Distinct from Compute (stateless Workers) + Storage (D1/KV/R2). The signature interactions: a status
 * filter + search narrow the namespace list (pure `filterNamespaces`), clicking a namespace shows its
 * instances, and the surface cross-links to Storage + Compute.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE data; the live bridge (the DO + Workers API) is a later
 * slice. Derived logic (counts, totals) unit-proven in durableObjects.test.ts.
 */
export const Route = createFileRoute('/durable-objects')({
  component: DurableObjectsPage,
})

function DurableObjectsPage() {
  useDocumentTitle('Durable Objects')
  const navigate = useNavigate()
  const [status, setStatus] = useState<DoStatus | 'all'>('all')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(SAMPLE_NAMESPACES[0].id)
  const [wokenIds, setWokenIds] = useState<string[]>([])

  // "Wake" flips a hibernated instance → active (pure applyWake, mirrors sandboxes' applyKill). All
  // reads derive from `base` so the detail reflects the wake. Pure — unit-proven in durableObjects.test.ts.
  const base = useMemo(() => applyWake(SAMPLE_NAMESPACES, wokenIds), [wokenIds])
  const counts = useMemo(() => statusCounts(base), [base])
  const visible = useMemo(() => filterNamespaces(base, status, query), [base, status, query])
  const selected = useMemo(
    () => visible.find((n) => n.id === selectedId) ?? visible[0] ?? base.find((n) => n.id === selectedId) ?? base[0],
    [visible, selectedId, base],
  )
  const sMeta = STATUS_META[selected.status]
  function wake(id: string) {
    setWokenIds((k) => [...new Set([...k, id])])
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Namespaces', value: String(base.length) },
    { label: 'Instances', value: totalInstances(base).toLocaleString() },
    { label: 'Active', value: String(counts.active), dot: STATUS_META.active.dot },
    { label: 'Storage', value: formatBytes(totalStorage(base)) },
  ]
  const detailStats = [
    { label: 'Instances', value: selected.instanceCount.toLocaleString() },
    { label: 'Storage', value: formatBytes(selected.storageBytes) },
    { label: 'Requests 24h', value: selected.requests24h.toLocaleString() },
    { label: 'Status', value: sMeta.label },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Durable Objects"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Durable Objects</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Stateful coordination — single-threaded, addressable objects with their own storage. Idle objects hibernate.
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/storage' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <HardDrives size={13} weight="bold" className="text-kumo-brand" />
            Storage
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: '/compute' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Cpu size={13} weight="bold" className="text-kumo-brand" />
            Compute
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <Shapes size={13} weight="bold" className="text-kumo-brand" />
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

      {/* Controls: status filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
          <FilterPill label="All" count={base.length} active={status === 'all'} onClick={() => setStatus('all')} />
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
            placeholder="Search class or gadget…"
            aria-label="Search durable objects"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Namespace list */}
        <section aria-label="Durable Objects" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <Shapes size={24} weight="light" className="text-kumo-inactive" />
              <p className="text-[13px] text-kumo-subtle">No namespaces match.</p>
              <button type="button" onClick={() => { setStatus('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
            </div>
          ) : (
            <ul>
              {visible.map((n) => {
                const meta = STATUS_META[n.status]
                const active = n.id === selected.id
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(n.id)}
                      aria-pressed={active}
                      aria-label={`Namespace: ${n.className}`}
                      className={`flex w-full items-center gap-3 border-b border-kumo-line/70 px-4 py-3 text-left outline-none transition-colors last:border-b-0 focus-visible:ring-2 focus-visible:ring-kumo-ring ${active ? 'bg-kumo-fill' : 'hover:bg-kumo-fill/60'}`}
                    >
                      <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-mono text-[12px] font-medium text-kumo-default">{n.className}</span>
                        <span className="mt-0.5 block truncate text-[11px] text-kumo-inactive">{n.gadget} · {n.instanceCount.toLocaleString()} instances</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* Selected namespace detail — its instances */}
        <aside aria-label={`Namespace: ${selected.className}`} className="flex min-w-0 flex-col gap-4 rounded-2xl border border-kumo-line bg-kumo-base p-5">
          <div className="min-w-0">
            <h2 className="truncate font-mono text-[15px] font-semibold tracking-[-0.2px] text-kumo-strong">{selected.className}</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-kumo-subtle">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${sMeta.dot}`} />
              {sMeta.label} · {selected.gadget} · SQLite-backed
            </p>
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

          {/* Sample instances */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-kumo-subtle">
              <span>Instances</span>
              <span className="font-medium normal-case text-kumo-inactive">showing {selected.instances.length} of {selected.instanceCount.toLocaleString()}</span>
            </div>
            <ul className="mt-2 flex flex-col gap-1.5">
              {selected.instances.map((inst) => {
                const meta = STATUS_META[inst.status]
                return (
                  <li key={inst.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-kumo-line px-3 py-2 font-mono text-[12px]">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                    <span className="min-w-0 flex-1 truncate text-kumo-default">{inst.id}</span>
                    <span className="shrink-0 rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] text-kumo-subtle">{inst.location}</span>
                    <span className="w-16 shrink-0 text-right tabular-nums text-kumo-inactive">{formatBytes(inst.storageBytes)}</span>
                    {/* last-active: when the DO last handled a request (hibernated = long-idle). */}
                    <span className="w-16 shrink-0 text-right text-[11px] text-kumo-inactive" title="Last active">{inst.lastActive}</span>
                    {inst.status === 'hibernated' && (
                      <button
                        type="button"
                        onClick={() => wake(inst.id)}
                        aria-label={`Wake ${inst.id}`}
                        className="press shrink-0 cursor-pointer rounded-md border border-kumo-line px-2 py-0.5 font-sans text-[11px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
                      >
                        Wake
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
