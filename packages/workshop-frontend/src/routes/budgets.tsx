import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { MagnifyingGlass, Wallet, Plus, Timer } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import { accentBorder } from '../surfaceAccent'
import {
  SCOPES,
  SCOPE_META,
  STATUS_META,
  SAMPLE_BUDGETS,
  type Budget,
  type BudgetScope,
  type BudgetStatus,
  filterBudgets,
  scopeCounts,
  statusOf,
  utilization,
  remaining,
  totalCap,
  totalSpent,
  overCount,
  formatUsd,
  makeBudget,
  spendTrajectory,
  projectedCapHit,
} from '../budgets'

// Sparkline stroke color by status — the trajectory echoes the utilization bar's band so a glance at
// either reads the same risk. SVG uses currentColor; these set it. (Graphical, AA-exempt.)
const SPARK_COLOR: Record<BudgetStatus, string> = {
  under: 'text-kumo-success',
  near: 'text-kumo-warning',
  over: 'text-kumo-danger',
}

// A compact MTD spend-trajectory sparkline: the cumulative burn curve (seeded, deterministic) rising
// toward a faint dashed CAP reference line. When a budget is over cap, the curve crosses above the
// line — the "headed over" signal the flat utilization bar can't convey. Decorative (the exact
// numbers live in the row text), so aria-hidden.
function TrajectorySparkline({ budget, status }: { budget: Budget; status: BudgetStatus }) {
  const pts = spendTrajectory(budget)
  const w = 72
  const h = 24
  const max = Math.max(budget.cap, budget.spent, 1)
  const stepX = pts.length > 1 ? w / (pts.length - 1) : w
  const y = (v: number) => h - (Math.min(v, max) / max) * (h - 3) - 1.5
  const line = pts.map((v, i) => `${(i * stepX).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const capY = y(budget.cap).toFixed(1)
  return (
    <svg
      data-testid="budget-sparkline"
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`hidden shrink-0 sm:block ${SPARK_COLOR[status]}`}
    >
      <line x1="0" y1={capY} x2={w} y2={capY} stroke="currentColor" strokeWidth="0.75" strokeDasharray="2 2" opacity="0.35" />
      <polygon points={`0,${h} ${line} ${w},${h}`} fill="currentColor" opacity="0.1" />
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Budgets — cost GOVERNANCE for an autonomous business: the spend caps, alert thresholds, and
 * per-scope quotas that keep agents/workspaces/gadgets from running away with the bill. A NORTH-STAR
 * primitive (per-agent budget · workspace cost governance · account rate-limits · metered cost),
 * DISTINCT from /billing (which shows what you SPENT). The signature interactions: scope filter +
 * search narrow the list (pure `filterBudgets`), each row shows a utilization bar + a derived status
 * (pure `statusOf` — on-track / near-cap / over-cap), and the composer sets a NEW cap (pure, bounded
 * `makeBudget`). Over/near rows carry a status LEFT-BORDER so the at-risk budgets pop out of the list.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE budgets; the live bridge — real MTD spend metered per
 * scope off AI Gateway + Workers usage, enforcing a cap by degrading a route to a cheaper model (or
 * pausing it) — is a later slice. Derived logic unit-proven in budgets.test.ts.
 */
export const Route = createFileRoute('/budgets')({
  component: BudgetsPage,
})

function BudgetsPage() {
  useDocumentTitle('Budgets')
  const [scope, setScope] = useState<BudgetScope | 'all'>('all')
  const [query, setQuery] = useState('')
  const [composing, setComposing] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [draftCap, setDraftCap] = useState('')
  const [draftScope, setDraftScope] = useState<BudgetScope>('account')
  const [budgets, setBudgets] = useState<Budget[]>(SAMPLE_BUDGETS)

  // Today's position in the month drives the run-rate cap projection. Captured once on mount (a
  // filter/search re-render must not shift the projected dates); the pure helper does the math.
  const [{ dayOfMonth, daysInMonth }] = useState(() => {
    const now = new Date()
    return {
      dayOfMonth: now.getDate(),
      daysInMonth: new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(),
    }
  })

  const counts = useMemo(() => scopeCounts(budgets), [budgets])
  const visible = useMemo(() => filterBudgets(budgets, scope, query), [budgets, scope, query])
  const filtered = scope !== 'all' || query.trim() !== ''

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Budgets', value: String(budgets.length) },
    { label: 'Monthly cap', value: formatUsd(totalCap(budgets)) },
    { label: 'Spent MTD', value: formatUsd(totalSpent(budgets)) },
    { label: 'Over cap', value: String(overCount(budgets)), dot: STATUS_META.over.dot },
  ]

  function addBudget(e: React.FormEvent) {
    e.preventDefault()
    const cap = Number.parseFloat(draftCap)
    if (!draftName.trim() || !Number.isFinite(cap) || cap <= 0) return
    setBudgets((prev) => [makeBudget(draftName, draftScope, cap, 'Oct 2026'), ...prev])
    setDraftName('')
    setDraftCap('')
    setDraftScope('account')
    setComposing(false)
  }

  return (
    <div
      tabIndex={0}
      aria-label="Budgets"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Budgets</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Spend caps + alert thresholds per agent, workspace, gadget, or account — the guardrails that keep an autonomous business on budget.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Wallet size={13} weight="bold" className="text-kumo-brand" />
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

      {/* Controls: scope filter + search + add */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by scope">
          <FilterPill label="All" count={budgets.length} active={scope === 'all'} onClick={() => setScope('all')} />
          {SCOPES.map((sc) => (
            <FilterPill
              key={sc}
              label={SCOPE_META[sc].label}
              count={counts[sc]}
              dot={SCOPE_META[sc].dot}
              active={scope === sc}
              onClick={() => setScope(sc)}
            />
          ))}
        </div>
        <div className="relative ml-auto min-w-[180px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search budgets…"
            aria-label="Search budgets"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
        <button
          type="button"
          onClick={() => setComposing((v) => !v)}
          aria-expanded={composing}
          className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line bg-kumo-base px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
        >
          <Plus size={13} weight="bold" className="text-kumo-brand" />
          Add budget
        </button>
      </div>

      {/* Composer */}
      {composing && (
        <form onSubmit={addBudget} aria-label="Add a budget" className="mt-3 flex flex-wrap items-end gap-2 rounded-2xl border border-kumo-line bg-kumo-fill/40 p-4">
          <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-[11px] font-medium text-kumo-subtle">
            Name
            <input
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="e.g. Research agent"
              aria-label="Budget name"
              className="rounded-lg border border-kumo-line bg-kumo-base py-1.5 px-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
            />
          </label>
          <label className="flex w-28 flex-col gap-1 text-[11px] font-medium text-kumo-subtle">
            Monthly cap
            <input
              type="number"
              min="1"
              value={draftCap}
              onChange={(e) => setDraftCap(e.target.value)}
              placeholder="$"
              aria-label="Monthly cap in dollars"
              className="rounded-lg border border-kumo-line bg-kumo-base py-1.5 px-3 text-[12px] tabular-nums text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
            />
          </label>
          <label className="flex w-32 flex-col gap-1 text-[11px] font-medium text-kumo-subtle">
            Scope
            <select
              value={draftScope}
              onChange={(e) => setDraftScope(e.target.value as BudgetScope)}
              aria-label="Budget scope"
              className="cursor-pointer rounded-lg border border-kumo-line bg-kumo-base py-1.5 px-3 text-[12px] text-kumo-default outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring"
            >
              {SCOPES.map((sc) => (
                <option key={sc} value={sc}>{SCOPE_META[sc].label}</option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-brand/40 bg-kumo-brand/10 px-3 py-1.5 text-[12px] font-semibold text-kumo-brand outline-none transition-colors hover:bg-kumo-brand/20 focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            Add budget
          </button>
        </form>
      )}

      {/* List */}
      <section aria-label="Budgets" className="mt-4 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <Wallet size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No budgets match these filters.</p>
            <button
              type="button"
              onClick={() => { setScope('all'); setQuery('') }}
              className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-kumo-line/60">
            {visible.map((bud) => {
              const st = statusOf(bud)
              const meta = STATUS_META[st]
              const pct = Math.round(utilization(bud) * 100)
              const barWidth = Math.min(100, pct)
              const proj = projectedCapHit(bud, dayOfMonth, daysInMonth)
              const projDot =
                proj.status === 'over'
                  ? STATUS_META.over.dot
                  : proj.status === 'within'
                    ? STATUS_META.near.dot
                    : proj.status === 'beyond'
                      ? STATUS_META.under.dot
                      : ''
              return (
                <li key={bud.id} className={`border-l-2 px-4 py-3.5 transition-colors hover:bg-kumo-fill/50 ${accentBorder(meta.accent)}`}>
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${SCOPE_META[bud.scope].dot}`} />
                      <span className="truncate text-[13px] font-medium text-kumo-default">{bud.name}</span>
                      <span className="shrink-0 rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-kumo-subtle">{SCOPE_META[bud.scope].label}</span>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-kumo-subtle">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-3">
                    <TrajectorySparkline budget={bud} status={st} />
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-kumo-tint" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${bud.name} utilization`}>
                      <div className={`h-full rounded-full ${meta.bar}`} style={{ width: `${barWidth}%` }} />
                    </div>
                    <span className="shrink-0 text-[12px] font-semibold tabular-nums text-kumo-strong">{pct}%</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] tabular-nums text-kumo-inactive">
                    <span><span className="text-kumo-subtle">{formatUsd(bud.spent)}</span> of {formatUsd(bud.cap)}</span>
                    <span>·</span>
                    <span>{st === 'over' ? `${formatUsd(bud.spent - bud.cap)} over` : `${formatUsd(remaining(bud))} left`}</span>
                    <span>·</span>
                    <span>alert {Math.round(bud.alertAt * 100)}%</span>
                    <span>·</span>
                    <span>{bud.period}</span>
                    {/* Run-rate cap projection — the forward-looking readout. Neutral text (AA-safe);
                        urgency lives on the graphical dot. Anchors the row's right edge as an ETA-to-cap. */}
                    <span className="ml-auto inline-flex items-center gap-1 font-medium text-kumo-subtle" data-testid="cap-projection" title="Projected at the current run rate">
                      <Timer size={12} weight="bold" className="text-kumo-inactive" aria-hidden="true" />
                      {projDot && <span className={`h-1 w-1 shrink-0 rounded-full ${projDot}`} aria-hidden="true" />}
                      {proj.label}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <p className="mt-3 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {budgets.length} budgets <button type="button" onClick={() => { setScope('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">· clear</button></>
        ) : (
          <>Governing {formatUsd(totalSpent(budgets))} of {formatUsd(totalCap(budgets))} monthly across {budgets.length} caps.</>
        )}
      </p>
    </div>
  )
}
