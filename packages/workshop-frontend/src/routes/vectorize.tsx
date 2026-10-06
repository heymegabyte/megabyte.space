import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowRight, BookOpen, MagnifyingGlass, ShareNetwork } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  METRICS,
  METRIC_META,
  SAMPLE_INDEXES,
  type DistanceMetric,
  filterIndexes,
  formatBytes,
  metricCounts,
  topMatches,
  totalQueries,
  totalSize,
  totalVectors,
} from '../vectorize'

/**
 * Vectorize — vector indexes for semantic search / RAG (a new Resources panel). Each index embeds a
 * gadget's content + answers nearest-neighbour queries. Distinct from Database (SQL) + Knowledge
 * (collections): the embedding layer. The signature interactions: a metric filter + search narrow the
 * list (pure `filterIndexes`), clicking an index shows a sample similarity query + its scored matches,
 * and the surface cross-links to Knowledge.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE data; the live bridge (the Vectorize query/insert API)
 * is a later slice. Derived logic (totals, metric counts, match-sort) unit-proven in vectorize.test.ts.
 */
export const Route = createFileRoute('/vectorize')({
  component: VectorizePage,
})

function VectorizePage() {
  useDocumentTitle('Vectorize')
  const navigate = useNavigate()
  const [metric, setMetric] = useState<DistanceMetric | 'all'>('all')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(SAMPLE_INDEXES[0].id)

  const counts = useMemo(() => metricCounts(SAMPLE_INDEXES), [])
  const visible = useMemo(() => filterIndexes(SAMPLE_INDEXES, metric, query), [metric, query])
  const selected = useMemo(
    () => visible.find((i) => i.id === selectedId) ?? visible[0] ?? SAMPLE_INDEXES.find((i) => i.id === selectedId) ?? SAMPLE_INDEXES[0],
    [visible, selectedId],
  )
  const matches = useMemo(() => topMatches(selected), [selected])

  const headline: { label: string; value: string }[] = [
    { label: 'Indexes', value: String(SAMPLE_INDEXES.length) },
    { label: 'Vectors', value: totalVectors(SAMPLE_INDEXES).toLocaleString() },
    { label: 'Queries 24h', value: totalQueries(SAMPLE_INDEXES).toLocaleString() },
    { label: 'Size', value: formatBytes(totalSize(SAMPLE_INDEXES)) },
  ]
  const sMeta = METRIC_META[selected.metric]
  const detailStats = [
    { label: 'Dimensions', value: String(selected.dimensions) },
    { label: 'Vectors', value: selected.vectors.toLocaleString() },
    { label: 'Metric', value: sMeta.label },
    { label: 'Queries 24h', value: selected.queries24h.toLocaleString() },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Vectorize"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Vectorize</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Vector indexes for semantic search + RAG — embed a gadget's content, query by similarity.
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/context' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <BookOpen size={13} weight="bold" className="text-kumo-brand" />
            Knowledge
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <ShareNetwork size={13} weight="bold" className="text-kumo-brand" />
            Preview · sample data
          </span>
        </div>
      </header>

      {/* Stat strip */}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {headline.map((s) => (
          <li key={s.label} className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <p className="text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">{s.label}</p>
            <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.6px] tabular-nums text-kumo-strong">{s.value}</p>
          </li>
        ))}
      </ul>

      {/* Controls: metric filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by metric">
          <FilterPill label="All" count={SAMPLE_INDEXES.length} active={metric === 'all'} onClick={() => setMetric('all')} />
          {METRICS.map((m) => (
            <FilterPill key={m} label={METRIC_META[m].label} count={counts[m]} dot={METRIC_META[m].dot} active={metric === m} onClick={() => setMetric(m)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search index or gadget…"
            aria-label="Search vectorize"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Index list */}
        <section aria-label="Indexes" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <ShareNetwork size={24} weight="light" className="text-kumo-inactive" />
              <p className="text-[13px] text-kumo-subtle">No indexes match.</p>
              <button type="button" onClick={() => { setMetric('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
            </div>
          ) : (
            <ul>
              {visible.map((i) => {
                const meta = METRIC_META[i.metric]
                const active = i.id === selected.id
                return (
                  <li key={i.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(i.id)}
                      aria-pressed={active}
                      aria-label={`Index: ${i.name}`}
                      className={`flex w-full items-center gap-3 border-b border-kumo-line/70 px-4 py-3 text-left outline-none transition-colors last:border-b-0 focus-visible:ring-2 focus-visible:ring-kumo-ring ${active ? 'bg-kumo-fill' : 'hover:bg-kumo-fill/60'}`}
                    >
                      <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-mono text-[12px] font-medium text-kumo-default">{i.name}</span>
                        <span className="mt-0.5 block truncate text-[11px] text-kumo-inactive">{i.dimensions}d · {i.vectors.toLocaleString()} vectors · {i.gadget}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* Selected index detail — a sample similarity query + scored matches */}
        <aside aria-label={`Index: ${selected.name}`} className="flex min-w-0 flex-col gap-4 rounded-2xl border border-kumo-line bg-kumo-base p-5">
          <div className="min-w-0">
            <h2 className="truncate font-mono text-[15px] font-semibold tracking-[-0.2px] text-kumo-strong">{selected.name}</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-kumo-subtle">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${sMeta.dot}`} />
              {sMeta.label} · {formatBytes(selected.sizeBytes)} · {selected.gadget}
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

          {/* Sample similarity query + matches */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-kumo-subtle">Sample query</p>
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-kumo-line bg-kumo-fill/40 px-3 py-2">
              <MagnifyingGlass size={14} weight="bold" className="shrink-0 text-kumo-brand" />
              <span className="min-w-0 flex-1 truncate text-[13px] text-kumo-default">{selected.query}</span>
              <span className="shrink-0 text-[11px] text-kumo-inactive">top {matches.length}</span>
            </div>
            <ul className="mt-2 flex flex-col gap-1.5">
              {matches.map((m) => (
                <li key={m.id} className="rounded-xl border border-kumo-line px-3 py-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0 flex-1 text-[12px] leading-4 text-kumo-default">{m.text}</span>
                    <span className="shrink-0 tabular-nums text-[12px] font-semibold text-kumo-strong">{m.score.toFixed(2)}</span>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-kumo-tint">
                    <div className="h-full rounded-full bg-kumo-brand" style={{ width: `${Math.round(m.score * 100)}%` }} aria-hidden />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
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
