import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import {
  ArrowSquareOut,
  Browser,
  Check,
  CursorClick,
  DownloadSimple,
  Hourglass,
  Keyboard,
  ShieldCheck,
  Warning,
  type Icon,
} from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  SAMPLE_RUNS,
  STATUS_META,
  type StepKind,
  type StepStatus,
  runProgress,
  runStats,
} from '../browserRuns'

/**
 * Browser Runs — the browser-agentic surface (ULTIMATE-REQUIREMENTS §35). Agents drive real browser
 * sessions (Cloudflare Browser Rendering) to work on sites with no API, pausing for a human when they
 * hit MFA / CAPTCHA. Each run shows its step-by-step trace + a HITL prompt when it needs you. Clicking
 * a run opens its trace — the signature; the "needs input" run exposes a working Provide action.
 *
 * DEMO-LEVEL + HONEST: runs are clearly-labeled SAMPLE data; HITL resolves locally. The live bridge
 * (real Browser Rendering sessions + live-view + resume) is a later slice.
 */
export const Route = createFileRoute('/browser-runs')({
  component: BrowserRunsPage,
})

const STEP_ICON: Record<StepKind, Icon> = {
  navigate: ArrowSquareOut,
  click: CursorClick,
  fill: Keyboard,
  extract: DownloadSimple,
  wait: Hourglass,
  verify: ShieldCheck,
}

const STEP_DOT: Record<StepStatus, string> = {
  done: 'bg-kumo-brand',
  active: 'bg-kumo-brand animate-pulse',
  pending: 'border border-kumo-line',
}

function BrowserRunsPage() {
  useDocumentTitle('Browser Runs')
  const stats = useMemo(() => runStats(SAMPLE_RUNS), [])
  const [selectedId, setSelectedId] = useState(SAMPLE_RUNS[1].id) // default to the running session
  const selected = useMemo(() => SAMPLE_RUNS.find((r) => r.id === selectedId) ?? SAMPLE_RUNS[0], [selectedId])
  const [resolved, setResolved] = useState<Record<string, true>>({})
  const progress = runProgress(selected)

  const headline: { label: string; value: number }[] = [
    { label: 'Running', value: stats.running },
    { label: 'Needs input', value: stats.needsInput },
    { label: 'Completed', value: stats.completed },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Browser Runs"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Browser Runs</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Agents drive a real browser to do work on sites with no API — and pause for you at MFA or CAPTCHA.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Browser size={13} weight="bold" className="text-kumo-brand" />
          Preview · sample data
        </span>
      </header>

      {/* Stat strip */}
      <ul className="grid grid-cols-3 gap-3">
        {headline.map((s) => (
          <li key={s.label} className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <p className="text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">{s.label}</p>
            <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.6px] text-kumo-strong">{s.value}</p>
          </li>
        ))}
      </ul>

      <div className="mt-5 grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* Sessions list */}
        <section aria-label="Browser runs" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
          <ul>
            {SAMPLE_RUNS.map((r) => {
              const status = STATUS_META[r.status]
              const active = r.id === selected.id
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(r.id)}
                    aria-pressed={active}
                    aria-label={`Browser run: ${r.task}`}
                    className={`flex w-full flex-col gap-1 border-b border-kumo-line/70 px-4 py-3 text-left outline-none transition-colors last:border-b-0 focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                      active ? 'bg-kumo-fill' : 'hover:bg-kumo-fill/60'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium tracking-[-0.1px] text-kumo-default">{r.task}</span>
                      <span className="shrink-0 text-[11px] text-kumo-inactive">{r.time}</span>
                    </span>
                    <span className="truncate text-[12px] leading-4 text-kumo-subtle">{r.site}</span>
                    <span className="flex items-center gap-1.5 text-[10px] font-medium text-kumo-default">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${status.dot}`} />
                      {status.label}
                      <span className="text-kumo-inactive">· {r.agent}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Selected run detail */}
        <aside aria-label={`Browser run: ${selected.task}`} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-kumo-line bg-kumo-base p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold tracking-[-0.2px] text-kumo-strong">{selected.task}</h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-kumo-subtle">
                <Browser size={13} weight="regular" />
                {selected.site} · by {selected.agent}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-kumo-default">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_META[selected.status].dot}`} />
              {STATUS_META[selected.status].label}
            </span>
          </div>

          {/* Progress bar */}
          <div className="h-1.5 overflow-hidden rounded-full bg-kumo-tint">
            <div className="h-full rounded-full bg-kumo-brand transition-[width] duration-500" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>

          {/* HITL prompt (needs-input only) — the human-in-the-loop pause */}
          {selected.status === 'needs-input' && selected.hitlPrompt && (
            <div className="rounded-xl border border-kumo-warning/40 bg-kumo-warning/10 p-3">
              <p className="flex items-center gap-1.5 text-[12px] font-semibold text-kumo-default">
                <Warning size={13} weight="fill" className="text-kumo-warning" />
                Needs your input
              </p>
              <p className="mt-1 text-[12px] leading-[17px] text-kumo-default">{selected.hitlPrompt}</p>
              {resolved[selected.id] ? (
                <p className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-medium text-kumo-default">
                  <Check size={13} weight="bold" className="text-kumo-brand" />
                  Code submitted — resuming the run…
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => setResolved((r) => ({ ...r, [selected.id]: true }))}
                  className="press mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-kumo-brand px-3 py-1.5 text-[12px] font-semibold text-kumo-inverse outline-none transition-colors hover:bg-kumo-brand-hover focus-visible:ring-2 focus-visible:ring-kumo-ring"
                >
                  Provide code & resume
                </button>
              )}
            </div>
          )}

          {/* Step trace */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-kumo-subtle">Steps</p>
            <ol className="mt-2 flex flex-col gap-1.5">
              {selected.steps.map((step, i) => {
                const StepIcon = STEP_ICON[step.kind]
                return (
                  <li key={i} className="flex items-center gap-2.5">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${STEP_DOT[step.status]}`} />
                    <StepIcon size={13} weight="regular" className="shrink-0 text-kumo-inactive" />
                    <span className={`min-w-0 flex-1 text-[12px] leading-[17px] ${step.status === 'pending' ? 'text-kumo-inactive' : 'text-kumo-default'}`}>
                      {step.label}
                    </span>
                    {step.status === 'active' && (
                      <span className="shrink-0 text-[10px] font-medium uppercase tracking-wide text-kumo-subtle">Now</span>
                    )}
                  </li>
                )
              })}
            </ol>
          </div>

          <p className="text-[11px] text-kumo-inactive">
            {selected.durationSec !== null ? `Finished in ${selected.durationSec}s` : 'In progress — a recording is saved when it finishes.'}
          </p>
        </aside>
      </div>
    </div>
  )
}
