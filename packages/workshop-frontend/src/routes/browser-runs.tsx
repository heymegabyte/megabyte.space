import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowSquareOut,
  Browser,
  CaretLeft,
  CaretRight,
  Check,
  CursorClick,
  DownloadSimple,
  Hourglass,
  Keyboard,
  LockKey,
  Pause,
  Play,
  ShieldCheck,
  type Icon,
} from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  SAMPLE_RUNS,
  STATUS_META,
  STEP_VERB,
  type FrameElement,
  type FrameScene,
  type StepKind,
  type StepStatus,
  activeStepIndex,
  clampStep,
  isHitlStep,
  runProgress,
  runStats,
  targetElementIndex,
} from '../browserRuns'

/**
 * Browser Runs — the browser-agentic surface (ULTIMATE-REQUIREMENTS §35). Agents drive real browser
 * sessions (Cloudflare Browser Rendering) to work on sites with no API, pausing for a human at MFA /
 * CAPTCHA. The detail pane is a "browser-use-grade" INLINE ANIMATED BROWSER (fire-218, inspiration:
 * github.com/browser-use/browser-use): it replays the run action-by-action — a rendered page frame with
 * the current action's target element HIGHLIGHTED + an animated cursor, a synchronized scrubber
 * (play/pause · pips · ←/→ · space), a clickable step trace, and inline HITL (2FA) the human clears
 * WITHOUT leaving the row — then scrubs forward to watch the run continue.
 *
 * DEMO-LEVEL + HONEST: runs are clearly-labeled SAMPLE data; the scenes are reconstructed; HITL resolves
 * locally. The live bridge (real Browser Rendering sessions + a CDP live-view + resume) is a later slice.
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

/** Live reduced-motion preference — every decorative animation on this surface is gated on `!reduce`. */
function usePrefersReducedMotion(): boolean {
  const [reduce, setReduce] = useState(
    () => (typeof window !== 'undefined' ? (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false) : false),
  )
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return
    const on = () => setReduce(mq.matches)
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [])
  return reduce
}

/** A single wireframe element inside the agent-browser viewport — highlighted + cursored when it's the target. */
function FrameEl({ el, highlighted, kind, reduce }: { el: FrameElement; highlighted: boolean; kind: StepKind; reduce: boolean }) {
  const ring = highlighted
    ? 'rounded-lg ring-2 ring-kumo-brand shadow-[0_0_0_5px_rgba(0,229,255,0.16)]'
    : ''
  const pointer = highlighted && el.kind !== 'input' && el.kind !== 'text' && el.kind !== 'badge'
  return (
    <div className={`relative ${highlighted ? 'z-10' : ''}`}>
      <div className={`transition-all duration-300 ${ring}`}>{renderEl(el, highlighted, kind, reduce)}</div>
      {pointer && (
        <span className="pointer-events-none absolute -bottom-2.5 right-3 z-20">
          {!reduce && kind === 'click' && (
            <span className="br-ripple absolute left-[7px] top-[7px] h-5 w-5 rounded-full bg-kumo-brand/30" aria-hidden />
          )}
          <CursorClick size={16} weight="fill" className="relative text-kumo-brand" style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.65))' }} />
        </span>
      )}
    </div>
  )
}

function renderEl(el: FrameElement, highlighted: boolean, kind: StepKind, reduce: boolean) {
  const caret = <span className={`ml-0.5 inline-block h-3.5 w-px translate-y-0.5 bg-kumo-brand ${reduce ? '' : 'br-caret'}`} aria-hidden />
  switch (el.kind) {
    case 'heading':
      return <p className="px-1 text-[15px] font-semibold leading-tight tracking-[-0.2px] text-kumo-strong">{el.label}</p>
    case 'text':
      return <p className="px-1 text-[12px] leading-[17px] text-kumo-subtle">{el.label}</p>
    case 'input':
      return (
        <div className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[12px] ${highlighted ? 'border-kumo-brand bg-kumo-base' : 'border-kumo-line bg-kumo-base/70'}`}>
          <span className="shrink-0 text-kumo-inactive">{el.label}</span>
          <span className="ml-auto flex min-w-0 items-center truncate font-medium text-kumo-default">
            {el.value}
            {highlighted && kind === 'fill' && caret}
          </span>
        </div>
      )
    case 'button':
      return (
        <div className={`inline-flex items-center rounded-lg px-3.5 py-1.5 text-[12px] font-semibold ${highlighted ? 'bg-kumo-brand text-kumo-inverse' : 'bg-kumo-fill text-kumo-default'}`}>
          {el.label}
        </div>
      )
    case 'row':
      return (
        <div className="flex items-center justify-between rounded-lg border border-kumo-line bg-kumo-base/60 px-3 py-2 text-[12px] text-kumo-default">
          <span className="min-w-0 truncate">{el.label}</span>
        </div>
      )
    case 'banner':
      return <div className="rounded-lg border border-kumo-line bg-kumo-tint px-3 py-2 text-[11px] text-kumo-subtle">{el.label}</div>
    case 'image':
      return (
        <div className="flex h-14 w-24 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-kumo-line text-[10px] text-kumo-inactive">
          <Browser size={16} weight="light" />
          {el.label}
        </div>
      )
    case 'badge':
      return (
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${el.error ? 'bg-kumo-danger/15 text-kumo-danger' : 'bg-kumo-brand/15 text-kumo-brand'}`}>
          {el.label}
        </span>
      )
  }
}

/** The inline agent browser — chrome (traffic dots · URL · Live/Replay) + a viewport replaying the scene. */
function AgentBrowserFrame({
  scene, kind, live, reduce, children,
}: { scene: FrameScene; kind: StepKind; live: boolean; reduce: boolean; children?: React.ReactNode }) {
  const StepIcon = STEP_ICON[kind]
  const targetIdx = targetElementIndex(scene)
  return (
    <div data-testid="agent-browser-frame" className="relative overflow-hidden rounded-xl border border-kumo-line bg-kumo-recessed">
      {/* Browser chrome */}
      <div className="flex items-center gap-2 border-b border-kumo-line bg-kumo-base/80 px-3 py-2">
        <span className="flex gap-1.5" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-kumo-line" />
          <span className="h-2.5 w-2.5 rounded-full bg-kumo-line" />
          <span className="h-2.5 w-2.5 rounded-full bg-kumo-line" />
        </span>
        <span className={`ml-1 flex min-w-0 flex-1 items-center gap-1.5 rounded-md border bg-kumo-recessed px-2 py-1 text-[11px] text-kumo-subtle ${kind === 'navigate' && !reduce ? 'br-url-flash ' : 'border-kumo-line'}`}>
          <Browser size={11} weight="regular" className="shrink-0 text-kumo-brand" />
          <span className="truncate">{scene.url}</span>
        </span>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${live ? 'bg-kumo-brand/15 text-kumo-brand' : 'bg-kumo-fill text-kumo-inactive'}`}>
          {live ? (
            <span className="inline-flex items-center gap-1">
              <span className={`h-1.5 w-1.5 rounded-full bg-kumo-brand ${reduce ? '' : 'animate-pulse'}`} />
              Live
            </span>
          ) : (
            'Replay'
          )}
        </span>
      </div>
      {/* Viewport */}
      <div className="relative min-h-[236px] px-5 py-5">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.035]"
          style={{ backgroundImage: 'linear-gradient(var(--color-kumo-brand) 1px, transparent 1px), linear-gradient(90deg, var(--color-kumo-brand) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
        />
        <p className="relative mb-3 text-[10px] font-medium uppercase tracking-wide text-kumo-inactive">{scene.title}</p>
        <div className="relative flex flex-col gap-2.5">
          {scene.elements.map((el, i) => (
            <FrameEl key={i} el={el} highlighted={i === targetIdx} kind={kind} reduce={reduce} />
          ))}
        </div>
        {/* Action annotation — re-mounts on scrub (keyed) to retrigger the slide-in */}
        <div
          key={`${scene.url}-${targetIdx}-${kind}`}
          className={`pointer-events-none absolute right-3 top-3 z-20 flex items-center gap-1.5 rounded-full border border-kumo-brand/30 bg-kumo-base/90 px-2.5 py-1 text-[10px] font-medium text-kumo-default shadow-lg backdrop-blur ${reduce ? '' : 'br-chip-in'}`}
        >
          <StepIcon size={11} weight="bold" className="text-kumo-brand" />
          {STEP_VERB[kind]}
        </div>
        {children}
      </div>
    </div>
  )
}

function BrowserRunsPage() {
  useDocumentTitle('Browser Runs')
  const reduce = usePrefersReducedMotion()
  const stats = useMemo(() => runStats(SAMPLE_RUNS), [])
  const [selectedId, setSelectedId] = useState(SAMPLE_RUNS[1].id) // default to the running session
  const selected = useMemo(() => SAMPLE_RUNS.find((r) => r.id === selectedId) ?? SAMPLE_RUNS[0], [selectedId])
  const [resolved, setResolved] = useState<Record<string, true>>({})
  const [scrub, setScrub] = useState(() => activeStepIndex(SAMPLE_RUNS[1]))
  const [playing, setPlaying] = useState(false)
  const [code, setCode] = useState('')
  const progress = runProgress(selected)

  const stepCount = selected.steps.length
  const curIndex = clampStep(scrub, stepCount)
  const curStep = selected.steps[curIndex]
  const atEnd = curIndex >= stepCount - 1
  const live = (selected.status === 'running' || selected.status === 'needs-input') && curIndex === activeStepIndex(selected)
  const hitl = isHitlStep(selected, curIndex) && !resolved[selected.id]

  // Reset the scrubber when the selected run changes.
  useEffect(() => {
    setScrub(activeStepIndex(selected))
    setPlaying(false)
    setCode('')
  }, [selected])

  // Autoplay — advance one step every 1.2s while playing; stop at the end. Never auto-plays under reduced motion.
  useEffect(() => {
    if (!playing || reduce) return
    if (atEnd) {
      setPlaying(false)
      return
    }
    const t = setTimeout(() => setScrub((s) => clampStep(s + 1, stepCount)), 1200)
    return () => clearTimeout(t)
  }, [playing, reduce, atEnd, stepCount, curIndex])

  const go = (i: number) => {
    setPlaying(false)
    setScrub(clampStep(i, stepCount))
  }
  const resolveHitl = () => {
    setResolved((r) => ({ ...r, [selected.id]: true }))
    setScrub((s) => clampStep(s + 1, stepCount))
    if (!reduce) setPlaying(true) // watch the run continue after you clear the gate
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      go(curIndex + 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      go(curIndex - 1)
    } else if ((e.key === ' ' || e.key === 'Spacebar') && !reduce) {
      e.preventDefault()
      setPlaying((p) => !p)
    }
  }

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
            Watch an agent drive a real browser, step by step — and clear its MFA or CAPTCHA pause inline, without leaving the row.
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

        {/* Selected run detail — the inline animated browser */}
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

          {resolved[selected.id] && selected.status === 'needs-input' && (
            <p className="flex items-center gap-1.5 text-[12px] font-medium text-kumo-default">
              <Check size={13} weight="bold" className="text-kumo-brand" />
              Code accepted — resuming the run…
            </p>
          )}

          {/* The inline browser + scrubber — keyboard-navigable as one region */}
          <div
            tabIndex={0}
            role="group"
            aria-label="Agent browser replay — arrow keys scrub, space plays"
            onKeyDown={onKey}
            className="flex flex-col gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <AgentBrowserFrame scene={curStep.scene} kind={curStep.kind} live={live} reduce={reduce}>
              {hitl && (
                <div className="absolute inset-0 z-30 grid place-items-center bg-kumo-recessed/70 p-4 backdrop-blur-sm">
                  <div className="w-full max-w-xs rounded-xl border border-kumo-warning/40 bg-kumo-base p-4 shadow-2xl">
                    <p className="flex items-center gap-1.5 text-[12px] font-semibold text-kumo-default">
                      <LockKey size={13} weight="fill" className="text-kumo-warning" />
                      Needs your input
                    </p>
                    <p className="mt-1 text-[12px] leading-[17px] text-kumo-subtle">{selected.hitlPrompt}</p>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        resolveHitl()
                      }}
                      className="mt-3 flex items-center gap-2"
                    >
                      <input
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        placeholder="••••••"
                        aria-label="Verification code"
                        className="w-full rounded-lg border border-kumo-line bg-kumo-recessed px-3 py-1.5 text-center text-[13px] tracking-[0.4em] text-kumo-default outline-none placeholder:tracking-[0.3em] placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
                      />
                      <button
                        type="submit"
                        data-testid="hitl-resume"
                        className="press shrink-0 rounded-lg bg-kumo-brand px-3 py-1.5 text-[12px] font-semibold text-kumo-inverse outline-none transition-colors hover:bg-kumo-brand-hover focus-visible:ring-2 focus-visible:ring-kumo-ring"
                      >
                        Resume
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </AgentBrowserFrame>

            {/* Scrubber */}
            <div data-testid="run-scrubber" className="flex items-center gap-3 px-0.5">
              {!reduce && (
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  aria-label={playing ? 'Pause replay' : 'Play replay'}
                  className="press grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-kumo-fill text-kumo-default outline-none transition-colors hover:bg-kumo-fill-hover focus-visible:ring-2 focus-visible:ring-kumo-ring"
                >
                  {playing ? <Pause size={13} weight="fill" /> : <Play size={13} weight="fill" />}
                </button>
              )}
              <ol className="flex flex-1 items-center gap-1.5">
                {selected.steps.map((s, i) => (
                  <li key={i} className="flex-1">
                    <button
                      type="button"
                      onClick={() => go(i)}
                      aria-label={`Step ${i + 1}: ${s.label}`}
                      aria-current={i === curIndex}
                      className={`h-1.5 w-full rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                        i === curIndex ? 'bg-kumo-brand' : s.status === 'done' ? 'bg-kumo-brand/40' : s.status === 'active' ? 'bg-kumo-brand/60' : 'bg-kumo-line'
                      }`}
                    />
                  </li>
                ))}
              </ol>
              <span className="shrink-0 text-[11px] tabular-nums text-kumo-subtle">
                {curIndex + 1} / {stepCount}
              </span>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => go(curIndex - 1)}
                  disabled={curIndex === 0}
                  aria-label="Previous step"
                  className="press grid h-7 w-7 place-items-center rounded-lg bg-kumo-fill text-kumo-default outline-none transition-colors hover:bg-kumo-fill-hover focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <CaretLeft size={13} weight="bold" />
                </button>
                <button
                  type="button"
                  onClick={() => go(curIndex + 1)}
                  disabled={atEnd}
                  aria-label="Next step"
                  className="press grid h-7 w-7 place-items-center rounded-lg bg-kumo-fill text-kumo-default outline-none transition-colors hover:bg-kumo-fill-hover focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <CaretRight size={13} weight="bold" />
                </button>
              </div>
            </div>
          </div>

          {/* Synchronized step trace — click a step to scrub the frame to it */}
          <div>
            <p className="px-1 text-[11px] font-semibold uppercase tracking-wide text-kumo-subtle">Steps</p>
            <ol className="mt-1.5 flex flex-col gap-0.5">
              {selected.steps.map((step, i) => {
                const StepIcon = STEP_ICON[step.kind]
                const current = i === curIndex
                return (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => go(i)}
                      aria-current={current}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                        current ? 'bg-kumo-fill' : 'hover:bg-kumo-fill/50'
                      }`}
                    >
                      <span className={`h-2 w-2 shrink-0 rounded-full ${STEP_DOT[step.status]}`} />
                      <StepIcon size={13} weight="regular" className="shrink-0 text-kumo-inactive" />
                      <span className={`min-w-0 flex-1 truncate text-[12px] leading-[17px] ${step.status === 'pending' && !current ? 'text-kumo-inactive' : 'text-kumo-default'}`}>
                        {step.label}
                      </span>
                      {current ? (
                        <span className="shrink-0 text-[9px] font-semibold uppercase tracking-wide text-kumo-brand">Viewing</span>
                      ) : step.status === 'active' ? (
                        <span className="shrink-0 text-[9px] font-medium uppercase tracking-wide text-kumo-subtle">Now</span>
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>

          <p className="px-1 text-[11px] text-kumo-inactive">
            {selected.durationSec !== null ? `Finished in ${selected.durationSec}s` : 'In progress — a recording is saved when it finishes.'}
          </p>
        </aside>
      </div>
    </div>
  )
}
