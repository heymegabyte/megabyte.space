import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowClockwise, MagnifyingGlass, Queue } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  MESSAGE_META,
  SAMPLE_QUEUES,
  STATUSES,
  STATUS_META,
  type QueueStatus,
  filterQueues,
  statusCounts,
  totalDepth,
  totalDlq,
} from '../queues'

/**
 * Queues — the async work your gadgets enqueue (Cloudflare Queues; the ResourcesPanel "Queues" card).
 * Each queue shows its depth, throughput, oldest waiting message, dead-letter count and consumer
 * health. The signature interactions: a status filter + search narrow the list (pure `filterQueues`),
 * clicking a queue opens its message/DLQ detail, and "Retry failed" replays its dead-letter messages.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE data; the live bridge (Cloudflare Queues consumers +
 * the Queues API) is a later slice. Derived logic unit-proven in queues.test.ts.
 */
export const Route = createFileRoute('/queues')({
  component: QueuesPage,
})

function QueuesPage() {
  useDocumentTitle('Queues')
  const [status, setStatus] = useState<QueueStatus | 'all'>('all')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(SAMPLE_QUEUES[0].id)
  const [retried, setRetried] = useState<Record<string, true>>({})

  const counts = useMemo(() => statusCounts(SAMPLE_QUEUES), [])
  const visible = useMemo(() => filterQueues(SAMPLE_QUEUES, status, query), [status, query])
  const selected = useMemo(
    () => visible.find((q) => q.id === selectedId) ?? visible[0] ?? SAMPLE_QUEUES.find((q) => q.id === selectedId) ?? SAMPLE_QUEUES[0],
    [visible, selectedId],
  )

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Queues', value: String(SAMPLE_QUEUES.length) },
    { label: 'Backlogged', value: String(counts.backlogged), dot: STATUS_META.backlogged.dot },
    { label: 'Messages', value: totalDepth(SAMPLE_QUEUES).toLocaleString() },
    { label: 'Dead-letter', value: String(totalDlq(SAMPLE_QUEUES)), dot: totalDlq(SAMPLE_QUEUES) > 0 ? 'bg-kumo-danger' : undefined },
  ]

  const detailStats = [
    { label: 'Depth', value: selected.depth.toLocaleString() },
    { label: 'Throughput', value: `${selected.throughputPerMin}/min` },
    { label: 'Oldest', value: selected.oldestAge },
    { label: 'DLQ', value: String(selected.dlq) },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Queues"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Queues</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Async work your gadgets enqueue — depth, throughput, dead-letter and consumer health across every queue.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Queue size={13} weight="bold" className="text-kumo-brand" />
          Preview · sample data
        </span>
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
          <FilterPill label="All" count={SAMPLE_QUEUES.length} active={status === 'all'} onClick={() => setStatus('all')} />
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
            placeholder="Search queue or gadget…"
            aria-label="Search queues"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Queue list */}
        <section aria-label="Queues list" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <Queue size={24} weight="light" className="text-kumo-inactive" />
              <p className="text-[13px] text-kumo-subtle">No queues match.</p>
              <button type="button" onClick={() => { setStatus('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
            </div>
          ) : (
            <ul>
              {visible.map((q) => {
                const meta = STATUS_META[q.status]
                const active = q.id === selected.id
                return (
                  <li key={q.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(q.id)}
                      aria-pressed={active}
                      aria-label={`Queue: ${q.name}`}
                      className={`flex w-full items-center gap-3 border-b border-kumo-line/70 px-4 py-3 text-left outline-none transition-colors last:border-b-0 focus-visible:ring-2 focus-visible:ring-kumo-ring ${active ? 'bg-kumo-fill' : 'hover:bg-kumo-fill/60'}`}
                    >
                      <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-mono text-[12px] font-medium text-kumo-default">{q.name}</span>
                        <span className="mt-0.5 block truncate text-[11px] text-kumo-inactive">{q.consumer} · {q.depth.toLocaleString()} waiting</span>
                      </span>
                      {q.dlq > 0 && <span className="shrink-0 rounded-full bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-kumo-default">{q.dlq} DLQ</span>}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* Selected queue detail */}
        <aside aria-label={`Queue: ${selected.name}`} className="flex min-w-0 flex-col gap-4 rounded-2xl border border-kumo-line bg-kumo-base p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate font-mono text-[15px] font-semibold tracking-[-0.2px] text-kumo-strong">{selected.name}</h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-kumo-subtle">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_META[selected.status].dot}`} />
                {STATUS_META[selected.status].label} · consumed by {selected.consumer}
              </p>
            </div>
            {selected.dlq > 0 && (
              retried[selected.id] ? (
                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-kumo-subtle">
                  <ArrowClockwise size={13} weight="bold" className="animate-spin text-kumo-brand" />
                  Retrying…
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setRetried((r) => ({ ...r, [selected.id]: true }))}
                  className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
                >
                  <ArrowClockwise size={13} weight="bold" />
                  Retry {selected.dlq} failed
                </button>
              )
            )}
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

          {/* Recent messages */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-kumo-subtle">Recent messages</p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {selected.messages.map((m) => {
                const meta = MESSAGE_META[m.status]
                return (
                  <li key={m.id} className="flex items-start gap-2.5 rounded-xl border border-kumo-line px-3 py-2 font-mono text-[12px]">
                    <span className="shrink-0 pt-0.5 tabular-nums text-kumo-inactive">{m.ts}</span>
                    <span className="inline-flex w-[76px] shrink-0 items-center gap-1.5 pt-0.5">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-kumo-subtle">{meta.label}</span>
                    </span>
                    <span className="min-w-0 flex-1 break-words text-kumo-default">{m.body}</span>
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
