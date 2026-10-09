import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowRight, CaretRight, Code, Cpu, Kanban, MagnifyingGlass } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import {
  LANGUAGES,
  LANGUAGE_META,
  SAMPLE_RUNS,
  STATUS_META,
  type SandboxLanguage,
  type SandboxRun,
  applyKill,
  avgDurationMs,
  filterRuns,
  fmtDuration,
  languageCounts,
  outputLineCount,
  statusCounts,
} from '../sandboxes'

/**
 * Sandboxes — Cloudflare Sandboxes, the execution ladder's T3: isolated, ephemeral containers where the OS
 * runs AI-generated or untrusted code safely (§7 execution ladder · §12 Open-Full-IDE boots Sandbox · §50
 * sandboxed gadget instances). DISTINCT from /compute (the T1 Workers runtime overview), /environments
 * (persistent workspace governance) and /browser-runs (T4 headless browser) — this is the per-execution
 * code-sandbox view. The signature interactions: a language filter + search narrow the runs (pure
 * filterRuns), and "Kill" terminates a running sandbox (pure applyKill). Cross-links Compute + Tasks.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE runs; the live binding (real Sandbox executions) is a later
 * slice. Derived logic (counts, averages, kill) is unit-proven.
 */
export const Route = createFileRoute('/sandboxes')({
  component: SandboxesPage,
})

function SandboxesPage() {
  useDocumentTitle('Sandboxes')
  const navigate = useNavigate()
  const [language, setLanguage] = useState<SandboxLanguage | 'all'>('all')
  const [query, setQuery] = useState('')
  const [killedIds, setKilledIds] = useState<string[]>([])

  const base = useMemo(() => applyKill(SAMPLE_RUNS, killedIds), [killedIds])
  const counts = useMemo(() => languageCounts(base), [base])
  const status = useMemo(() => statusCounts(base), [base])
  const visible = useMemo(() => filterRuns(base, language, query), [base, language, query])
  const filtered = language !== 'all' || query.trim() !== ''

  function kill(id: string) {
    setKilledIds((k) => [...new Set([...k, id])])
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Runs', value: String(base.length) },
    { label: 'Running', value: String(status.running), dot: status.running > 0 ? 'bg-kumo-brand' : undefined },
    { label: 'Failed', value: String(status.failed + status.timeout), dot: status.failed + status.timeout > 0 ? 'bg-kumo-danger' : undefined },
    { label: 'Avg duration', value: fmtDuration(avgDurationMs(base)) },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Sandboxes"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Sandboxes</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Isolated, ephemeral containers where your agents run generated code safely — the execution ladder's T3, metered by CPU, memory and time.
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
            onClick={() => navigate({ to: '/tasks' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Kanban size={13} weight="bold" className="text-kumo-brand" />
            Tasks
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <Code size={13} weight="bold" className="text-kumo-brand" />
            Preview · sample data
          </span>
        </div>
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

      {/* Controls: language filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by language">
          <FilterPill label="All" count={base.length} active={language === 'all'} onClick={() => setLanguage('all')} />
          {LANGUAGES.map((l) => (
            <FilterPill key={l} label={LANGUAGE_META[l].label} count={counts[l]} dot={LANGUAGE_META[l].dot} active={language === l} onClick={() => setLanguage(l)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search runs…"
            aria-label="Search runs"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      {/* Run list */}
      <section aria-label="Sandbox runs" className="mt-4 flex flex-col gap-3">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-6 py-16 text-center">
            <Code size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No runs match these filters.</p>
            <button type="button" onClick={() => { setLanguage('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          visible.map((r) => <RunCard key={r.id} run={r} onKill={kill} />)
        )}
      </section>

      <p className="mt-4 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {base.length} · <button type="button" onClick={() => { setLanguage('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{base.length} runs · {status.running} running · {status.succeeded} succeeded · {status.failed + status.timeout} failed · {fmtDuration(avgDurationMs(base))} avg.</>
        )}
      </p>
    </div>
  )
}

function RunCard({ run, onKill }: { run: SandboxRun; onKill: (id: string) => void }) {
  const lang = LANGUAGE_META[run.language]
  const st = STATUS_META[run.status]
  const [open, setOpen] = useState(false)
  return (
    <article className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <span className={`h-2 w-2 shrink-0 rounded-full ${st.dot}`} />
        <span className="font-mono text-[13px] font-semibold text-kumo-strong">{run.label}</span>
        <span className="inline-flex items-center gap-1 rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">
          <span className={`h-1.5 w-1.5 rounded-full ${lang.dot}`} />
          {lang.label}
        </span>
        <span className="text-[12px] text-kumo-subtle">{st.label}</span>
        {run.status === 'running' && (
          <button
            type="button"
            onClick={() => onKill(run.id)}
            className="press ml-auto inline-flex shrink-0 cursor-pointer items-center rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            Kill
          </button>
        )}
      </div>
      <p className="mt-2 tabular-nums text-[11px] text-kumo-inactive">
        {run.trigger} · {fmtDuration(run.durationMs)} · CPU {run.cpuMs}ms · mem {run.memMb}MB{run.exitCode !== null ? ` · exit ${run.exitCode}` : ''}
      </p>
      {/* Per-run console output on expand. The scrollable <pre> is tabIndex=0 + focus-ring so it is
          keyboard-reachable (axe scrollable-region-focusable); toggle carries aria-expanded. */}
      {run.output.trim() !== '' && (
        <div className="mt-2.5">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="press inline-flex cursor-pointer items-center gap-1 rounded-md text-[11px] font-semibold text-kumo-default outline-none transition-colors hover:text-kumo-brand focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <CaretRight size={11} weight="bold" className={`text-kumo-brand transition-transform ${open ? 'rotate-90' : ''}`} />
            {open ? 'Hide output' : `Show output · ${outputLineCount(run.output)} lines`}
          </button>
          {open && (
            <pre
              tabIndex={0}
              aria-label={`Console output of ${run.label}`}
              className="mt-2 max-h-48 overflow-auto rounded-lg border border-kumo-line bg-kumo-fill/40 px-3 py-2 font-mono text-[11px] leading-[16px] text-kumo-default outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-kumo-ring"
            >{run.output}</pre>
          )}
        </div>
      )}
    </article>
  )
}
