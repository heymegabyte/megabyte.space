import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, BookOpen, Brain, CaretDown, MagnifyingGlass, PlugsConnected } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import { useAuthenticatedApi } from '../AuthContext'
import {
  KSYNC_META,
  SAMPLE_ENTRIES,
  SCOPES,
  SCOPE_META,
  type ConnectedAccountLike,
  type KnowledgeEntry,
  type KnowledgeScope,
  applyResync,
  avgConfidence,
  filterEntries,
  fmtFreshness,
  isStale,
  knowledgeSyncCounts,
  scopeCounts,
  sourceCount,
  staleCount,
  summarizeKnowledgeSources,
} from '../knowledge'

/**
 * Knowledge — VIEW 2 of the "one context layer, two views" (#33): the live OPERATIONAL knowledge layer.
 * Individual entries continuously synced FROM sources, each with provenance (which source), a confidence
 * score, a scope, and a freshness window (fresh vs STALE — what the opportunity engine flags as "stale
 * knowledge"). DISTINCT from /context (VIEW 1 — the "Context & Skills" authoring library) and /vectorize
 * (the embedding index). The signature interactions: a scope filter + search narrow the entries (pure
 * filterEntries), and Resync refreshes a stale entry (pure applyResync). Cross-links Context & Skills +
 * Connections (the sources).
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE entries; the live binding (real synced knowledge) is a later
 * slice. Derived logic (staleness, counts, resync) is unit-proven in knowledge.test.ts.
 */
export const Route = createFileRoute('/knowledge')({
  component: KnowledgePage,
})

function KnowledgePage() {
  useDocumentTitle('Knowledge')
  const navigate = useNavigate()
  const [scope, setScope] = useState<KnowledgeScope | 'all'>('all')
  const [query, setQuery] = useState('')
  const [resyncedIds, setResyncedIds] = useState<string[]>([])

  // DEPTH: the live "sources feeding your knowledge" band — the REAL connected accounts (listConnectedAccounts),
  // fail-soft. Deepens the sample "Sources" stat below; the entries stay sample (augment-not-replace). Pure
  // summary (summarizeKnowledgeSources, unit-proven).
  const { authenticatedApi } = useAuthenticatedApi()
  const [liveAccounts, setLiveAccounts] = useState<ConnectedAccountLike[] | null>(null)
  const [accountsLoaded, setAccountsLoaded] = useState(false)
  useEffect(() => {
    let cancelled = false
    authenticatedApi
      .listConnectedAccounts()
      .then((a) => {
        if (!cancelled) {
          setLiveAccounts(a.map((x) => ({ label: x.label })))
          setAccountsLoaded(true)
        }
      })
      .catch(() => {
        // Fail-soft: the sample knowledge layer stays fully usable; the band just reads "unavailable".
        if (!cancelled) setAccountsLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [authenticatedApi])
  const liveSources = summarizeKnowledgeSources(liveAccounts, accountsLoaded)

  const base = useMemo(() => applyResync(SAMPLE_ENTRIES, resyncedIds), [resyncedIds])
  const counts = useMemo(() => scopeCounts(base), [base])
  const visible = useMemo(() => filterEntries(base, scope, query), [base, scope, query])
  const filtered = scope !== 'all' || query.trim() !== ''

  function resync(id: string) {
    setResyncedIds((r) => [...new Set([...r, id])])
  }

  const stale = staleCount(base)
  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Entries', value: String(base.length) },
    { label: 'Sources', value: String(sourceCount(base)) },
    { label: 'Avg confidence', value: `${avgConfidence(base)}%` },
    { label: 'Stale', value: String(stale), dot: stale > 0 ? 'bg-kumo-warning' : undefined },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Knowledge"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Knowledge</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            The live knowledge layer your agents read from — continuously synced from your sources, each entry carrying provenance, a confidence score and a freshness window.
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/context' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <BookOpen size={13} weight="bold" className="text-kumo-brand" />
            Context &amp; Skills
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
            <Brain size={13} weight="bold" className="text-kumo-brand" />
            Live sources · sample entries
          </span>
        </div>
      </header>

      {/* DEPTH: the LIVE band — the REAL connected accounts (listConnectedAccounts) feeding this knowledge
          layer, deepening the sample "Sources" stat below (augment-not-replace). AA-safe: the brand dot is
          graphical; "Live" is a neutral high-contrast token (per the kumo-accent-text-not-aa lesson). */}
      <section aria-label="Live knowledge sources" className="mb-4 rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" aria-hidden />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· sources feeding your knowledge · sample entries below</span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-[18px] font-semibold leading-none text-kumo-strong">{liveSources.headline}</p>
          <p className="text-[12px] text-kumo-subtle">{liveSources.sub}</p>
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

      {/* Controls: scope filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by scope">
          <FilterPill label="All" count={base.length} active={scope === 'all'} onClick={() => setScope('all')} />
          {SCOPES.map((s) => (
            <FilterPill key={s} label={SCOPE_META[s].label} count={counts[s]} dot={SCOPE_META[s].dot} active={scope === s} onClick={() => setScope(s)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search knowledge…"
            aria-label="Search knowledge"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      {/* Entry list */}
      <section aria-label="Knowledge entries" className="mt-4 flex flex-col gap-3">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-6 py-16 text-center">
            <Brain size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No knowledge entries match these filters.</p>
            <button type="button" onClick={() => { setScope('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          visible.map((e) => <EntryCard key={e.id} entry={e} onResync={resync} />)
        )}
      </section>

      <p className="mt-4 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {base.length} · <button type="button" onClick={() => { setScope('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{base.length} entries · {sourceCount(base)} sources · {avgConfidence(base)}% avg confidence · {stale} stale.</>
        )}
      </p>
    </div>
  )
}

function EntryCard({ entry, onResync }: { entry: KnowledgeEntry; onResync: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const sc = SCOPE_META[entry.scope]
  const stale = isStale(entry)
  const syncCounts = knowledgeSyncCounts(entry.syncLog)
  const syncSummary = [
    syncCounts.synced ? `${syncCounts.synced} synced` : '',
    syncCounts.unchanged ? `${syncCounts.unchanged} no change` : '',
    syncCounts.failed ? `${syncCounts.failed} failed` : '',
  ]
    .filter(Boolean)
    .join(' · ')
  const moreDocs = entry.docs - entry.documents.length
  const panelId = `knowledge-detail-${entry.id}`
  return (
    <article className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
      <div className="flex items-start gap-2">
        {/* Expand trigger — accessible name = the entry title (no aria-label masking) */}
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          aria-controls={panelId}
          className="press -m-1 flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg p-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring"
        >
          <span className={`h-2 w-2 shrink-0 rounded-full ${sc.dot}`} />
          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-kumo-strong">{entry.title}</span>
          <CaretDown
            size={13}
            weight="bold"
            aria-hidden
            className={`shrink-0 text-kumo-inactive transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
        {stale && (
          <button
            type="button"
            onClick={() => onResync(entry.id)}
            className="press inline-flex shrink-0 cursor-pointer items-center rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            Resync
          </button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className="inline-flex items-center gap-1 rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">
          <span className={`h-1.5 w-1.5 rounded-full ${sc.dot}`} />
          {sc.label}
        </span>
        <span className="text-[12px] text-kumo-subtle">via {entry.source}</span>
        <span className="tabular-nums text-[11px] text-kumo-inactive">· {entry.confidence}% confidence · {entry.docs} docs ·</span>
        {stale ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-kumo-subtle">
            <span className="h-1.5 w-1.5 rounded-full bg-kumo-warning" />
            Stale · synced {fmtFreshness(entry.syncedHoursAgo)}
          </span>
        ) : (
          <span className="text-[11px] text-kumo-inactive">synced {fmtFreshness(entry.syncedHoursAgo)}</span>
        )}
      </div>

      {expanded && (
        <div id={panelId} className="mt-3 flex flex-col gap-3 border-t border-kumo-line pt-3">
          {/* Synced documents — the source docs backing this entry (a sample of the full count) */}
          <div>
            <p className="text-[11px] font-medium text-kumo-subtle">
              Documents <span className="tabular-nums text-kumo-inactive">· {entry.docs}</span>
            </p>
            <ul className="mt-1.5 flex flex-wrap gap-1">
              {entry.documents.map((d) => (
                <li key={d} className="rounded border border-kumo-line bg-kumo-tint px-1.5 py-0.5 text-[10px] leading-none text-kumo-subtle">
                  {d}
                </li>
              ))}
              {moreDocs > 0 && (
                <li className="rounded px-1.5 py-0.5 text-[10px] leading-none text-kumo-inactive">+{moreDocs} more</li>
              )}
            </ul>
          </div>
          {/* Per-entry sync log — graphical outcome DOT; the detail is neutral text (AA both themes) */}
          <div>
            <p className="text-[11px] font-medium text-kumo-subtle">
              Sync log <span className="tabular-nums text-kumo-inactive">· {entry.syncLog.length}</span>
              {syncSummary && <span className="text-kumo-inactive"> · {syncSummary}</span>}
            </p>
            <ul className="mt-1.5 flex flex-col gap-1">
              {entry.syncLog.map((run, i) => (
                <li key={i} className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-kumo-default">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${KSYNC_META[run.outcome].dot}`} title={KSYNC_META[run.outcome].label} />
                    <span className="text-kumo-subtle">{KSYNC_META[run.outcome].label}</span>
                    <span className="ml-auto shrink-0 tabular-nums text-kumo-inactive">{run.at}</span>
                  </div>
                  {run.note && <p className="pl-3 text-[11px] leading-[15px] text-kumo-inactive">{run.note}</p>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </article>
  )
}
