import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Broadcast, ListChecks, MagnifyingGlass, UsersThree } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import { useAuthenticatedApi } from '../AuthContext'
import {
  KINDS,
  KIND_LABEL,
  SAMPLE_PRESENCE,
  STATUS_META,
  type PresenceEntry,
  type PresenceKind,
  type PresenceStatus,
  activeCount,
  agentsRunning,
  applyStatus,
  filterPresence,
  kindCounts,
  summarizePresence,
  type PresenceMeLike,
} from '../presence'

/**
 * Presence — the live "ACTIVE NOW" manifest (§47). Who + WHAT is working right now: people in the
 * workspace, AI agents mid-run, browser/sandbox sessions in flight, connected devices. DISTINCT from
 * /activity (the historical LOG), /agents (the roster/config) and /tasks (the work queue) — presence is
 * the NOW. The signature interactions: a kind filter + search narrow the manifest (pure filterPresence)
 * and a self-status toggle flips YOUR presence active ⇄ away (pure applyStatus).
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE data; the live bridge (a presence Durable Object the OS
 * heartbeats into) is a later slice. Derived logic (counts, filtering, the toggle) is unit-proven.
 */
export const Route = createFileRoute('/presence')({
  component: PresencePage,
})

const SELF_ID = 'you'

function PresencePage() {
  useDocumentTitle('Presence')
  const navigate = useNavigate()
  const { authenticatedApi } = useAuthenticatedApi()
  const [kind, setKind] = useState<PresenceKind | 'all'>('all')
  const [query, setQuery] = useState('')
  const [youStatus, setYouStatus] = useState<PresenceStatus>('active')
  const [me, setMe] = useState<PresenceMeLike | null>(null)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    let cancelled = false
    // LIVE: the REAL current user (whoami) — the "active now" session. Fail-soft. Always non-empty (logged in).
    authenticatedApi.whoami()
      .then((info) => { if (!cancelled) { setMe({ name: info.name }); setLoaded(true) } })
      .catch(() => { if (!cancelled) setLoaded(true) })
    return () => { cancelled = true }
  }, [authenticatedApi])
  const meSummary = summarizePresence(me, loaded)

  const entries = useMemo(() => applyStatus(SAMPLE_PRESENCE, SELF_ID, youStatus), [youStatus])
  const counts = useMemo(() => kindCounts(entries), [entries])
  const visible = useMemo(() => filterPresence(entries, kind, query), [entries, kind, query])
  const filtered = kind !== 'all' || query.trim() !== ''
  const active = useMemo(() => activeCount(entries), [entries])
  const agents = useMemo(() => agentsRunning(entries), [entries])

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Active now', value: String(active), dot: 'bg-kumo-success' },
    { label: 'People', value: String(counts.person) },
    { label: 'Agents running', value: String(agents), dot: agents > 0 ? 'bg-kumo-brand' : undefined },
    { label: 'Devices', value: String(counts.device) },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Presence"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Presence</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Who and what is working right now — your team, the agents mid-run, the browser and sandbox sessions in flight, and your connected devices.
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
            onClick={() => navigate({ to: '/agents' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <UsersThree size={13} weight="bold" className="text-kumo-brand" />
            Agents
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <Broadcast size={13} weight="bold" className="text-kumo-brand" />
            Live you · sample presence
          </span>
        </div>
      </header>

      {/* LIVE "active now" — the REAL current user from whoami, not sample. The people / agents / sessions /
          devices manifest below is sample presence. */}
      <section aria-label="Live active now" className="rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          {/* brand DOT is graphical (AA-exempt); the "Live" word is a neutral token (per kumo-accent-text-not-aa). */}
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· active now</span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-[18px] font-semibold leading-none text-kumo-strong">{meSummary.headline}</p>
          <p className="text-[12px] text-kumo-subtle">{meSummary.sub}</p>
        </div>
      </section>

      {/* Stat strip — sample presence manifest */}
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

      {/* Controls: kind filter + search + self-status toggle */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by kind">
          <FilterPill label="All" count={entries.length} active={kind === 'all'} onClick={() => setKind('all')} />
          {KINDS.map((k) => (
            <FilterPill key={k} label={KIND_LABEL[k]} count={counts[k]} active={kind === k} onClick={() => setKind(k)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search presence…"
            aria-label="Search presence"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
        <button
          type="button"
          onClick={() => setYouStatus((s) => (s === 'away' ? 'active' : 'away'))}
          className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
        >
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${youStatus === 'away' ? 'bg-kumo-inactive' : 'bg-kumo-success'}`} />
          {youStatus === 'away' ? 'Set yourself active' : 'Set yourself away'}
        </button>
      </div>

      {/* Presence manifest */}
      <section aria-label="Presence list" className="mt-4 flex flex-col gap-2.5">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-6 py-16 text-center">
            <Broadcast size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No one matches these filters.</p>
            <button type="button" onClick={() => { setKind('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          visible.map((e) => <PresenceRow key={e.id} entry={e} />)
        )}
      </section>

      <p className="mt-4 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {entries.length} · <button type="button" onClick={() => { setKind('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{active} active now · {agents} agent{agents === 1 ? '' : 's'} running · {counts.session} session{counts.session === 1 ? '' : 's'} · {counts.device} device{counts.device === 1 ? '' : 's'}.</>
        )}
      </p>
    </div>
  )
}

function PresenceRow({ entry }: { entry: PresenceEntry }) {
  const meta = STATUS_META[entry.status]
  return (
    <article className="flex items-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-4 py-3">
      <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-[13px] font-semibold text-kumo-strong">{entry.name}</span>
          {entry.you && <span className="rounded-full bg-kumo-brand/15 px-1.5 py-0.5 text-[10px] font-medium text-kumo-default">You</span>}
          <span className="rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">{KIND_LABEL[entry.kind]}</span>
          <span className="text-[12px] text-kumo-subtle">{meta.label}</span>
        </div>
        <p className="mt-0.5 truncate text-[12px] leading-4 text-kumo-subtle">{entry.context}</p>
      </div>
      <span className="shrink-0 tabular-nums text-[11px] text-kumo-inactive">{entry.lastActive}</span>
    </article>
  )
}
