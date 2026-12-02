import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, ClockCounterClockwise, ListChecks, MagnifyingGlass, RocketLaunch } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { useAuthenticatedApi } from '../AuthContext'
import { FilterPill } from '../components/SurfaceFilterPill'
import {
  ACTIONS,
  ACTION_META,
  SAMPLE_AUDIT,
  type GadgetLike,
  type ProvenanceAction,
  actionCounts,
  filterAudit,
  summarizeProvenanceSubjects,
  uniqueActors,
} from '../provenance'

/**
 * Provenance — the audit trail (promotes the /admin "Provenance" mock tab to a real route): who
 * changed what, when, with the before→after. The signature interactions: an action filter + search
 * narrow the trail (pure `filterAudit`), the before→after diffs render inline, and the surface
 * cross-links to Activity (live actions) + Releases (deploy history).
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE data; the live bridge (an append-only audit log) is a
 * later slice. Derived logic unit-proven in provenance.test.ts.
 */
export const Route = createFileRoute('/provenance')({
  component: ProvenancePage,
})

function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('')
}

function ProvenancePage() {
  useDocumentTitle('Provenance')
  const navigate = useNavigate()
  const { authenticatedApi } = useAuthenticatedApi()
  const [action, setAction] = useState<ProvenanceAction | 'all'>('all')
  const [query, setQuery] = useState('')

  // DEPTH: the live "tracked subjects" band — the user's REAL gadgets (listWorkspaces) are the subjects
  // whose every change this trail records, fail-soft. Deepens the sample audit trail below without
  // faking history (augment-not-replace). Pure summary (summarizeProvenanceSubjects, unit-proven).
  const [liveGadgets, setLiveGadgets] = useState<GadgetLike[] | null>(null)
  const [gadgetsLoaded, setGadgetsLoaded] = useState(false)
  useEffect(() => {
    let cancelled = false
    authenticatedApi
      .listWorkspaces()
      .then((g) => {
        if (!cancelled) {
          setLiveGadgets(g.map((x) => ({ title: x.title })))
          setGadgetsLoaded(true)
        }
      })
      .catch(() => {
        // Fail-soft: the sample trail stays fully usable; the band just reads "unavailable".
        if (!cancelled) setGadgetsLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [authenticatedApi])
  const subjects = summarizeProvenanceSubjects(liveGadgets, gadgetsLoaded)

  const counts = useMemo(() => actionCounts(SAMPLE_AUDIT), [])
  const visible = useMemo(() => filterAudit(SAMPLE_AUDIT, action, query), [action, query])
  const days = useMemo(() => [...new Set(visible.map((e) => e.day))], [visible])
  const filtered = action !== 'all' || query.trim() !== ''

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Events', value: String(SAMPLE_AUDIT.length) },
    { label: 'Actors', value: String(uniqueActors(SAMPLE_AUDIT)) },
    { label: 'Deploys', value: String(counts.deployed) },
    { label: 'Deletions', value: String(counts.deleted), dot: counts.deleted > 0 ? 'bg-kumo-danger' : undefined },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Provenance"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Provenance</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            An immutable audit trail — who changed what, when, with the before and after.
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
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
            onClick={() => navigate({ to: '/releases' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <RocketLaunch size={13} weight="bold" className="text-kumo-brand" />
            Releases
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <ClockCounterClockwise size={13} weight="bold" className="text-kumo-brand" />
            Live subjects · sample trail
          </span>
        </div>
      </header>

      {/* DEPTH: the LIVE band — the user's REAL gadgets (listWorkspaces) are the subjects whose changes this
          trail records (augment-not-replace: the sample before→after diffs below stay sample). AA-safe:
          the brand dot is graphical, "Live" is a neutral high-contrast token (kumo-accent-text-not-aa). */}
      <section aria-label="Tracked subjects" className="mb-5 rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" aria-hidden />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· your workspaces are the tracked subjects · sample trail below</span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-[18px] font-semibold leading-none text-kumo-strong">{subjects.headline}</p>
          <p className="text-[12px] text-kumo-subtle">{subjects.sub}</p>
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

      {/* Controls: action filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by action">
          <FilterPill label="All" count={SAMPLE_AUDIT.length} active={action === 'all'} onClick={() => setAction('all')} />
          {ACTIONS.map((a) => (
            <FilterPill key={a} label={ACTION_META[a].label} count={counts[a]} dot={ACTION_META[a].dot} active={action === a} onClick={() => setAction(a)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search actor, target or change…"
            aria-label="Search provenance"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      {/* Audit trail */}
      <section aria-label="Audit trail" className="mt-4 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <ClockCounterClockwise size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No events match these filters.</p>
            <button type="button" onClick={() => { setAction('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          days.map((day) => (
            <div key={day}>
              <p className="border-b border-kumo-line/70 bg-kumo-fill/40 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-kumo-subtle">{day}</p>
              <ul>
                {visible.filter((e) => e.day === day).map((e) => {
                  const meta = ACTION_META[e.action]
                  return (
                    <li key={e.id} className="flex items-start gap-3 border-b border-kumo-line/60 px-4 py-3 last:border-b-0">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-kumo-fill text-[11px] font-semibold text-kumo-strong">{initials(e.actor)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px]">
                          <span className="font-medium text-kumo-default">{e.actor}</span>
                          <span className="inline-flex items-center gap-1 text-kumo-subtle">
                            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                            {meta.label.toLowerCase()}
                          </span>
                          <span className="truncate font-mono text-[12px] text-kumo-default">{e.target}</span>
                        </span>
                        {(e.before || e.after) && (
                          <span className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                            {e.before && <span className="rounded bg-kumo-tint px-1.5 py-0.5 text-kumo-inactive line-through">{e.before}</span>}
                            {e.before && e.after && <ArrowRight size={11} weight="bold" className="text-kumo-inactive" aria-label="changed to" />}
                            {e.after && <span className="rounded bg-kumo-tint px-1.5 py-0.5 text-kumo-default">{e.after}</span>}
                          </span>
                        )}
                        {e.detail && <span className="mt-1 block text-[11px] text-kumo-inactive">{e.detail}</span>}
                      </span>
                      <span className="shrink-0 tabular-nums text-[11px] text-kumo-inactive">{e.ts}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))
        )}
      </section>

      <p className="mt-3 px-1 text-[11px] text-kumo-inactive">
        {filtered ? <>Showing {visible.length} of {SAMPLE_AUDIT.length} events · <button type="button" onClick={() => { setAction('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></> : <>{SAMPLE_AUDIT.length} events across {uniqueActors(SAMPLE_AUDIT)} actors · immutable + append-only.</>}
      </p>
    </div>
  )
}
