import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Cube } from '@phosphor-icons/react'
import { SUGGESTED_MODELS, type AiModelProvider } from '@gadgets/workshop-shared/api'
import DataTable, { type DataTableColumn } from '../components/DataTable'
import { useUiFeatureFlag } from '../FeatureFlagsContext'
import { useDocumentTitle } from '../useDocumentTitle'

// The AI model catalog — the first projectsites-absorption slice. A read-only Notion-style table
// of every model the Workshop offers (`SUGGESTED_MODELS`), gated behind the `model-catalog` UI
// feature flag (dev:true → visible locally; default:false → dark on prod until promoted). Authed
// routes render inside AppShell automatically; this just supplies the page body. Notion/Airtable
// interactivity: a search box (provider + model + id) + provider filter chips, both frontend-only.

export const Route = createFileRoute('/models')({
  component: ModelsRoute,
})

/** One flattened catalog row: provider + model id + its metadata. */
type ModelRow = {
  provider: AiModelProvider
  modelId: string
  name: string
  contextWindow: number
  outputLimit?: number
}

/** Flatten the `Record<provider, Record<modelId, meta>>` catalog into sortable rows. */
function flattenModels(): ModelRow[] {
  const rows: ModelRow[] = []
  for (const provider of Object.keys(SUGGESTED_MODELS) as AiModelProvider[]) {
    const models = SUGGESTED_MODELS[provider]
    for (const modelId of Object.keys(models)) {
      const meta = models[modelId]
      rows.push({
        provider,
        modelId,
        name: meta.name,
        contextWindow: meta.contextWindow,
        outputLimit: meta.outputLimit,
      })
    }
  }
  return rows
}

/** Human-friendly provider label for the empty/ollama case and the Provider column. */
const PROVIDER_LABEL: Record<AiModelProvider, string> = {
  cloudflare: 'Cloudflare',
  anthropic: 'Anthropic',
  openai: 'OpenAI',
  google: 'Google',
  ollama: 'Ollama',
}

/** Compact "262,144" grouping for token counts. */
const NUM = new Intl.NumberFormat('en-US')

/** "all" = no provider filter; otherwise the chosen provider. */
type ProviderFilter = AiModelProvider | 'all'

function ModelsRoute() {
  useDocumentTitle('Models')
  const { enabled, loading } = useUiFeatureFlag('model-catalog')

  const rows = useMemo(() => flattenModels(), [])

  // Provider chips reflect only the providers actually present in the catalog, in catalog order.
  const providersPresent = useMemo(() => {
    const seen: AiModelProvider[] = []
    for (const r of rows) if (!seen.includes(r.provider)) seen.push(r.provider)
    return seen
  }, [rows])

  const [providerFilter, setProviderFilter] = useState<ProviderFilter>('all')

  // The provider chips filter the rows before the DataTable's own search narrows them further.
  const filteredRows = useMemo(
    () => (providerFilter === 'all' ? rows : rows.filter((r) => r.provider === providerFilter)),
    [rows, providerFilter],
  )

  const columns = useMemo<DataTableColumn<ModelRow>[]>(
    () => [
      {
        key: 'provider',
        header: 'Provider',
        cell: (r) => (
          <span className="inline-flex items-center rounded-md bg-kumo-tint px-2 py-0.5 text-[12px] font-medium text-kumo-default">
            {PROVIDER_LABEL[r.provider]}
          </span>
        ),
        sort: (a, b) => PROVIDER_LABEL[a.provider].localeCompare(PROVIDER_LABEL[b.provider]),
      },
      {
        key: 'name',
        header: 'Model',
        cell: (r) => (
          <div className="flex flex-col">
            <span className="font-medium text-kumo-strong">{r.name}</span>
            <span className="font-mono text-[11px] text-kumo-inactive">{r.modelId}</span>
          </div>
        ),
        sort: (a, b) => a.name.localeCompare(b.name),
      },
      {
        key: 'contextWindow',
        header: 'Context window',
        align: 'right',
        cell: (r) => <span className="text-kumo-default">{NUM.format(r.contextWindow)}</span>,
        sort: (a, b) => a.contextWindow - b.contextWindow,
        sortLabel: 'Sort by context window size',
      },
      {
        key: 'outputLimit',
        header: 'Output limit',
        align: 'right',
        cell: (r) =>
          r.outputLimit ? (
            <span className="text-kumo-default">{NUM.format(r.outputLimit)}</span>
          ) : (
            <span className="text-kumo-inactive">—</span>
          ),
        // Treat "no explicit cap" as the largest, so it sorts to the end ascending.
        sort: (a, b) => (a.outputLimit ?? Infinity) - (b.outputLimit ?? Infinity),
        sortLabel: 'Sort by output token limit',
      },
    ],
    [],
  )

  // Flag off (or still resolving) → minimal "not available" state, never the catalog. Matches the
  // server-guard doctrine: a disabled feature reveals nothing, it isn't a 403.
  if (loading || !enabled) {
    return (
      <div className="mx-auto flex h-full w-full max-w-5xl flex-col px-6 sm:px-10">
        <div className="flex flex-1 items-center justify-center py-24 text-center">
          <p className="text-[13px] text-kumo-subtle">
            {loading ? 'Loading…' : 'This area is not available.'}
          </p>
        </div>
      </div>
    )
  }

  const filterChips: ReadonlyArray<{ value: ProviderFilter; label: string }> = [
    { value: 'all', label: 'All' },
    ...providersPresent.map((p) => ({ value: p as ProviderFilter, label: PROVIDER_LABEL[p] })),
  ]

  const countLabel =
    providerFilter === 'all' ? `${rows.length} models` : `${filteredRows.length} of ${rows.length}`

  return (
    <div className="mx-auto flex h-full w-full max-w-5xl flex-col px-6 sm:px-10">
      <header className="flex items-end justify-between gap-4 px-1 pb-4 pt-10">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-kumo-default">
            <Cube size={22} weight="regular" className="text-kumo-brand" />
            Models
          </h1>
          <p className="mt-1 text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Every AI model the Workshop can run, with its token budget. Search, filter by provider, or
            click a column to sort.
          </p>
        </div>
        <span className="shrink-0 rounded-md border border-kumo-line px-2 py-1 text-[12px] font-medium tabular-nums text-kumo-subtle">
          {countLabel}
        </span>
      </header>

      {/* Provider filter chips — real toggle buttons, cyan when active, aria-pressed, keyboard-focusable. */}
      <div className="flex flex-wrap items-center gap-1.5 px-1 pb-3" role="group" aria-label="Filter models by provider">
        {filterChips.map((chip) => {
          const active = providerFilter === chip.value
          return (
            <button
              key={chip.value}
              type="button"
              aria-pressed={active}
              onClick={() => setProviderFilter(chip.value)}
              className={[
                'inline-flex min-h-[28px] cursor-pointer items-center rounded-full border px-3 text-[12px] font-medium tracking-[-0.1px] transition-colors',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand',
                active
                  ? 'border-kumo-brand bg-kumo-brand text-kumo-inverse'
                  : 'border-kumo-line bg-kumo-base text-kumo-subtle hover:bg-kumo-tint hover:text-kumo-default',
              ].join(' ')}
            >
              {chip.label}
            </button>
          )
        })}
      </div>

      <div className="min-h-0 flex-1 pb-10">
        <DataTable<ModelRow>
          columns={columns}
          rows={filteredRows}
          rowKey={(r) => `${r.provider}:${r.modelId}`}
          caption="AI model catalog: provider, model, context window, and output limit"
          initialSort={{ key: 'provider', dir: 'asc' }}
          emptyState={
            providerFilter === 'all'
              ? 'No models are configured.'
              : `No ${PROVIDER_LABEL[providerFilter as AiModelProvider]} models.`
          }
          searchable
          getSearchText={(r) => `${PROVIDER_LABEL[r.provider]} ${r.name} ${r.modelId}`}
          searchPlaceholder="Search models…"
          searchLabel="Search models by provider, name, or ID"
        />
      </div>
    </div>
  )
}
