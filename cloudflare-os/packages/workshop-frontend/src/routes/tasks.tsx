import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { ArrowClockwise, ArrowRight, Gavel, Kanban, ListChecks, MagnifyingGlass } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { useAuthenticatedApi } from '../AuthContext'
import { FilterPill } from '../components/SurfaceFilterPill'
import {
  STATUSES,
  STATUS_META,
  SAMPLE_TASKS,
  TYPE_LABEL,
  type OutputLike,
  type TaskItem,
  type TaskStatus,
  applyRetry,
  failedIds,
  filterTasks,
  fmtDuration,
  fmtUsd,
  statusCounts,
  successRate,
  summarizeTaskResults,
  totalCost,
} from '../tasks'

/**
 * Tasks — the unified WORK/JOB tracker (a North-Star primitive). Every unit of async work the OS runs —
 * agent runs, workflows, scheduled jobs, browser runs, deploys — rolled up with status + duration + cost
 * (the §45 "43 tasks · 37 succeeded · 2 failed · $3.71" pattern). DISTINCT from /activity (the action log),
 * /workflows (step pipelines) + /automations (schedules). The signature interactions: a status filter +
 * search narrow the queue (pure filterTasks) and Retry re-queues failed work (pure applyRetry) — per-row
 * and in bulk.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE tasks; the live bridge (a durable task store) is a later
 * slice. Derived logic (counts, success rate, retry) is unit-proven.
 */
export const Route = createFileRoute('/tasks')({
  component: TasksPage,
})

function TasksPage() {
  useDocumentTitle('Tasks')
  const navigate = useNavigate()
  const { authenticatedApi } = useAuthenticatedApi()
  const [status, setStatus] = useState<TaskStatus | 'all'>('all')
  const [query, setQuery] = useState('')
  const [retried, setRetried] = useState<string[]>([])

  // DEPTH: the live "results" band — the user's REAL outputs (listOutputs) are the concrete results of
  // completed work, deepening the sample "Succeeded" count below (augment-not-replace). Fail-soft and
  // SILENT on error (no console.error — the surface's 0-console-errors gate must hold). Pure summary
  // (summarizeTaskResults, unit-proven). One snapshot call — this is a count band, not the /outputs browser.
  const [liveOutputs, setLiveOutputs] = useState<OutputLike[] | null>(null)
  const [outputsLoaded, setOutputsLoaded] = useState(false)
  useEffect(() => {
    let cancelled = false
    authenticatedApi
      .listOutputs()
      .then((r) => {
        if (!cancelled) {
          setLiveOutputs(r.outputs.map((o) => ({ title: o.title, workspaceTitle: o.workspaceTitle })))
          setOutputsLoaded(true)
        }
      })
      .catch(() => {
        // Fail-soft + SILENT: the sample tracker stays fully usable; the band just reads "unavailable".
        if (!cancelled) setOutputsLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [authenticatedApi])
  const liveResults = summarizeTaskResults(liveOutputs, outputsLoaded)

  const items = useMemo(() => applyRetry(SAMPLE_TASKS, retried), [retried])
  const counts = useMemo(() => statusCounts(items), [items])
  const visible = useMemo(() => filterTasks(items, status, query), [items, status, query])
  const filtered = status !== 'all' || query.trim() !== ''
  const failed = useMemo(() => failedIds(items), [items])
  const cost = useMemo(() => totalCost(items), [items])
  const rate = useMemo(() => successRate(items), [items])

  function retry(ids: string[]) {
    if (ids.length === 0) return
    setRetried((r) => [...new Set([...r, ...ids])])
  }
  function retryAll() {
    if (failed.length === 0) return
    retry(failed)
    setStatus('all'); setQuery('')
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Tasks', value: String(items.length) },
    { label: 'Running', value: String(counts.running), dot: counts.running > 0 ? 'bg-kumo-brand' : undefined },
    { label: 'Failed', value: String(counts.failed), dot: counts.failed > 0 ? 'bg-kumo-danger' : undefined },
    { label: 'Spend', value: fmtUsd(cost) },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Tasks"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Tasks</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Every unit of work your agents and automations run — rolled up with status, duration and cost. Retry what failed; watch what's in flight.
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/activity' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <ListChecks size={13} weight="bold" className="text-kumo-brand" />
            Activity
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: '/approvals' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Gavel size={13} weight="bold" className="text-kumo-brand" />
            Approvals
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <Kanban size={13} weight="bold" className="text-kumo-brand" />
            Live results · sample runs
          </span>
        </div>
      </header>

      {/* DEPTH: the LIVE band — the user's REAL outputs (listOutputs), the concrete results of completed
          work, deepening the sample "Succeeded" count below (augment-not-replace). AA-safe: the brand dot is
          graphical; "Live" is a neutral high-contrast token (per the kumo-accent-text-not-aa lesson). */}
      <section aria-label="Live results" className="mb-4 rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" aria-hidden />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· results your work has produced · sample run history below</span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-[18px] font-semibold leading-none text-kumo-strong">{liveResults.headline}</p>
          <p className="text-[12px] text-kumo-subtle">{liveResults.sub}</p>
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

      {/* Controls: status filter + search + bulk retry */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
          <FilterPill label="All" count={items.length} active={status === 'all'} onClick={() => setStatus('all')} />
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
            placeholder="Search tasks…"
            aria-label="Search tasks"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
        <button
          type="button"
          onClick={retryAll}
          disabled={failed.length === 0}
          className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-kumo-brand px-3 py-1.5 text-[12px] font-semibold text-kumo-inverse outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:cursor-not-allowed disabled:opacity-40"
          title={failed.length === 0 ? 'No failed tasks to retry' : `Re-queue ${failed.length} failed task${failed.length === 1 ? '' : 's'}`}
        >
          <ArrowClockwise size={13} weight="bold" />
          Retry failed{failed.length > 0 ? ` (${failed.length})` : ''}
        </button>
      </div>

      {/* Task list */}
      <section aria-label="Task list" className="mt-4 flex flex-col gap-3">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-6 py-16 text-center">
            <Kanban size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No tasks match these filters.</p>
            <button type="button" onClick={() => { setStatus('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          visible.map((t) => <TaskCard key={t.id} task={t} onRetry={(id) => retry([id])} onApprovals={() => navigate({ to: '/approvals' })} />)
        )}
      </section>

      <p className="mt-4 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {items.length} · <button type="button" onClick={() => { setStatus('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{items.length} tasks · {counts.succeeded} succeeded · {counts.failed} failed · {rate}% success · {fmtUsd(cost)} spent.</>
        )}
      </p>
    </div>
  )
}

function TaskCard({ task, onRetry, onApprovals }: { task: TaskItem; onRetry: (id: string) => void; onApprovals: () => void }) {
  const meta = STATUS_META[task.status]
  return (
    <article className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
      <div className="flex flex-wrap items-start gap-x-2.5 gap-y-1.5">
        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[14px] font-semibold text-kumo-strong">{task.title}</span>
            <span className="rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">{TYPE_LABEL[task.type]}</span>
            <span className="text-[12px] text-kumo-subtle">{meta.label}</span>
            {task.steps && <span className="tabular-nums text-[11px] font-medium text-kumo-default">step {task.steps}</span>}
          </div>
          {task.note && (
            <p className="mt-1 text-[12px] leading-4 text-kumo-subtle">
              {task.note}
              {task.status === 'blocked' && (
                <button type="button" onClick={onApprovals} className="press ml-1 cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">Review in Approvals</button>
              )}
            </p>
          )}
          <p className="mt-1 tabular-nums text-[11px] text-kumo-inactive">
            {task.owner} · {fmtDuration(task.durationMs)} · {fmtUsd(task.cost)}
          </p>
        </div>
        {task.status === 'failed' && (
          <button
            type="button"
            onClick={() => onRetry(task.id)}
            className="press inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <ArrowClockwise size={12} weight="bold" className="text-kumo-brand" />
            Retry
          </button>
        )}
      </div>
    </article>
  )
}
