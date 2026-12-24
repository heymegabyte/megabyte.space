import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Brain, CaretDown, CloudArrowDown, MagnifyingGlass, PlugsConnected } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import { useAuthenticatedApi } from '../AuthContext'
import {
  KINDS,
  KIND_META,
  SAMPLE_SOURCES,
  STATUS_META,
  SYNC_OUTCOME_META,
  type Source,
  type SourceKind,
  applySyncNow,
  filterSources,
  fmtCount,
  kindCounts,
  statusCounts,
  summarizeConnectedSources,
  syncOutcomeCounts,
  totalRecords,
  type ConnectedSourceLike,
} from '../sources'

/**
 * Sources — the sync-CONNECTOR manifest behind the knowledge layer (primitive list "Knowledge · Sources ·
 * Artifacts"). The external systems the OS continuously pulls from (Notion / GitHub / Zendesk / Drive /
 * PostHog / crawls), each with its ingest health, sync frequency, records synced + last-sync time. DISTINCT
 * from /connections (the OAuth account grants — the auth layer) and /knowledge (the synced entries — the
 * content): this is the ingest-pipeline view, one row per connector. The signature interactions: a kind
 * filter + search narrow the sources (pure filterSources), and "Sync now" kicks a connector into syncing
 * (pure applySyncNow). Cross-links Knowledge + Connections.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE sources; the live binding (real synced connectors) is a later
 * slice. Derived logic (counts, totals, sync-now) is unit-proven in sources.test.ts.
 */
export const Route = createFileRoute('/sources')({
  component: SourcesPage,
})

function SourcesPage() {
  useDocumentTitle('Sources')
  const navigate = useNavigate()
  const { authenticatedApi } = useAuthenticatedApi()
  const [kind, setKind] = useState<SourceKind | 'all'>('all')
  const [query, setQuery] = useState('')
  const [syncedIds, setSyncedIds] = useState<string[]>([])
  const [accounts, setAccounts] = useState<ConnectedSourceLike[] | null>(null)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    let cancelled = false
    // LIVE: the REAL connected accounts (listConnectedAccounts) that back these sync connectors. Fail-soft.
    authenticatedApi.listConnectedAccounts()
      .then((a) => { if (!cancelled) { setAccounts(a.map((x) => ({ label: x.label }))); setLoaded(true) } })
      .catch(() => { if (!cancelled) setLoaded(true) })
    return () => { cancelled = true }
  }, [authenticatedApi])
  const connSummary = summarizeConnectedSources(accounts, loaded)

  const base = useMemo(() => applySyncNow(SAMPLE_SOURCES, syncedIds), [syncedIds])
  const counts = useMemo(() => kindCounts(base), [base])
  const status = useMemo(() => statusCounts(base), [base])
  const visible = useMemo(() => filterSources(base, kind, query), [base, kind, query])
  const filtered = kind !== 'all' || query.trim() !== ''

  function syncNow(id: string) {
    setSyncedIds((s) => [...new Set([...s, id])])
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Sources', value: String(base.length) },
    { label: 'Healthy', value: String(status.healthy), dot: status.healthy > 0 ? 'bg-kumo-success' : undefined },
    { label: 'Records', value: fmtCount(totalRecords(base)) },
    { label: 'Syncing', value: String(status.syncing), dot: status.syncing > 0 ? 'bg-kumo-brand' : undefined },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Sources"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Sources</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            The external systems your knowledge layer continuously syncs from — each connector with its ingest health, cadence and record count.
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/knowledge' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Brain size={13} weight="bold" className="text-kumo-brand" />
            Knowledge
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: '/connections' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <PlugsConnected size={13} weight="bold" className="text-kumo-brand" />
            Connections
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <CloudArrowDown size={13} weight="bold" className="text-kumo-brand" />
            Live accounts · sample sync
          </span>
        </div>
      </header>

      {/* LIVE connected sources — REAL accounts from listConnectedAccounts, not sample. The sync health /
          records / cadence below are sample status. */}
      <section aria-label="Live connected sources" className="rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          {/* brand DOT is graphical (AA-exempt); the "Live" word is a neutral token (per kumo-accent-text-not-aa). */}
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· your connected accounts</span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-[22px] font-semibold leading-none tabular-nums text-kumo-strong">{connSummary.headline}</p>
          <p className="text-[12px] text-kumo-subtle">{connSummary.sub}</p>
        </div>
      </section>

      {/* Stat strip — sample sync status */}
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

      {/* Controls: kind filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by kind">
          <FilterPill label="All" count={base.length} active={kind === 'all'} onClick={() => setKind('all')} />
          {KINDS.map((k) => (
            <FilterPill key={k} label={KIND_META[k].label} count={counts[k]} dot={KIND_META[k].dot} active={kind === k} onClick={() => setKind(k)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sources…"
            aria-label="Search sources"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      {/* Source list */}
      <section aria-label="Sources" className="mt-4 flex flex-col gap-3">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-6 py-16 text-center">
            <CloudArrowDown size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No sources match these filters.</p>
            <button type="button" onClick={() => { setKind('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          visible.map((s) => <SourceCard key={s.id} source={s} onSync={syncNow} />)
        )}
      </section>

      <p className="mt-4 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {base.length} · <button type="button" onClick={() => { setKind('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{base.length} sources · {status.healthy} healthy · {fmtCount(totalRecords(base))} records · {status.syncing} syncing.</>
        )}
      </p>
    </div>
  )
}

function SourceCard({ source, onSync }: { source: Source; onSync: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const ki = KIND_META[source.kind]
  const st = STATUS_META[source.status]
  const logCounts = syncOutcomeCounts(source.syncLog)
  const logSummary = [
    logCounts.ok ? `${logCounts.ok} ok` : '',
    logCounts.partial ? `${logCounts.partial} partial` : '',
    logCounts.failed ? `${logCounts.failed} failed` : '',
  ]
    .filter(Boolean)
    .join(' · ')
  const panelId = `source-log-${source.id}`
  return (
    <article className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
      <div className="flex items-start gap-2">
        {/* Expand trigger — accessible name = the source name (no aria-label masking) */}
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          aria-controls={panelId}
          className="press -m-1 flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg p-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring"
        >
          <span className={`h-2 w-2 shrink-0 rounded-full ${st.dot}`} />
          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-kumo-strong">{source.name}</span>
          <CaretDown
            size={13}
            weight="bold"
            aria-hidden
            className={`shrink-0 text-kumo-inactive transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
        {source.status !== 'syncing' && (
          <button
            type="button"
            onClick={() => onSync(source.id)}
            className="press inline-flex shrink-0 cursor-pointer items-center rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            Sync now
          </button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className="inline-flex items-center gap-1 rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">
          <span className={`h-1.5 w-1.5 rounded-full ${ki.dot}`} />
          {ki.label}
        </span>
        <span className="text-[12px] text-kumo-subtle">{st.label}</span>
        <span className="tabular-nums text-[11px] text-kumo-inactive">· {fmtCount(source.records)} records · {source.frequency} · synced {source.lastSync}</span>
      </div>

      {expanded && (
        <div id={panelId} className="mt-3 border-t border-kumo-line pt-3">
          <p className="text-[11px] font-medium text-kumo-subtle">
            Sync log <span className="tabular-nums text-kumo-inactive">· {source.syncLog.length}</span>
            {logSummary && <span className="text-kumo-inactive"> · {logSummary}</span>}
          </p>
          <ul className="mt-1.5 flex flex-col gap-1.5">
            {source.syncLog.map((run, i) => (
              <li key={i} className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1.5 text-[11px] text-kumo-default">
                  {/* graphical outcome DOT; the run detail is neutral text (AA both themes) */}
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${SYNC_OUTCOME_META[run.outcome].dot}`} title={SYNC_OUTCOME_META[run.outcome].label} />
                  <span className="shrink-0 tabular-nums">+{fmtCount(run.records)} records</span>
                  <span className="text-kumo-subtle">{SYNC_OUTCOME_META[run.outcome].label}</span>
                  <span className="ml-auto shrink-0 tabular-nums text-kumo-inactive">{run.startedAgo}</span>
                </div>
                {run.note && <p className="pl-3 text-[11px] leading-[15px] text-kumo-inactive">{run.note}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  )
}
