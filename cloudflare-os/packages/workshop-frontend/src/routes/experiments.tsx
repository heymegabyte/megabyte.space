import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { Check, Flask, RocketLaunch, TrendDown, TrendUp, Trophy } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  SAMPLE_EXPERIMENTS,
  STATUS_META,
  type Variant,
  controlOf,
  convRate,
  experimentStats,
  formatPct,
  lift,
  winningVariant,
} from '../experiments'

/**
 * Experiments — A/B testing (the "PostHog telemetry → action" North-Star characteristic,
 * ULTIMATE-REQUIREMENTS §45). Megabyte runs variants, measures conversion lift vs the control, and
 * ships the winner. Clicking an experiment opens its variant breakdown — the signature; a settled
 * experiment exposes a working "Ship the winner" action.
 *
 * DEMO-LEVEL + HONEST: experiments are clearly-labeled SAMPLE data; shipping resolves locally. The
 * live bridge (real PostHog experiments + assignment + decisions) is a later slice. Derived logic
 * (conversion rate, lift, winner, stats) is unit-proven in experiments.test.ts.
 */
export const Route = createFileRoute('/experiments')({
  component: ExperimentsPage,
})

function ExperimentsPage() {
  useDocumentTitle('Experiments')
  const stats = useMemo(() => experimentStats(SAMPLE_EXPERIMENTS), [])
  const [selectedId, setSelectedId] = useState(SAMPLE_EXPERIMENTS[1].id) // default to the running one
  const selected = useMemo(() => SAMPLE_EXPERIMENTS.find((e) => e.id === selectedId) ?? SAMPLE_EXPERIMENTS[0], [selectedId])
  const [shipped, setShipped] = useState<Record<string, true>>({})

  const control = controlOf(selected)
  const winner = winningVariant(selected)
  const maxRate = Math.max(...selected.variants.map(convRate), 0.0001)

  const headline: { label: string; value: number }[] = [
    { label: 'Running', value: stats.running },
    { label: 'Winners', value: stats.winners },
    { label: 'Experiments', value: stats.total },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Experiments"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Experiments</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Megabyte runs variants, measures the lift, and ships the winner — so every change earns its place.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Flask size={13} weight="bold" className="text-kumo-brand" />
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
        {/* Experiments list */}
        <section aria-label="Experiments" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
          <ul>
            {SAMPLE_EXPERIMENTS.map((e) => {
              const status = STATUS_META[e.status]
              const active = e.id === selected.id
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(e.id)}
                    aria-pressed={active}
                    aria-label={`Experiment: ${e.name}`}
                    className={`flex w-full flex-col gap-1 border-b border-kumo-line/70 px-4 py-3 text-left outline-none transition-colors last:border-b-0 focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                      active ? 'bg-kumo-fill' : 'hover:bg-kumo-fill/60'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium tracking-[-0.1px] text-kumo-default">{e.name}</span>
                      <span className="shrink-0 text-[11px] text-kumo-inactive">{e.startedDays}d</span>
                    </span>
                    <span className="truncate text-[12px] leading-4 text-kumo-subtle">Goal · {e.goal}</span>
                    <span className="flex items-center gap-1.5 text-[10px] font-medium text-kumo-default">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${status.dot}`} />
                      {status.label}
                      <span className="text-kumo-inactive">· {e.variants.length} variants</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Selected experiment detail — variant breakdown */}
        <aside aria-label={`Experiment: ${selected.name}`} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-kumo-line bg-kumo-base p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold tracking-[-0.2px] text-kumo-strong">{selected.name}</h2>
              <p className="mt-0.5 text-[12px] text-kumo-subtle">Goal · {selected.goal} · running {selected.startedDays} days</p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-kumo-default">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_META[selected.status].dot}`} />
              {STATUS_META[selected.status].label}
            </span>
          </div>

          {/* Variants */}
          <ul className="flex flex-col gap-2.5 border-t border-kumo-line pt-3">
            {selected.variants.map((v: Variant) => {
              const rate = convRate(v)
              const isWinner = selected.status === 'winner' && winner?.name === v.name
              const liftFrac = control && !v.isControl ? lift(v, control) : 0
              const Trend = liftFrac >= 0 ? TrendUp : TrendDown
              return (
                <li key={v.name} className={`rounded-xl border px-3.5 py-3 ${isWinner ? 'border-kumo-brand bg-kumo-brand/5' : 'border-kumo-line'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-[13px] font-medium tracking-[-0.1px] text-kumo-default">{v.name}</span>
                      {v.isControl && <span className="shrink-0 rounded bg-kumo-tint px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-kumo-subtle">Control</span>}
                      {isWinner && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-kumo-brand/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-kumo-default">
                          <Trophy size={9} weight="fill" className="text-kumo-brand" />
                          Winner
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-[15px] font-semibold tabular-nums text-kumo-strong">{formatPct(rate)}</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-kumo-tint">
                    <div className={`h-full rounded-full ${isWinner ? 'bg-kumo-brand' : 'bg-kumo-brand/50'}`} style={{ width: `${Math.round((rate / maxRate) * 100)}%` }} />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-kumo-inactive">
                    <span>{v.conversions.toLocaleString('en-US')} / {v.visitors.toLocaleString('en-US')} converted</span>
                    {!v.isControl && control && (
                      <span className="inline-flex items-center gap-0.5 text-kumo-default">
                        {/* neutral text + colored arrow (icon exempt from text-contrast) */}
                        <Trend size={11} weight="bold" className={liftFrac >= 0 ? 'text-kumo-brand' : 'text-kumo-inactive'} />
                        {formatPct(liftFrac, true)} vs control
                      </span>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>

          {/* Ship-the-winner action (settled experiments) */}
          <div className="border-t border-kumo-line pt-3">
            {shipped[selected.id] ? (
              <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-kumo-default">
                <Check size={14} weight="bold" className="text-kumo-brand" />
                Shipped {winner?.name.split(' · ')[0] ?? 'the winner'} to 100% of traffic
              </span>
            ) : selected.status === 'winner' && winner ? (
              <button
                type="button"
                onClick={() => setShipped((s) => ({ ...s, [selected.id]: true }))}
                className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-kumo-brand px-3.5 py-2 text-[13px] font-semibold text-kumo-inverse outline-none transition-colors hover:bg-kumo-brand-hover focus-visible:ring-2 focus-visible:ring-kumo-ring"
              >
                <RocketLaunch size={14} weight="bold" />
                Ship the winner
              </button>
            ) : (
              <span className="text-[12px] text-kumo-subtle">
                {selected.status === 'running' ? 'Still gathering data — no decision yet.' : 'No significant difference — keeping the control.'}
              </span>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
