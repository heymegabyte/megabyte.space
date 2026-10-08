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
  MAX_QUERY_LENGTH,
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

function SearchPage() {
  useDocumentTitle('Search')
  const navigate = useNavigate()
  const [results] = useState(() => SAMPLE_RESULTS)
  const [type, setType] = useState<ResultType | 'all'>('all')
  const [query, setQuery] = useState('')

  const terms = useMemo(() => tokenize(query), [query])
  const counts = useMemo(() => typeCounts(results), [results])
  const visible = useMemo(() => searchResults(results, type, query), [results, type, query])
  const top = useMemo(() => topMatch(results, type, query), [results, type, query])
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

      {/* Results */}
      <section aria-label="Search results" className="mt-4 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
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
        ) : (
          <ul className="divide-y divide-kumo-line/60">
            {visible.map((r) => {
              const tm = TYPE_META[r.type]
              return (
                <li key={r.id} className="flex flex-wrap items-start gap-x-3 gap-y-2 px-4 py-3">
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
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate({ to: tm.to })}
                    className="press mt-0.5 inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-kumo-line px-2.5 py-1 text-[11px] font-semibold text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
                    aria-label={`Open ${r.title} in ${tm.label}`}
                  >
                    Open
                    <ArrowRight size={11} weight="bold" className="text-kumo-brand" />
                  </button>
                </li>
              )
            })}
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
