import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { MagnifyingGlass, Quotes, Sparkle, X } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import { accentBorder } from '../surfaceAccent'
import {
  RAG_STATUSES,
  SAMPLE_ANSWERS,
  SAMPLE_INDEXES,
  SOURCE_META,
  STATUS_META,
  SUGGESTED_QUESTIONS,
  answerFor,
  documentShares,
  filterIndexes,
  presentSourceKinds,
  ragAccent,
  readyCount,
  readyPct,
  relevancePct,
  sortedCitations,
  statusComposition,
  statusCounts,
  totalDocuments,
  type Citation,
  type RagStatus,
} from '../autorag'

export const Route = createFileRoute('/autorag')({ component: AutoRagPage })

/**
 * AI Search (AutoRAG) — Cloudflare's MANAGED retrieval-augmented generation. The signature interaction is
 * the ASK panel: pose a natural-language question and get a generated answer WITH citations back to the
 * indexed source chunks. Below it, the index registry (data source · status · documents · embedding model)
 * with per-status surfaceAccent borders. Honest "Preview · sample data"; the derived logic is pure in
 * autorag.ts (unit-proven). DISTINCT from /vectorize (raw vectors), /search (keyword FTS), /knowledge
 * (source registry) — this is the end-to-end ask → cited-answer pipeline.
 */
function AutoRagPage() {
  useDocumentTitle('AI Search')
  const [status, setStatus] = useState<RagStatus | 'all'>('all')
  const [query, setQuery] = useState('')
  // Demoable-first: default to the first suggested question so the ask panel always shows a cited answer.
  const [asked, setAsked] = useState(SUGGESTED_QUESTIONS[0])
  const [draft, setDraft] = useState('')
  // Citation drill-in — the selected citation whose retrieved chunk is previewed (null = closed).
  const [cited, setCited] = useState<Citation | null>(null)

  const indexes = SAMPLE_INDEXES
  const counts = useMemo(() => statusCounts(indexes), [indexes])
  const visible = useMemo(() => filterIndexes(indexes, status, query), [indexes, status, query])
  const answer = useMemo(() => answerFor(asked, SAMPLE_ANSWERS), [asked])
  // Stat-card micro-viz derivations (fire-268) — honest, graphical-only breakdowns of the same index set.
  const comp = useMemo(() => statusComposition(indexes), [indexes]) // Indexes: ready/indexing/error bar
  const shares = useMemo(() => documentShares(indexes), [indexes]) // Documents: kind-colored distribution bar
  const rpct = useMemo(() => readyPct(indexes), [indexes]) // Ready: query-ready ratio bar
  const kinds = useMemo(() => presentSourceKinds(indexes), [indexes]) // Sources: kind dot-legend

  const headline = [
    {
      label: 'Indexes',
      value: String(indexes.length),
      footer: (
        <>
          <div className="mt-2.5 flex h-1 w-full gap-px overflow-hidden rounded-full bg-kumo-line/60" aria-hidden="true">
            {comp
              .filter((s) => s.count > 0)
              .map((s) => (
                <span key={s.status} className={`h-full ${STATUS_META[s.status].dot}`} style={{ width: `${s.pct}%` }} />
              ))}
          </div>
          <p className="mt-1.5 text-[10.5px] leading-tight text-kumo-inactive">
            {counts.ready} ready · {counts.indexing} indexing · {counts.error} error
          </p>
        </>
      ),
    },
    {
      label: 'Documents',
      value: totalDocuments(indexes).toLocaleString(),
      footer: (
        <>
          <div className="mt-2.5 flex h-1 w-full gap-px overflow-hidden rounded-full bg-kumo-line/60" aria-hidden="true">
            {shares.map((s) => (
              <span key={s.id} className={`h-full ${SOURCE_META[s.sourceKind].dot}`} style={{ width: `${s.pct}%` }} />
            ))}
          </div>
          <p className="mt-1.5 text-[10.5px] leading-tight text-kumo-inactive">across {indexes.length} indexes</p>
        </>
      ),
    },
    {
      label: 'Ready',
      value: String(readyCount(indexes)),
      footer: (
        <>
          <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-kumo-line/60" aria-hidden="true">
            <div className="h-full rounded-full bg-kumo-brand" style={{ width: `${rpct}%` }} />
          </div>
          <p className="mt-1.5 text-[10.5px] leading-tight text-kumo-inactive">{rpct}% query-ready</p>
        </>
      ),
    },
    {
      label: 'Sources',
      value: String(kinds.length),
      footer: (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
          {kinds.map((k) => (
            <span key={k} className="inline-flex items-center gap-1 text-[10.5px] leading-tight text-kumo-inactive">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${SOURCE_META[k].dot}`} aria-hidden="true" />
              {SOURCE_META[k].label}
            </span>
          ))}
        </div>
      ),
    },
  ]

  const submit = () => {
    const q = draft.trim()
    if (q) {
      setAsked(q)
      setCited(null) // a new answer → drop the stale cited-source preview
    }
  }

  return (
    <div
      tabIndex={0}
      aria-label="AI Search"
      className="mx-auto flex h-full w-full max-w-5xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">AI Search</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Managed RAG — point an index at your content, ask in natural language, get an answer with citations. Hybrid retrieval the way AutoRAG runs it.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Sparkle size={13} weight="fill" className="text-kumo-brand" />
          Preview · sample data
        </span>
      </header>

      {/* The signature interaction — ask → cited answer. Always shows an answer (demoable-first). */}
      <section
        aria-label="Ask your indexed content"
        className="shrink-0 overflow-hidden rounded-2xl border border-kumo-line bg-gradient-to-b from-kumo-tint/50 to-kumo-base"
      >
        <div className="relative border-b border-kumo-line">
          <Sparkle size={18} weight="fill" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-kumo-brand" />
          <input
            type="search"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') submit() }}
            placeholder="Ask your indexed content…"
            aria-label="Ask a question"
            className="w-full bg-transparent py-3.5 pl-12 pr-24 text-[15px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
          <button
            type="button"
            onClick={submit}
            className="press absolute right-3 top-1/2 inline-flex -translate-y-1/2 cursor-pointer items-center gap-1.5 rounded-lg bg-kumo-brand px-3 py-1.5 text-[12px] font-semibold text-kumo-inverse outline-none transition-colors hover:bg-kumo-brand-hover focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            Ask
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-4 pt-3">
          <span className="text-[11px] font-medium text-kumo-inactive">Try</span>
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => { setDraft(''); setAsked(q); setCited(null) }}
              aria-pressed={asked === q}
              className={`press inline-flex cursor-pointer items-center rounded-full border px-2.5 py-1 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                asked === q
                  ? 'border-kumo-brand/50 bg-kumo-tint text-kumo-strong'
                  : 'border-kumo-line bg-kumo-base text-kumo-default hover:bg-kumo-tint'
              }`}
            >
              {q}
            </button>
          ))}
        </div>

        {answer && (
          <div className="px-4 pb-4 pt-3" aria-live="polite">
            <p className="text-[11px] font-semibold uppercase tracking-[0.4px] text-kumo-inactive">Answer</p>
            <p className="mt-1.5 text-[14px] leading-[22px] tracking-[-0.1px] text-kumo-default">{answer.answer}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Quotes size={14} weight="fill" className="text-kumo-subtle" aria-hidden="true" />
              <span className="sr-only">Citations (click one to see the retrieved source chunk):</span>
              {sortedCitations(answer.citations).map((c) => {
                const idx = SAMPLE_INDEXES.find((i) => i.id === c.indexId)
                const dot = idx ? SOURCE_META[idx.sourceKind].dot : 'bg-kumo-inactive'
                const active = cited?.indexId === c.indexId && cited?.title === c.title
                return (
                  <button
                    key={`${c.indexId}-${c.title}`}
                    type="button"
                    onClick={() => setCited(active ? null : c)}
                    aria-pressed={active}
                    aria-expanded={active}
                    title="View the cited source chunk"
                    className={`press inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                      active
                        ? 'border-kumo-brand/50 bg-kumo-tint text-kumo-strong'
                        : 'border-kumo-line bg-kumo-base text-kumo-default hover:bg-kumo-tint'
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
                    {c.title}
                    <span className="tabular-nums text-kumo-inactive">{relevancePct(c.score)}%</span>
                  </button>
                )
              })}
            </div>

            {/* Citation drill-in — the retrieved chunk the answer was grounded on (RAG provenance made inspectable). */}
            {cited && (
              <div
                data-testid="citation-preview"
                role="region"
                aria-label="Cited source"
                aria-live="polite"
                className="mt-3 overflow-hidden rounded-xl border border-kumo-brand/30 bg-kumo-base"
              >
                {/* A graphical relevance bar — on-brand, AA-exempt (never colored text). */}
                <div className="h-0.5 w-full bg-kumo-line" aria-hidden="true">
                  <div className="h-full bg-kumo-brand" style={{ width: `${relevancePct(cited.score)}%` }} />
                </div>
                <div className="flex items-start justify-between gap-3 border-b border-kumo-line px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        SAMPLE_INDEXES.find((i) => i.id === cited.indexId)
                          ? SOURCE_META[SAMPLE_INDEXES.find((i) => i.id === cited.indexId)!.sourceKind].dot
                          : 'bg-kumo-inactive'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-medium text-kumo-strong">{cited.title}</p>
                      <p className="truncate font-mono text-[10.5px] text-kumo-inactive">{cited.source}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className="inline-flex items-center rounded-full border border-kumo-line px-2 py-0.5 text-[10.5px] font-medium tabular-nums text-kumo-subtle"
                      title="Hybrid-retrieval relevance (BM25 + vector)"
                    >
                      {relevancePct(cited.score)}% match
                    </span>
                    <button
                      type="button"
                      onClick={() => setCited(null)}
                      aria-label="Close cited source"
                      className="press rounded-md p-1 text-kumo-inactive outline-none transition-colors hover:bg-kumo-tint hover:text-kumo-default focus-visible:ring-2 focus-visible:ring-kumo-ring"
                    >
                      <X size={13} weight="bold" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div className="px-3.5 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.4px] text-kumo-inactive">Retrieved chunk</p>
                  <blockquote className="mt-1.5 border-l-2 border-kumo-brand/40 pl-3 text-[12.5px] leading-[20px] tracking-[-0.1px] text-kumo-subtle">
                    {cited.chunk}
                  </blockquote>
                </div>
              </div>
            )}

            <p className="mt-3 text-[11px] text-kumo-inactive">
              Generated from sample data — the live bridge runs hybrid (BM25 + vector) retrieval over your real indexes and cites the chunks it used. Click a citation to inspect the retrieved source chunk.
            </p>
          </div>
        )}
      </section>

      {/* Stat strip — each card carries an honest, graphical-only micro-viz footer (fire-268). */}
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {headline.map((s) => (
          <li key={s.label} className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <p className="text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">{s.label}</p>
            <p className="mt-2 truncate text-[20px] font-semibold leading-none tracking-[-0.6px] tabular-nums text-kumo-strong">{s.value}</p>
            {s.footer}
          </li>
        ))}
      </ul>

      {/* Status filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
          <FilterPill label="All" count={indexes.length} active={status === 'all'} onClick={() => setStatus('all')} />
          {RAG_STATUSES.map((s) => (
            <FilterPill key={s} label={STATUS_META[s].label} count={counts[s]} dot={STATUS_META[s].dot} active={status === s} onClick={() => setStatus(s)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[180px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter indexes…"
            aria-label="Filter indexes by name or source"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-2 pl-9 pr-3 text-[13px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      {/* Index registry */}
      <section aria-label="Search indexes" className="mt-4 shrink-0 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <MagnifyingGlass size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No indexes match.</p>
            <button
              type="button"
              onClick={() => { setQuery(''); setStatus('all') }}
              className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
            >
              Clear filter
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-kumo-line/60">
            {visible.map((i) => {
              const sm = SOURCE_META[i.sourceKind]
              const stm = STATUS_META[i.status]
              return (
                <li
                  key={i.id}
                  data-testid="rag-index-row"
                  className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 border-l-2 px-4 py-3 ${accentBorder(ragAccent(i.status))}`}
                >
                  <span className={`h-2 w-2 shrink-0 rounded-full ${sm.dot}`} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-medium text-kumo-strong">{i.name}</span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-kumo-line px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">
                        {sm.label}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-kumo-inactive">{i.source}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 text-[11px] text-kumo-subtle">
                    <span className="hidden font-mono text-kumo-inactive sm:inline" title="Embedding model">{i.embedModel}</span>
                    <span className="tabular-nums" title="Indexed documents">{i.documents.toLocaleString()} docs</span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${stm.dot}`} aria-hidden="true" />
                      {stm.label}
                    </span>
                    <span className="hidden w-20 text-right text-kumo-inactive md:inline">{i.lastSynced}</span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <p className="mt-3 px-1 text-[11px] text-kumo-inactive">
        {indexes.length} indexes · {totalDocuments(indexes).toLocaleString()} documents embedded via Workers AI — ask above and AutoRAG retrieves + cites, the way a live AI Search instance will.
      </p>
    </div>
  )
}
