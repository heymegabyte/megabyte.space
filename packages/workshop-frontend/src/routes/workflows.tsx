import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowRight, ArrowsClockwise, FlowArrow, MagnifyingGlass } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  SAMPLE_WORKFLOWS,
  STATUSES,
  STATUS_META,
  STEP_META,
  type WorkflowStatus,
  avgSuccessRate,
  filterWorkflows,
  statusCounts,
  stepProgress,
  totalInstances,
} from '../workflows'

/**
 * Workflows — durable multi-step automation (Cloudflare Workflows; the new Resources "Workflows"
 * panel). Each workflow is a resumable pipeline of steps with retries + approval gates, distinct from
 * Automations (Cron/triggers) and Queues (messages). The signature interactions: a status filter +
 * search narrow the list (pure `filterWorkflows`), clicking a workflow opens its step pipeline, and
 * the surface cross-links to Automations (the triggers that start them).
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE data; the live bridge (the Workflows API) is a later
 * slice. Derived logic (counts, totals, step progress) unit-proven in workflows.test.ts.
 */
export const Route = createFileRoute('/workflows')({
  component: WorkflowsPage,
})

function WorkflowsPage() {
  useDocumentTitle('Workflows')
  const navigate = useNavigate()
  const [status, setStatus] = useState<WorkflowStatus | 'all'>('all')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(SAMPLE_WORKFLOWS[0].id)

  const counts = useMemo(() => statusCounts(SAMPLE_WORKFLOWS), [])
  const visible = useMemo(() => filterWorkflows(SAMPLE_WORKFLOWS, status, query), [status, query])
  const selected = useMemo(
    () => visible.find((w) => w.id === selectedId) ?? visible[0] ?? SAMPLE_WORKFLOWS.find((w) => w.id === selectedId) ?? SAMPLE_WORKFLOWS[0],
    [visible, selectedId],
  )

  const prog = stepProgress(selected)
  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Workflows', value: String(SAMPLE_WORKFLOWS.length) },
    { label: 'Active', value: String(counts.active), dot: STATUS_META.active.dot },
    { label: 'Instances 24h', value: totalInstances(SAMPLE_WORKFLOWS).toLocaleString() },
    { label: 'Avg success', value: `${avgSuccessRate(SAMPLE_WORKFLOWS)}%` },
  ]
  const detailStats = [
    { label: 'Instances 24h', value: selected.instances24h.toLocaleString() },
    { label: 'Success', value: `${selected.successRate}%` },
    { label: 'Steps', value: `${prog.done}/${prog.total}` },
    { label: 'Last run', value: selected.lastRun },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Workflows"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Workflows</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Durable multi-step automation — resumable pipelines with per-step retries and approval gates.
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/automations' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <ArrowsClockwise size={13} weight="bold" className="text-kumo-brand" />
            Triggers
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <FlowArrow size={13} weight="bold" className="text-kumo-brand" />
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
          <FilterPill label="All" count={SAMPLE_WORKFLOWS.length} active={status === 'all'} onClick={() => setStatus('all')} />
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
            placeholder="Search workflow or trigger…"
            aria-label="Search workflows"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Workflow list */}
        <section aria-label="Workflows list" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <FlowArrow size={24} weight="light" className="text-kumo-inactive" />
              <p className="text-[13px] text-kumo-subtle">No workflows match.</p>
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
                      aria-label={`Workflow: ${w.name}`}
                      className={`flex w-full items-center gap-3 border-b border-kumo-line/70 px-4 py-3 text-left outline-none transition-colors last:border-b-0 focus-visible:ring-2 focus-visible:ring-kumo-ring ${active ? 'bg-kumo-fill' : 'hover:bg-kumo-fill/60'}`}
                    >
                      <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-mono text-[12px] font-medium text-kumo-default">{w.name}</span>
                        <span className="mt-0.5 block truncate text-[11px] text-kumo-inactive">{w.trigger} · {w.instances24h.toLocaleString()} runs</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* Selected workflow detail — the step pipeline */}
        <aside aria-label={`Workflow: ${selected.name}`} className="flex min-w-0 flex-col gap-4 rounded-2xl border border-kumo-line bg-kumo-base p-5">
          <div className="min-w-0">
            <h2 className="truncate font-mono text-[15px] font-semibold tracking-[-0.2px] text-kumo-strong">{selected.name}</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-kumo-subtle">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_META[selected.status].dot}`} />
              {STATUS_META[selected.status].label} · {selected.trigger}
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

          {/* Step pipeline */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-kumo-subtle">
              <span>Steps</span>
              <span className="font-medium normal-case text-kumo-inactive">{prog.done}/{prog.total} complete</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-kumo-tint">
              <div className="h-full rounded-full bg-kumo-brand transition-[width]" style={{ width: `${prog.total ? (prog.done / prog.total) * 100 : 0}%` }} />
            </div>
            <ol className="mt-3 flex flex-col gap-1.5">
              {selected.steps.map((step, i) => {
                const meta = STEP_META[step.status]
                return (
                  <li key={i} className="flex items-center gap-2.5 rounded-xl border border-kumo-line px-3 py-2">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                    <span className="min-w-0 flex-1 truncate text-[12px] text-kumo-default">{step.name}</span>
                    {typeof step.retries === 'number' && step.retries > 0 && (
                      <span className="shrink-0 rounded-full bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-default">{step.retries}× retry</span>
                    )}
                    <span className="w-16 shrink-0 text-right text-[11px] tabular-nums text-kumo-inactive">{step.duration ?? meta.label}</span>
                  </li>
                )
              })}
            </ol>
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
