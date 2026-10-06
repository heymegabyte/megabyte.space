import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Cpu, MagnifyingGlass, SquaresFour, StackSimple, StopCircle } from '@phosphor-icons/react'
import { useAuthenticatedApi } from '../AuthContext'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  LIFECYCLES,
  LIFECYCLE_META,
  SAMPLE_ENVIRONMENTS,
  type EnvLifecycle,
  type EnvironmentItem,
  type QuotaStatus,
  type WorkspaceSummary,
  applyStops,
  atRiskCount,
  autostopEtaMin,
  budgetPct,
  filterEnvironments,
  fmtUsd,
  isOverBudget,
  lifecycleCounts,
  peakQuotaPct,
  quotaStatus,
  storagePct,
  summarizeWorkspaces,
  totalCostMtd,
} from '../environments'

/**
 * Environments — the Coder-inspired workspace-GOVERNANCE surface (Brian 2026-10-06: "source inspiration
 * from Coder"). Each gadget-workspace runs in a templated, ephemeral environment with a lifecycle
 * (provision → run → autostop-when-idle), a resource QUOTA, and a budget CAP. This is the ops view —
 * DISTINCT from /workspaces (the gadget list), /compute (stateless runtime) + /billing (account spend).
 * The signature interactions: a lifecycle filter + search narrow the list (pure filterEnvironments), and
 * "Stop idle" autostops every idle env (pure applyStops — the Coder cost-governance action).
 *
 * HYBRID + HONEST: the "Live workspaces" band is REAL — the user's actual gadgets (listGadgets), each of
 * which runs in a governed environment — while the governance list below (lifecycle · quota · budget ·
 * autostop) is SAMPLE (real provisioning + idle timers + quota metering are a later slice). Augment-not-
 * replace so the demo stays full even with few real gadgets. Derived logic (counts, quota/budget, autostop
 * ETA, the workspace summary) is unit-proven.
 */
export const Route = createFileRoute('/environments')({
  component: EnvironmentsPage,
})

// Quota-bar fill is graphical (bg), so the brand/warning/danger color is AA-exempt; the % NUMBER is always
// shown as neutral text alongside, so status never relies on color alone.
const QUOTA_FILL: Record<QuotaStatus, string> = {
  ok: 'bg-kumo-brand',
  warn: 'bg-kumo-warning',
  over: 'bg-kumo-danger',
}

function EnvironmentsPage() {
  useDocumentTitle('Environments')
  const navigate = useNavigate()
  const { authenticatedApi } = useAuthenticatedApi()
  const [lifecycle, setLifecycle] = useState<EnvLifecycle | 'all'>('all')
  const [query, setQuery] = useState('')
  const [stoppedIds, setStoppedIds] = useState<string[]>([])
  const [ws, setWs] = useState<WorkspaceSummary | null>(null)
  const [wsLoaded, setWsLoaded] = useState(false)
  useEffect(() => {
    let cancelled = false
    // LIVE: the user's REAL workspaces (gadgets). Each runs in a governed environment. Fail-soft.
    authenticatedApi.listGadgets()
      .then((g) => { if (!cancelled) { setWs(summarizeWorkspaces(g)); setWsLoaded(true) } })
      .catch(() => { if (!cancelled) setWsLoaded(true) })
    return () => { cancelled = true }
  }, [authenticatedApi])

  const base = useMemo(() => applyStops(SAMPLE_ENVIRONMENTS, stoppedIds), [stoppedIds])
  const counts = useMemo(() => lifecycleCounts(base), [base])
  const visible = useMemo(() => filterEnvironments(base, lifecycle, query), [base, lifecycle, query])
  const filtered = lifecycle !== 'all' || query.trim() !== ''
  const idleIds = useMemo(() => base.filter((e) => e.lifecycle === 'idle').map((e) => e.id), [base])
  const totalCost = useMemo(() => totalCostMtd(base), [base])
  const atRisk = useMemo(() => atRiskCount(base), [base])

  function stopIdle() {
    if (idleIds.length === 0) return
    setStoppedIds((s) => [...new Set([...s, ...idleIds])])
    setLifecycle('all')
    setQuery('')
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Environments', value: String(base.length) },
    { label: 'Running', value: String(counts.running), dot: 'bg-kumo-success' },
    { label: 'Idle', value: String(counts.idle), dot: counts.idle > 0 ? 'bg-kumo-warning' : undefined },
    { label: 'At risk', value: String(atRisk), dot: atRisk > 0 ? 'bg-kumo-danger' : undefined },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Environments"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Environments</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Every workspace runs in a templated, ephemeral environment — provisioned from a blueprint, autostopped when idle, and held to a resource quota + budget cap.
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/compute' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Cpu size={13} weight="bold" className="text-kumo-brand" />
            Compute
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: '/workspaces' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <SquaresFour size={13} weight="bold" className="text-kumo-brand" />
            Workspaces
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <StackSimple size={13} weight="bold" className="text-kumo-brand" />
            Live workspaces · sample governance
          </span>
        </div>
      </header>

      {/* LIVE workspaces band — REAL gadgets (listGadgets), each runs in a governed environment. Fail-soft;
          augments the sample governance below (which stays, so the demo is full even with few real gadgets). */}
      <section aria-label="Live workspaces" className="rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          {/* brand DOT is graphical (AA-exempt); "Live" is a neutral token (per kumo-accent-text-not-aa). */}
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· your workspaces</span>
        </div>
        {!wsLoaded ? (
          <p className="mt-2 text-[13px] text-kumo-subtle">Reading your workspaces…</p>
        ) : !ws || ws.count === 0 ? (
          <p className="mt-2 text-[13px] text-kumo-subtle">No workspaces yet — create one from Home. Sample governance shown below.</p>
        ) : (
          <>
            <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
              <span className="text-[22px] font-semibold leading-none tabular-nums text-kumo-strong">{ws.count}</span>
              <span className="text-[13px] text-kumo-subtle">workspace{ws.count === 1 ? '' : 's'} · {fmtUsd(ws.totalCost)} AI spend to date</span>
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {ws.titles.slice(0, 8).map((t, i) => (
                <span key={i} className="rounded-full border border-kumo-line bg-kumo-base px-2 py-0.5 text-[11px] font-medium text-kumo-default">{t}</span>
              ))}
              {ws.titles.length > 8 && <span className="px-1 text-[11px] text-kumo-inactive">+{ws.titles.length - 8} more</span>}
            </div>
            <p className="mt-2 text-[11px] text-kumo-inactive">Each runs in a governed environment — sample governance (quota · budget · autostop) shown below.</p>
          </>
        )}
      </section>

      {/* Stat strip — sample governance */}
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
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

      {/* Controls: lifecycle filter + search + stop-idle */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by lifecycle">
          <FilterPill label="All" count={base.length} active={lifecycle === 'all'} onClick={() => setLifecycle('all')} />
          {LIFECYCLES.map((lc) => (
            <FilterPill key={lc} label={LIFECYCLE_META[lc].label} count={counts[lc]} dot={LIFECYCLE_META[lc].dot} active={lifecycle === lc} onClick={() => setLifecycle(lc)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or template…"
            aria-label="Search environments"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
        <button
          type="button"
          onClick={stopIdle}
          disabled={idleIds.length === 0}
          className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-kumo-brand px-3 py-1.5 text-[12px] font-semibold text-kumo-inverse outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:cursor-not-allowed disabled:opacity-40"
          title={idleIds.length === 0 ? 'No idle environments to stop' : `Autostop ${idleIds.length} idle environment${idleIds.length === 1 ? '' : 's'}`}
        >
          <StopCircle size={13} weight="bold" />
          Stop idle{idleIds.length > 0 ? ` (${idleIds.length})` : ''}
        </button>
      </div>

      {/* Environment list */}
      <section aria-label="Environment list" className="mt-4 flex flex-col gap-3">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-6 py-16 text-center">
            <StackSimple size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No environments match these filters.</p>
            <button type="button" onClick={() => { setLifecycle('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          visible.map((e) => <EnvCard key={e.id} env={e} />)
        )}
      </section>

      <p className="mt-4 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {base.length} · <button type="button" onClick={() => { setLifecycle('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{base.length} environments · {fmtUsd(totalCost)} this month · {atRisk} at risk · autostop reclaims idle compute automatically.</>
        )}
      </p>
    </div>
  )
}

function EnvCard({ env }: { env: EnvironmentItem }) {
  const meta = LIFECYCLE_META[env.lifecycle]
  const peak = peakQuotaPct(env)
  const qStatus = quotaStatus(peak)
  const eta = autostopEtaMin(env)
  const over = isOverBudget(env)
  const bPct = budgetPct(env)

  return (
    <article className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
      <header className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
        <span className="text-[14px] font-semibold text-kumo-strong">{env.name}</span>
        <span className="rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">{env.template}</span>
        <span className="text-[12px] text-kumo-subtle">{meta.label}</span>
        {eta !== null && (
          <span className="rounded-full bg-kumo-warning/15 px-2 py-0.5 text-[10px] font-medium text-kumo-default">
            {eta === 0 ? 'autostopping…' : `autostops in ${eta}m`}
          </span>
        )}
        <span className="ml-auto shrink-0 tabular-nums text-[11px] text-kumo-inactive">{env.lastActive}</span>
      </header>

      <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
        {/* Quota pressure */}
        <div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-kumo-subtle">Quota</span>
            <span className="tabular-nums font-medium text-kumo-default">{peak}% peak</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-kumo-tint" role="presentation">
            <div className={`h-full rounded-full ${QUOTA_FILL[qStatus]}`} style={{ width: `${Math.max(2, peak)}%` }} />
          </div>
          <p className="mt-1.5 tabular-nums text-[11px] text-kumo-inactive">
            CPU {env.cpuPct}% · Mem {env.memPct}% · Disk {storagePct(env)}% ({env.storageGb}/{env.storageCapGb} GB)
          </p>
        </div>

        {/* Budget */}
        <div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-kumo-subtle">Budget</span>
            <span className="inline-flex items-center gap-1.5 tabular-nums font-medium text-kumo-default">
              {fmtUsd(env.costMtd)} / {env.budgetCap > 0 ? fmtUsd(env.budgetCap) : 'no cap'}
              {over && <span className="rounded-full bg-kumo-danger/15 px-1.5 py-0.5 text-[10px] font-medium text-kumo-default">Over budget</span>}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-kumo-tint" role="presentation">
            <div className={`h-full rounded-full ${over ? 'bg-kumo-danger' : 'bg-kumo-brand'}`} style={{ width: `${Math.max(2, Math.min(100, bPct))}%` }} />
          </div>
          <p className="mt-1.5 tabular-nums text-[11px] text-kumo-inactive">
            {env.budgetCap > 0 ? `${bPct}% of cap` : 'no monthly cap set'} · autostop {env.autostopMin > 0 ? `${env.autostopMin}m idle` : 'off'}
          </p>
        </div>
      </div>
    </article>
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
