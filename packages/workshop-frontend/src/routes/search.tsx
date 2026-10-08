import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowRight, MagnifyingGlass } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import {
  RESULT_TYPES,
  SAMPLE_RESULTS,
  TYPE_META,
  type ResultType,
  type HighlightSegment,
  type SearchResult,
  type SearchTo,
  MAX_QUERY_LENGTH,
  countMatches,
  groupByType,
  relevancePercent,
  scoreResult,
  searchResults,
  splitHighlight,
  tokenize,
  topMatch,
  typeCounts,
} from '../search'

/**
 * Search — universal CONTENT search across everything the workspace holds (customers · forms · posts ·
 * knowledge · tasks · outputs), ranked by relevance. DISTINCT from ⌘K (which navigates ACTIONS/routes):
 * this searches the content itself. The signature interactions: one prominent box narrows + ranks every
 * record (pure `searchResults` with title-weighted AND scoring), type chips scope the index, matched
 * terms are <mark>-highlighted in each hit (pure `splitHighlight`), and every hit jumps to its owning
 * surface. Suggested queries make it one-click demoable.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE records; the live bridge (a D1 FTS5 virtual table with
 * BM25 ranking over real rows, incrementally indexed) is a later slice. Derived logic unit-proven in
 * search.test.ts.
 */
export const Route = createFileRoute('/search')({
  component: SearchPage,
})

// One-click demo queries that each surface a different slice of the index.
const SUGGESTIONS = ['Acme', 'launch', 'agent', 'security']

// Render a title/snippet with its matched terms wrapped in <mark> (brand tint + strong neutral text =
// AA-safe in both themes — the highlight is graphical, the text stays a neutral token).
function Highlighted({ segments }: { segments: HighlightSegment[] }) {
  return (
    <>
      {segments.map((seg, i) =>
        seg.match ? (
          <mark key={i} className="rounded bg-kumo-brand/20 px-0.5 text-kumo-strong">
            {seg.text}
          </mark>
        ) : (
          <span key={i}>{seg.text}</span>
        ),
      )}
    </>
  )
}

// One hit row — shared by the flat "Ranked" view and the "Grouped" view. With an active query it carries
// a relevance chip (a mini bar + a % relative to the top hit, via pure `relevancePercent`) and an honest
// "N matches" count (pure `countMatches`). The chip's bar is the only colored element (graphical → AA-exempt);
// every bit of text stays a neutral token, per kumo-accent-text-not-aa-in-light.
function ResultRow({
  r,
  terms,
  topScore,
  onOpen,
}: {
  r: SearchResult
  terms: string[]
  topScore: number
  onOpen: (to: SearchTo) => void
}) {
  const tm = TYPE_META[r.type]
  const searching = terms.length > 0
  const pct = searching ? relevancePercent(scoreResult(r, terms), topScore) : 0
  const matches = searching ? countMatches(r, terms) : 0
  return (
    <li className="flex flex-wrap items-start gap-x-3 gap-y-2 px-4 py-3">
      <span className="mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-tint px-2 py-0.5 text-[11px] font-medium text-kumo-default">
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tm.dot}`} />
        {tm.label}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium leading-[18px] text-kumo-strong">
          <Highlighted segments={splitHighlight(r.title, terms)} />
        </span>
        <span className="mt-0.5 block text-[12px] leading-[17px] text-kumo-subtle">
          <Highlighted segments={splitHighlight(r.snippet, terms)} />
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-kumo-inactive">
          <span>{r.source}</span>
          <span aria-hidden>·</span>
          <span>{r.updated}</span>
          {searching && (
            <>
              <span aria-hidden>·</span>
              <span className="tabular-nums">
                {matches} match{matches === 1 ? '' : 'es'}
              </span>
            </>
          )}
        </span>
      </span>
      <div className="mt-0.5 flex shrink-0 flex-col items-end gap-1.5">
        {searching && (
          <span className="inline-flex items-center gap-1.5" title={`Relevance ${pct}%`}>
            <span className="h-1 w-12 overflow-hidden rounded-full bg-kumo-line" aria-hidden>
              <span className="block h-full rounded-full bg-kumo-brand" style={{ width: `${pct}%` }} />
            </span>
            <span className="tabular-nums text-[11px] font-medium text-kumo-subtle">{pct}%</span>
          </span>
        )}
        <button
          type="button"
          onClick={() => onOpen(tm.to)}
          className="press inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-kumo-line px-2.5 py-1 text-[11px] font-semibold text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          aria-label={`Open ${r.title} in ${tm.label}`}
        >
          Open
          <ArrowRight size={11} weight="bold" className="text-kumo-brand" />
        </button>
      </div>
    </li>
  )
}

function SearchPage() {
  useDocumentTitle('Search')
  const navigate = useNavigate()
  const [results] = useState(() => SAMPLE_RESULTS)
  const [type, setType] = useState<ResultType | 'all'>('all')
  const [query, setQuery] = useState('')
  const [view, setView] = useState<'ranked' | 'grouped'>('ranked')

  const terms = useMemo(() => tokenize(query), [query])
  const counts = useMemo(() => typeCounts(results), [results])
  const visible = useMemo(() => searchResults(results, type, query), [results, type, query])
  const top = useMemo(() => topMatch(results, type, query), [results, type, query])
  // The top hit's raw score anchors every relevance chip (top = 100%). Only meaningful with a query.
  const topScore = useMemo(() => (terms.length && visible.length ? scoreResult(visible[0], terms) : 0), [visible, terms])
  const groups = useMemo(() => groupByType(visible), [visible])
  const searching = query.trim() !== '' || type !== 'all'

  const headline: { label: string; value: string }[] = [
    { label: 'Indexed', value: String(results.length) },
    { label: 'Types', value: String(RESULT_TYPES.length) },
    { label: searching ? 'Results' : 'Recent', value: String(visible.length) },
    { label: 'Top match', value: top },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Search"
      className="mx-auto flex h-full w-full max-w-5xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Search</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            One box over everything your workspace holds — customers, forms, posts, knowledge, tasks and outputs, ranked by relevance.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <MagnifyingGlass size={13} weight="bold" className="text-kumo-brand" />
          Preview · sample data
        </span>
      </header>

      {/* The search box — the signature interaction, autofocused for an embarrassingly-easy start */}
      <div className="relative">
        <MagnifyingGlass size={18} weight="bold" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-kumo-inactive" />
        <input
          type="search"
          autoFocus
          value={query}
          maxLength={MAX_QUERY_LENGTH}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your workspace…"
          aria-label="Search content"
          className="w-full rounded-2xl border border-kumo-line bg-kumo-base py-3.5 pl-12 pr-4 text-[15px] text-kumo-default shadow-sm outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
        />
      </div>

      {/* Suggested queries (only before the user has typed) — one-click demoability */}
      {query.trim() === '' && (
        <div className="mt-3 flex flex-wrap items-center gap-2 px-1">
          <span className="text-[11px] font-medium text-kumo-inactive">Try</span>
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setQuery(s)}
              className="press inline-flex cursor-pointer items-center rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Stat strip */}
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {headline.map((s) => (
          <li key={s.label} className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <p className="text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">{s.label}</p>
            <p className="mt-2 truncate text-[20px] font-semibold leading-none tracking-[-0.6px] tabular-nums text-kumo-strong">{s.value}</p>
          </li>
        ))}
      </ul>

      {/* Type filter chips */}
      <div className="mt-5 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by type">
        <FilterPill label="All" count={results.length} active={type === 'all'} onClick={() => setType('all')} />
        {RESULT_TYPES.map((t) => (
          <FilterPill key={t} label={TYPE_META[t].label} count={counts[t]} dot={TYPE_META[t].dot} active={type === t} onClick={() => setType(t)} />
        ))}
      </div>

      {/* View toggle — flat relevance ranking ↔ grouped by content type */}
      {visible.length > 0 && (
        <div className="mt-4 flex items-center justify-between gap-3 px-1">
          <p className="text-[11px] font-medium text-kumo-inactive">
            {searching ? `${visible.length} result${visible.length === 1 ? '' : 's'}` : `${visible.length} recent`}
          </p>
          <div className="inline-flex items-center gap-0.5 rounded-lg border border-kumo-line bg-kumo-base p-0.5" role="group" aria-label="Result view">
            {(['ranked', 'grouped'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                aria-pressed={view === v}
                className={`press cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium capitalize outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                  view === v ? 'bg-kumo-tint text-kumo-strong' : 'text-kumo-subtle hover:text-kumo-default'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      <section aria-label="Search results" className="mt-2 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <MagnifyingGlass size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No results for “{query.trim()}”.</p>
            <button
              type="button"
              onClick={() => { setQuery(''); setType('all') }}
              className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
            >
              Clear search
            </button>
          </div>
        ) : view === 'grouped' ? (
          <div className="divide-y divide-kumo-line/60">
            {groups.map((g) => {
              const gm = TYPE_META[g.type]
              return (
                <div key={g.type} data-testid="result-group">
                  <div className="flex items-center gap-2 bg-kumo-tint/40 px-4 py-2">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${gm.dot}`} />
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-kumo-subtle">{gm.label}</span>
                    <span className="tabular-nums text-[11px] font-medium text-kumo-inactive">{g.results.length}</span>
                  </div>
                  <ul className="divide-y divide-kumo-line/60">
                    {g.results.map((r) => (
                      <ResultRow key={r.id} r={r} terms={terms} topScore={topScore} onOpen={(to) => navigate({ to })} />
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        ) : (
          <ul className="divide-y divide-kumo-line/60">
            {visible.map((r) => (
              <ResultRow key={r.id} r={r} terms={terms} topScore={topScore} onOpen={(to) => navigate({ to })} />
            ))}
          </ul>
        )}
      </section>

      <p className="mt-3 px-1 text-[11px] text-kumo-inactive">
        {searching ? (
          <>Showing {visible.length} of {results.length} records · <button type="button" onClick={() => { setQuery(''); setType('all') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{results.length} records indexed across {RESULT_TYPES.length} content types · ranked by relevance, the way a D1 FTS5 index will.</>
        )}
      </p>
    </div>
  )
}
