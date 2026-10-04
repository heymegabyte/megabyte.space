import { createFileRoute } from '@tanstack/react-router'
import { Target } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import ComingSoonPreview from '../components/ComingSoonPreview'
import { useSiteName } from '../ServerConfigContext'

/**
 * Goals — the North Star's defining surface: "tell Megabyte an OUTCOME; it continuously plans,
 * creates, operates, verifies, and improves until it's achieved." Not built yet — this shows a
 * frosted design mock (an outcome composer + example in-flight goals) so the concept is visible +
 * on-language today. Honest preview (the composer is non-interactive behind the overlay), wired into
 * the rail so it's reachable. Live goals land in a later WS-DEMO slice.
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

// Each goal decomposes into TASKS (the North-Star Tasks primitive) — shown here so the goal→task
// breakdown is visible, not just a count.
const EXAMPLE_GOALS: { title: string; pct: number; opps: number; status: string; taskItems: { label: string; state: TaskState }[] }[] = [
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

function GoalsPage() {
  useDocumentTitle('Goals')
  const siteName = useSiteName()
  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col px-6 sm:px-10">
      <header className="px-3 pb-4 pt-10">
        <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Goals</h1>
        <p className="mt-1 text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
          Tell Megabyte an outcome; it plans, creates, operates, and improves until it’s achieved.
        </p>
      </header>

      <ComingSoonPreview
        icon={Target}
        title={`Goals are coming soon to ${siteName}`}
        description="A preview of how you’ll set an outcome and watch Megabyte drive to it — turning one sentence into opportunities, tasks, and results."
      >
        <div className="chat-panel min-h-0 flex-1 overflow-y-auto pb-8 pt-1">
          {/* Outcome composer (non-interactive preview) */}
          <div className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <div className="flex items-center gap-1.5 text-kumo-brand">
              <Target size={15} weight="bold" />
              <span className="text-[11px] font-semibold uppercase tracking-wider">New goal</span>
            </div>
            <p className="mt-2 text-[14px] leading-[19px] tracking-[-0.1px] text-kumo-subtle">
              Describe an outcome — Megabyte breaks it into opportunities + tasks, runs them, and keeps going until it’s done.
            </p>
            <div className="mt-3 rounded-xl border border-kumo-line bg-kumo-elevated px-3.5 py-3 text-[14px] leading-5 text-kumo-inactive">
              e.g. “Grow newsletter signups 20% this quarter”
            </div>
            <div className="mt-3 flex justify-end">
              <span className="inline-flex min-h-[36px] items-center rounded-lg bg-kumo-brand/50 px-4 text-[13px] font-semibold text-kumo-inverse">
                Set goal
              </span>
            </div>
          </div>

          {/* Example in-flight goals */}
          <div className="mt-4 flex flex-col gap-2.5">
            {EXAMPLE_GOALS.map((g) => (
              <div key={g.title} className="rounded-xl border border-kumo-line px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="min-w-0 flex-1 truncate text-sm font-medium tracking-[-0.1px] text-kumo-default">{g.title}</p>
                  <span className="shrink-0 rounded-full bg-kumo-brand/15 px-2 py-0.5 text-[10px] font-medium leading-none text-kumo-brand">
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
      </ComingSoonPreview>
    </div>
  )
}
