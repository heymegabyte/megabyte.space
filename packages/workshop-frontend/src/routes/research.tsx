import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowRight, Binoculars, CaretDown, MagnifyingGlass, Stack, UsersThree } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import {
  DEPTH_META,
  SAMPLE_RUNS,
  SOURCE_STATUS_META,
  STATUSES,
  STATUS_META,
  type ResearchRun,
  type ResearchStatus,
  activeCount,
  applyCancel,
  avgDurationMin,
  filterRuns,
  sourceStatusCounts,
  statusCounts,
  totalFindings,
} from '../research'

/**
 * Research — the parallel-research primitive (NORTH-STAR "Research · … · Tools · Skills · MCP-Apps"), modeled
 * on the Manus pattern the docs call out: "decompose → parallel research/exec → synthesize to ACTIONS". A
 * research RUN takes an objective, fans out across parallel sources, then synthesizes findings. DISTINCT
 * from /agents (the workers that LAUNCH research), /tasks (the generic work tracker) and /context (the
 * curated library). The signature interactions: a status filter + search narrow the runs (pure filterRuns),
 * and Cancel stops an in-flight run (pure applyCancel). Cross-links Agents + Outputs.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE runs; the live binding (real research runs) is a later slice.
 * Derived logic (counts, averages, cancel) is unit-proven in research.test.ts. Models reflect the
 * DeepSeek-default routing (most runs → DeepSeek; deep/judgement → Claude).
 */
export const Route = createFileRoute('/research')({
  component: ResearchPage,
})

function ResearchPage() {
  useDocumentTitle('Research')
  const navigate = useNavigate()
  const [status, setStatus] = useState<ResearchStatus | 'all'>('all')
  const [query, setQuery] = useState('')
  const [cancelledIds, setCancelledIds] = useState<string[]>([])

  const base = useMemo(() => applyCancel(SAMPLE_RUNS, cancelledIds), [cancelledIds])
  const counts = useMemo(() => statusCounts(base), [base])
  const visible = useMemo(() => filterRuns(base, status, query), [base, status, query])
  const filtered = status !== 'all' || query.trim() !== ''

  function cancel(id: string) {
    setCancelledIds((c) => [...new Set([...c, id])])
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Runs', value: String(base.length) },
    { label: 'Active', value: String(activeCount(base)), dot: activeCount(base) > 0 ? 'bg-kumo-brand' : undefined },
    { label: 'Findings', value: String(totalFindings(base)) },
    { label: 'Avg duration', value: `${avgDurationMin(base)}m` },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Research"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Research</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Give an objective; Megabyte decomposes it, researches across sources in parallel, then synthesizes findings you can turn into actions.
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/agents' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <UsersThree size={13} weight="bold" className="text-kumo-brand" />
            Agents
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: '/outputs' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Stack size={13} weight="bold" className="text-kumo-brand" />
            Outputs
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <Binoculars size={13} weight="bold" className="text-kumo-brand" />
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
            placeholder="Search research…"
            aria-label="Search research"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      {/* Run list */}
      <section aria-label="Research runs" className="mt-4 flex flex-col gap-3">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-6 py-16 text-center">
            <Binoculars size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No research runs match these filters.</p>
            <button type="button" onClick={() => { setStatus('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          visible.map((r) => <RunCard key={r.id} run={r} onCancel={cancel} />)
        )}
      </section>

      <p className="mt-4 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {base.length} · <button type="button" onClick={() => { setStatus('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{base.length} runs · {activeCount(base)} active · {totalFindings(base)} findings · {avgDurationMin(base)}m avg.</>
        )}
      </p>
    </div>
  )
}

function RunCard({ run, onCancel }: { run: ResearchRun; onCancel: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const st = STATUS_META[run.status]
  const dp = DEPTH_META[run.depth]
  const active = run.status === 'researching' || run.status === 'synthesizing'
  const srcCounts = sourceStatusCounts(run.sourceList)
  const srcSummary = [
    srcCounts.responded ? `${srcCounts.responded} responded` : '',
    srcCounts.pending ? `${srcCounts.pending} pending` : '',
    srcCounts.failed ? `${srcCounts.failed} no response` : '',
  ]
    .filter(Boolean)
    .join(' · ')
  const panelId = `research-detail-${run.id}`
  return (
    <article className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
      <div className="flex items-start gap-2">
        {/* Expand trigger — accessible name = the run's question (no aria-label masking) */}
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          aria-controls={panelId}
          className="press -m-1 flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg p-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring"
        >
          <span className={`h-2 w-2 shrink-0 rounded-full ${st.dot}`} />
          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-kumo-strong">{run.question}</span>
          <CaretDown
            size={13}
            weight="bold"
            aria-hidden
            className={`shrink-0 text-kumo-inactive transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
        {active && (
          <button
            type="button"
            onClick={() => onCancel(run.id)}
            className="press inline-flex shrink-0 cursor-pointer items-center rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            Cancel
          </button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className="inline-flex items-center gap-1 rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">
          <span className={`h-1.5 w-1.5 rounded-full ${dp.dot}`} />
          {dp.label}
        </span>
        <span className="inline-flex items-center rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">{run.model}</span>
        <span className="text-[12px] text-kumo-subtle">{st.label}</span>
        <span className="tabular-nums text-[11px] text-kumo-inactive">
          · {run.sources} sources · {run.findings} findings · {run.durationMin}m · {run.startedAgo}
        </span>
      </div>

      {expanded && (
        <div id={panelId} className="mt-3 flex flex-col gap-3 border-t border-kumo-line pt-3">
          {/* Parallel sources — graphical status DOT per source; names in neutral text (AA both themes) */}
          <div>
            <p className="text-[11px] font-medium text-kumo-subtle">
              Sources <span className="tabular-nums text-kumo-inactive">· {run.sourceList.length}</span>
              {srcSummary && <span className="text-kumo-inactive"> · {srcSummary}</span>}
            </p>
            <ul className="mt-1.5 flex flex-col gap-1">
              {run.sourceList.map((s) => (
                <li key={s.name} className="flex items-center gap-1.5 text-[11px] text-kumo-default">
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${SOURCE_STATUS_META[s.status].dot}`}
                    title={SOURCE_STATUS_META[s.status].label}
                  />
                  <span className="min-w-0 truncate">{s.name}</span>
                </li>
              ))}
            </ul>
          </div>
          {/* Synthesized findings — the promote-to-actions payload */}
          <div>
            <p className="text-[11px] font-medium text-kumo-subtle">
              Synthesized findings <span className="tabular-nums text-kumo-inactive">· {run.findingsList.length}</span>
            </p>
            {run.findingsList.length === 0 ? (
              <p className="mt-1 text-[11px] text-kumo-inactive">{active ? 'Synthesizing…' : 'No findings.'}</p>
            ) : (
              <ul className="mt-1.5 flex flex-col gap-1.5">
                {run.findingsList.map((f, i) => (
                  <li key={i} className="flex gap-1.5 text-[11px] leading-[16px] text-kumo-default">
                    <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-kumo-brand" aria-hidden />
                    <span className="min-w-0">{f}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </article>
  )
}
