import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Target } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'

/**
 * Goals — the North Star's defining surface: "tell Megabyte an OUTCOME; it continuously plans,
 * creates, operates, verifies, and improves until it's achieved." An INTERACTIVE demo: type an
 * outcome and "Set goal" adds it to the list (broken into starter tasks) — so the concept is tangible,
 * not just a frosted mock. Honest PREVIEW: added goals live in local state only (sample data); the
 * live engine (real plan → opportunities → tasks → results) lands in a later slice.
 */
export const Route = createFileRoute('/goals')({
  component: GoalsPage,
})

type TaskState = 'done' | 'running' | 'queued'
const TASK_STATE: Record<TaskState, { label: string; dot: string }> = {
  done: { label: 'Done', dot: 'h-1.5 w-1.5 shrink-0 rounded-full bg-kumo-brand' },
  running: { label: 'Running', dot: 'h-1.5 w-1.5 shrink-0 rounded-full bg-kumo-brand/50 animate-pulse' },
  queued: { label: 'Queued', dot: 'h-1.5 w-1.5 shrink-0 rounded-full border border-kumo-line' },
}

type Goal = { title: string; pct: number; opps: number; status: string; taskItems: { label: string; state: TaskState }[] }

const EXAMPLE_GOALS: Goal[] = [
  {
    title: 'Grow newsletter signups 20% this quarter', pct: 62, opps: 4, status: 'On track',
    taskItems: [
      { label: 'Add an exit-intent signup modal', state: 'done' },
      { label: 'A/B test the hero CTA copy', state: 'running' },
      { label: 'Launch a lead-magnet PDF', state: 'queued' },
    ],
  },
  {
    title: 'Cut average response time below 2s', pct: 38, opps: 2, status: 'In progress',
    taskItems: [
      { label: 'Add edge caching to the API', state: 'done' },
      { label: 'Profile the slowest 3 endpoints', state: 'running' },
      { label: 'Preload the model on cold start', state: 'queued' },
    ],
  },
  {
    title: 'Launch the referral program', pct: 85, opps: 1, status: 'Almost there',
    taskItems: [
      { label: 'Build the referral link generator', state: 'done' },
      { label: 'Wire reward payouts', state: 'done' },
      { label: 'Write the announcement email', state: 'running' },
    ],
  },
]

// A new goal starts planning: Megabyte breaks it into starter tasks.
function newGoal(title: string): Goal {
  return {
    title, pct: 0, opps: 0, status: 'Just started',
    taskItems: [
      { label: 'Break the outcome into opportunities', state: 'running' },
      { label: 'Draft the first tasks', state: 'queued' },
    ],
  }
}

function GoalsPage() {
  useDocumentTitle('Goals')
  const [draft, setDraft] = useState('')
  const [goals, setGoals] = useState<Goal[]>(EXAMPLE_GOALS)

  const submit = () => {
    const title = draft.trim()
    if (!title) return
    setGoals((g) => [newGoal(title), ...g])
    setDraft('')
  }

  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col overflow-y-auto px-6 pb-12 sm:px-10">
      <header className="flex flex-wrap items-start justify-between gap-3 px-3 pb-4 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Goals</h1>
          <p className="mt-1 text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Tell Megabyte an outcome; it plans, creates, operates, and improves until it’s achieved.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Target size={13} weight="bold" className="text-kumo-brand" />
          Preview · sample data
        </span>
      </header>

      {/* Interactive outcome composer */}
      <div className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
        <div className="flex items-center gap-1.5">
          <Target size={15} weight="bold" className="text-kumo-brand" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-subtle">New goal</span>
        </div>
        <p className="mt-2 text-[14px] leading-[19px] tracking-[-0.1px] text-kumo-subtle">
          Describe an outcome — Megabyte breaks it into opportunities + tasks, runs them, and keeps going until it’s done.
        </p>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') submit() }}
          rows={2}
          aria-label="Describe an outcome"
          placeholder="e.g. “Grow newsletter signups 20% this quarter”"
          className="mt-3 w-full resize-none rounded-xl border border-kumo-line bg-kumo-elevated px-3.5 py-3 text-[14px] leading-5 text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
        />
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={submit}
            disabled={!draft.trim()}
            className="press inline-flex min-h-[36px] cursor-pointer items-center rounded-lg bg-kumo-brand px-4 text-[13px] font-semibold text-kumo-inverse outline-none transition-colors hover:bg-kumo-brand-hover focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:cursor-default disabled:opacity-50"
          >
            Set goal
          </button>
        </div>
      </div>

      {/* In-flight goals */}
      <div className="mt-4 flex flex-col gap-2.5">
        {goals.map((g, i) => (
          <div key={`${g.title}-${i}`} className="rounded-xl border border-kumo-line bg-kumo-base px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 flex-1 truncate text-sm font-medium tracking-[-0.1px] text-kumo-default">{g.title}</p>
              <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-kumo-default">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-kumo-brand" />
                {g.status}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-kumo-tint">
              <div className="h-full rounded-full bg-kumo-brand" style={{ width: `${g.pct}%` }} />
            </div>
            <p className="mt-1.5 text-[12px] leading-4 tracking-[-0.1px] text-kumo-subtle">
              {g.opps} opportunities · {g.taskItems.length} tasks · {g.pct}% complete
            </p>
            <ul className="mt-2.5 flex flex-col gap-1 border-t border-kumo-line/60 pt-2.5">
              {g.taskItems.map((t) => (
                <li key={t.label} className="flex items-center gap-2 text-[12px] leading-4">
                  <span className={TASK_STATE[t.state].dot} />
                  <span className={`min-w-0 flex-1 truncate ${t.state === 'done' ? 'text-kumo-subtle line-through' : 'text-kumo-default'}`}>
                    {t.label}
                  </span>
                  <span className="shrink-0 text-[10px] font-medium uppercase tracking-wider text-kumo-inactive">
                    {TASK_STATE[t.state].label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
