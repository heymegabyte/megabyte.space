import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowRight, Cards, MagnifyingGlass, SquaresFour, Stack } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import {
  SAMPLE_ARTIFACTS,
  TYPES,
  TYPE_META,
  type Artifact,
  type ArtifactType,
  applyNextVariant,
  distinctTypes,
  filterArtifacts,
  fmtSize,
  selectVariant,
  totalSizeKb,
  totalVariants,
  typeCounts,
} from '../artifacts'

/**
 * Artifacts — the explorable artifact canvas: the OS's generated outputs WITH their candidate variants.
 * "variants, explorable artifact canvas" (Replit) · "selectable/inspectable" (Figma) · "knowledge→many
 * artifacts" (NotebookLM) · the primitive list "Knowledge · Sources · Artifacts". DISTINCT from /outputs
 * (the flat list of produced files) + /releases (versioned deploys): here each artifact carries MULTIPLE
 * variants you step through + choose — the generate-variants-then-select loop. The signature interactions:
 * a type filter + search narrow the artifacts (pure filterArtifacts), and "Next variant" steps the chosen
 * variant (pure applyNextVariant). Cross-links Outputs + Gadgets.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE artifacts; the live binding (real generated artifacts +
 * variants) is a later slice. Derived logic (counts, totals, the variant stepper) is unit-proven.
 */
export const Route = createFileRoute('/artifacts')({
  component: ArtifactsPage,
})

function ArtifactsPage() {
  useDocumentTitle('Artifacts')
  const navigate = useNavigate()
  const [type, setType] = useState<ArtifactType | 'all'>('all')
  const [query, setQuery] = useState('')
  const [artifacts, setArtifacts] = useState<Artifact[]>(SAMPLE_ARTIFACTS)

  const counts = useMemo(() => typeCounts(artifacts), [artifacts])
  const visible = useMemo(() => filterArtifacts(artifacts, type, query), [artifacts, type, query])
  const filtered = type !== 'all' || query.trim() !== ''

  function nextVariant(id: string) {
    setArtifacts((a) => applyNextVariant(a, id))
  }
  function selectV(id: string, index: number) {
    setArtifacts((a) => selectVariant(a, id, index))
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Artifacts', value: String(artifacts.length) },
    { label: 'Variants', value: String(totalVariants(artifacts)) },
    { label: 'Types', value: String(distinctTypes(artifacts)) },
    { label: 'Size', value: fmtSize(totalSizeKb(artifacts)) },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Artifacts"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Artifacts</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Everything your agents generate — each artifact with its candidate variants to step through and choose, inspect and download.
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/outputs' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Stack size={13} weight="bold" className="text-kumo-brand" />
            Outputs
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: '/gadgets' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <SquaresFour size={13} weight="bold" className="text-kumo-brand" />
            Gadgets
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <Cards size={13} weight="bold" className="text-kumo-brand" />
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

      {/* Controls: type filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by type">
          <FilterPill label="All" count={artifacts.length} active={type === 'all'} onClick={() => setType('all')} />
          {TYPES.map((t) => (
            <FilterPill key={t} label={TYPE_META[t].label} count={counts[t]} dot={TYPE_META[t].dot} active={type === t} onClick={() => setType(t)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search artifacts…"
            aria-label="Search artifacts"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      {/* Artifact list */}
      <section aria-label="Artifacts" className="mt-4 flex flex-col gap-3">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-6 py-16 text-center">
            <Cards size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No artifacts match these filters.</p>
            <button type="button" onClick={() => { setType('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          visible.map((a) => <ArtifactCard key={a.id} artifact={a} onNext={nextVariant} onSelect={selectV} />)
        )}
      </section>

      <p className="mt-4 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {artifacts.length} · <button type="button" onClick={() => { setType('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{artifacts.length} artifacts · {totalVariants(artifacts)} variants · {distinctTypes(artifacts)} types · {fmtSize(totalSizeKb(artifacts))}.</>
        )}
      </p>
    </div>
  )
}

function ArtifactCard({ artifact, onNext, onSelect }: { artifact: Artifact; onNext: (id: string) => void; onSelect: (id: string, index: number) => void }) {
  const ty = TYPE_META[artifact.type]
  const multi = artifact.variants > 1
  return (
    <article className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <span className={`h-2 w-2 shrink-0 rounded-full ${ty.dot}`} />
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-kumo-strong">{artifact.name}</span>
        {multi && (
          <button
            type="button"
            onClick={() => onNext(artifact.id)}
            className="press ml-auto inline-flex shrink-0 cursor-pointer items-center rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            Next variant
          </button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className="inline-flex items-center gap-1 rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">
          <span className={`h-1.5 w-1.5 rounded-full ${ty.dot}`} />
          {ty.label}
        </span>
        <span className="tabular-nums text-[12px] font-medium text-kumo-default">Variant {artifact.selected} of {artifact.variants}</span>
        <span className="tabular-nums text-[11px] text-kumo-inactive">· {artifact.producedBy} · {fmtSize(artifact.sizeKb)} · {artifact.createdAgo}</span>
      </div>
      {/* Variant thumbnail strip — the Figma frame-selector: every candidate variant as a selectable tile,
          jump to any directly (pure selectVariant). AA-safe: selection is shown by the brand BORDER + a
          graphical brand dot; the "v{n}" label stays a neutral high-contrast token (kumo-accent-text-not-aa). */}
      {multi && (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={`Variants of ${artifact.name}`}>
          {Array.from({ length: artifact.variants }, (_, i) => {
            const idx = i + 1
            const active = idx === artifact.selected
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSelect(artifact.id, idx)}
                aria-pressed={active}
                aria-label={`Select variant ${idx} of ${artifact.variants}`}
                className={`press relative flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${active ? 'border-kumo-brand bg-kumo-brand/10' : 'border-kumo-line bg-kumo-fill/40 hover:bg-kumo-fill'}`}
              >
                <span className={`text-[12px] font-semibold tabular-nums ${active ? 'text-kumo-strong' : 'text-kumo-subtle'}`}>v{idx}</span>
                {active && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-kumo-brand" aria-hidden />}
              </button>
            )
          })}
        </div>
      )}
    </article>
  )
}
