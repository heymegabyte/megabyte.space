import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { MagnifyingGlass, Terminal } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  LEVELS,
  LEVEL_META,
  SAMPLE_LOGS,
  type LogLevel,
  filterLogs,
  levelCounts,
  uniqueSources,
} from '../logs'

/**
 * Logs — the live runtime-logs tail (PROJECTSITES-ABSORPTION § Admin "what an admin can see live",
 * and the Editor Resources "Logs" panel). Every gadget run streams console output + structured
 * events; filter by level + search to watch what the edge is doing. Level filter + search are the
 * signature interactions — both run through the pure `filterLogs` (unit-proven in logs.test.ts).
 *
 * DEMO-LEVEL + HONEST: a clearly-labeled SAMPLE stream; the live bridge (a tail Worker streamed over
 * a WebSocket per run) is a later slice. The "Live / Paused" toggle flips the stream's display state.
 */
export const Route = createFileRoute('/logs')({
  component: LogsPage,
})

function LogsPage() {
  useDocumentTitle('Logs')
  const [level, setLevel] = useState<LogLevel | 'all'>('all')
  const [query, setQuery] = useState('')
  const [live, setLive] = useState(true)

  const counts = useMemo(() => levelCounts(SAMPLE_LOGS), [])
  const sources = useMemo(() => uniqueSources(SAMPLE_LOGS), [])
  const visible = useMemo(() => filterLogs(SAMPLE_LOGS, level, query), [level, query])
  const filtered = level !== 'all' || query.trim() !== ''

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Lines', value: String(SAMPLE_LOGS.length) },
    { label: 'Errors', value: String(counts.error), dot: LEVEL_META.error.dot },
    { label: 'Warnings', value: String(counts.warn), dot: LEVEL_META.warn.dot },
    { label: 'Sources', value: String(sources) },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Logs"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Logs</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Live runtime logs + console output from every gadget run — filter by level or search to see what the edge is doing.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Terminal size={13} weight="bold" className="text-kumo-brand" />
          Preview · sample stream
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

      {/* Controls: level filter + search + live toggle */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by level">
          <FilterPill label="All" count={SAMPLE_LOGS.length} active={level === 'all'} onClick={() => setLevel('all')} />
          {LEVELS.map((lv) => (
            <FilterPill
              key={lv}
              label={LEVEL_META[lv].label}
              count={counts[lv]}
              dot={LEVEL_META[lv].dot}
              active={level === lv}
              onClick={() => setLevel(lv)}
            />
          ))}
        </div>
        <div className="relative ml-auto min-w-[180px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search source, message, request id…"
            aria-label="Search logs"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
        <button
          type="button"
          onClick={() => setLive((v) => !v)}
          aria-pressed={live}
          aria-label={live ? 'Pause the live tail' : 'Resume the live tail'}
          className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
        >
          <span className={`h-2 w-2 shrink-0 rounded-full ${live ? 'animate-pulse bg-kumo-success' : 'bg-kumo-inactive'}`} />
          {live ? 'Live' : 'Paused'}
        </button>
      </div>

      {/* Stream */}
      <section aria-label="Log stream" className="mt-4 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <Terminal size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No log lines match these filters.</p>
            <button
              type="button"
              onClick={() => { setLevel('all'); setQuery('') }}
              className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-kumo-line/60 font-mono">
            {visible.map((l) => {
              const meta = LEVEL_META[l.level]
              return (
                <li key={l.id} className="flex items-start gap-3 px-4 py-2 text-[12px] leading-5 hover:bg-kumo-fill/50">
                  <span className="shrink-0 pt-0.5 tabular-nums text-kumo-inactive">{l.ts}</span>
                  <span className="inline-flex w-[52px] shrink-0 items-center gap-1.5 pt-0.5">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-kumo-subtle">{meta.label}</span>
                  </span>
                  <span className="shrink-0 rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">{l.source}</span>
                  <span className="min-w-0 flex-1 break-words text-kumo-default">
                    {l.message}
                    {l.requestId && <span className="ml-2 text-kumo-inactive">· {l.requestId}</span>}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <p className="mt-3 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {SAMPLE_LOGS.length} lines <button type="button" onClick={() => { setLevel('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">· clear</button></>
        ) : (
          <>Tailing {SAMPLE_LOGS.length} recent lines across {sources} sources.</>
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
