import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Cube } from '@phosphor-icons/react'
import { Dialog } from '@cloudflare/kumo'
import { SUGGESTED_MODELS, type AiModelProvider } from '@gadgets/workshop-shared/api'
import DataTable, { type DataTableColumn } from '../components/DataTable'
import { useAuthenticatedApi } from '../AuthContext'
import { useUiFeatureFlag } from '../FeatureFlagsContext'
import { useDocumentTitle } from '../useDocumentTitle'
import { summarizeModels } from '../models'

// The AI model catalog — the first projectsites-absorption slice. A read-only Notion-style table
// of every model the Workshop offers (`SUGGESTED_MODELS`), gated behind the `model-catalog` UI
// feature flag (dev:true → visible locally; default:false → dark on prod until promoted). Authed
// routes render inside AppShell automatically; this just supplies the page body. Notion/Airtable
// interactivity: a search box (provider + model + id) + provider filter chips, both frontend-only.
// Clicking a row opens a Kumo Dialog detail (provider, model, full id, token budget + copy-id).
//
// HONEST + ACTIONABLE (frontend-only, existing RPCs): on mount we fetch `listModels()` (the models
// actually available to this user — enabled gateway providers + user models) and
// `getPreferredModel()` (the current default). A catalog row whose id is in that available set gets
// a cyan "Available" badge; the preferred row gets a cyan "Default" badge. The detail Dialog lets
// the user set an available model as their default (`setPreferredModel`) — never a doomed control:
// the current default shows a disabled pill, an unavailable model shows a muted "not enabled" line.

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
  'cloudflare-auto-router': 'Cloudflare Auto Router',
  anthropic: 'Anthropic',
  openai: 'OpenAI',
  google: 'Google',
  ollama: 'Ollama',
}

/** Compact "262,144" grouping for token counts. */
const NUM = new Intl.NumberFormat('en-US')

/** "all" = no provider filter; otherwise the chosen provider. */
type ProviderFilter = AiModelProvider | 'all'

/** A small cyan check glyph, reused by the "Available" / "Default" badges and the set-default button. */
function CheckGlyph({ size = 12 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 16 16" fill="none">
      <path
        d="M13 4.5L6 11.5L3 8.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** On-brand cyan "Available" pill — present ONLY on rows whose model the workspace actually enables. */
function AvailableBadge() {
  // a11y (fire-98): cyan text on the cyan /10 tint is same-hue low-contrast (2.86:1 in light). Keep
  // the cyan TINT (brand signal) but use high-contrast neutral text so the 10px label clears WCAG AA
  // in both themes; the CheckGlyph keeps the brand cyan as a decorative accent.
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-kumo-brand/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.4px] text-kumo-strong">
      <CheckGlyph size={10} />
      Available
    </span>
  )
}

/** On-brand cyan "Default" pill — the one row that is the user's current preferred model. */
function DefaultBadge() {
  return (
    <span className="inline-flex shrink-0 items-center rounded-full bg-kumo-brand px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.4px] text-kumo-inverse">
      Default
    </span>
  )
}

function ModelsRoute() {
  useDocumentTitle('Models')
  const { enabled, loading } = useUiFeatureFlag('model-catalog')
  const { authenticatedApi } = useAuthenticatedApi()

  const rows = useMemo(() => flattenModels(), [])

  // HONEST availability + current default, fetched once on mount. `availableIds` is the set of model
  // ids this workspace can actually run (enabled gateway providers + user models); `preferredModel`
  // is the current default id. Both fail SOFT — a network/RPC error leaves the catalog fully usable
  // (search/filter/sort/copy) with no badges + no set-default action, never a crash.
  const [availableIds, setAvailableIds] = useState<ReadonlySet<string>>(() => new Set())
  const [preferredModel, setPreferredModel] = useState<string | null>(null)
  const [availabilityLoaded, setAvailabilityLoaded] = useState(false)
  // Tracks a FAILED availability fetch (distinct from a genuine empty set) so the live band can honestly
  // say "Access unavailable" instead of a misleading "No models enabled" when the RPC threw.
  const [availabilityErrored, setAvailabilityErrored] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [models, preferred] = await Promise.all([
          authenticatedApi.listModels(),
          authenticatedApi.getPreferredModel(),
        ])
        if (cancelled) return
        setAvailableIds(new Set(models.map((m) => m.id)))
        setPreferredModel(preferred)
      } catch (err) {
        // Fail-soft: the catalog is still fully browsable; we just can't mark availability/default.
        console.error('Failed to load model availability:', err)
        if (!cancelled) setAvailabilityErrored(true)
      } finally {
        if (!cancelled) setAvailabilityLoaded(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [authenticatedApi])

  // Optimistically move the "Default" badge the instant a set-default succeeds (the Dialog calls this).
  const applyPreferred = useCallback((modelId: string) => {
    setPreferredModel(modelId)
  }, [])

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

  // The row the user clicked → opens the detail Dialog. `null` = closed. We remember which DOM row
  // triggered it so focus returns there on close (the Dialog is controlled, no trigger element).
  const [selected, setSelected] = useState<ModelRow | null>(null)
  const lastTriggerRef = useRef<HTMLElement | null>(null)

  const openDetail = useCallback((row: ModelRow) => {
    // `document.activeElement` at click time is the focused row — stash it for focus restore.
    lastTriggerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    setSelected(row)
  }, [])

  const closeDetail = useCallback(() => {
    setSelected(null)
    // Return focus to the row that opened the detail (a11y: focus never falls to <body>).
    lastTriggerRef.current?.focus()
  }, [])

  const columns = useMemo<DataTableColumn<ModelRow>[]>(
    () => [
      {
        key: 'provider',
        header: 'Provider',
        cell: (r) => (
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-md bg-kumo-tint px-2 py-0.5 text-[12px] font-medium text-kumo-default">
              {PROVIDER_LABEL[r.provider]}
            </span>
            {availableIds.has(r.modelId) && <AvailableBadge />}
          </span>
        ),
        sort: (a, b) => PROVIDER_LABEL[a.provider].localeCompare(PROVIDER_LABEL[b.provider]),
      },
      {
        key: 'name',
        header: 'Model',
        cell: (r) => (
          <div className="flex flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-kumo-strong">{r.name}</span>
              {preferredModel === r.modelId && <DefaultBadge />}
            </span>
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
    [availableIds, preferredModel],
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

  // DEPTH: the live "your model access" band summary — the REAL count of models this workspace can run
  // (listModels) + the current default (getPreferredModel), fail-soft. Pure (summarizeModels, unit-proven).
  const access = summarizeModels(availableIds.size, preferredModel, availabilityLoaded, availabilityErrored)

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

      {/* DEPTH: the LIVE "your model access" band — fed by the REAL listModels + getPreferredModel RPCs,
          leading the still-sample SUGGESTED_MODELS catalog below (augment-not-replace). AA-safe: the brand
          dot is graphical; "Live" is a neutral high-contrast token (per the kumo-accent-text-not-aa lesson). */}
      <section aria-label="Live model access" className="mx-1 mb-3 rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" aria-hidden />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· your model access · sample catalog below</span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-[18px] font-semibold leading-none text-kumo-strong">{access.headline}</p>
          <p className="text-[12px] text-kumo-subtle">{access.sub}</p>
        </div>
      </section>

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
          onRowClick={openDetail}
          rowActionLabel={(r) => `View details for ${r.name}`}
        />
      </div>

      <ModelDetailDialog
        model={selected}
        onClose={closeDetail}
        available={selected ? availableIds.has(selected.modelId) : false}
        isDefault={selected ? preferredModel === selected.modelId : false}
        setPreferredModel={(id) => authenticatedApi.setPreferredModel(id)}
        onDefaultApplied={applyPreferred}
      />
    </div>
  )
}

/**
 * The model detail overlay. A Kumo `Dialog` (on-brand, portal-based, focus-trapped, Esc-closable by
 * the primitive) showing the clicked model's provider, name, full id, and token budget, plus a
 * prominent "Copy model ID" button with a transient cyan "Copied!" confirmation. Rendering is driven
 * by `model` — `null` keeps it closed. `onClose` fires on backdrop click / Esc / the Done button and
 * returns focus to the triggering row.
 *
 * Actionable default: when the model is AVAILABLE and not already the default, a prominent cyan
 * "Set as default model" button calls `setPreferredModel(id)`; on success it flips to "✓ Your
 * default" and tells the parent to move the Default badge. The CURRENT default shows a disabled
 * "Current default" pill (never a doomed button). An UNAVAILABLE model shows a muted
 * "Not enabled in this workspace yet" line (no set button — never a doomed control).
 */
function ModelDetailDialog({
  model,
  onClose,
  available,
  isDefault,
  setPreferredModel,
  onDefaultApplied,
}: {
  model: ModelRow | null
  onClose: () => void
  available: boolean
  isDefault: boolean
  setPreferredModel: (id: string) => Promise<void>
  onDefaultApplied: (modelId: string) => void
}) {
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Local set-default state: idle → saving → done, plus a soft inline error on throw. Reset per model.
  const [saving, setSaving] = useState(false)
  const [justSet, setJustSet] = useState(false)
  const [setError, setSetError] = useState(false)

  // Reset the "Copied!" flash + the set-default state whenever a different model opens, and clear any
  // pending copy timer on unmount.
  useEffect(() => {
    setCopied(false)
    setSaving(false)
    setJustSet(false)
    setSetError(false)
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
    }
  }, [model])

  const copyId = useCallback(async () => {
    if (!model) return
    try {
      await navigator.clipboard.writeText(model.modelId)
      setCopied(true)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard can be unavailable (insecure context / denied permission) — fail quietly; the id
      // is always visible + selectable below as the fallback.
    }
  }, [model])

  const handleSetDefault = useCallback(async () => {
    if (!model || saving) return
    setSaving(true)
    setSetError(false)
    try {
      await setPreferredModel(model.modelId)
      setJustSet(true)
      onDefaultApplied(model.modelId) // move the Default badge in the table
    } catch (err) {
      // setPreferredModel throws if the model isn't actually available — surface a small inline error.
      console.error('Failed to set default model:', err)
      setSetError(true)
    } finally {
      setSaving(false)
    }
  }, [model, saving, setPreferredModel, onDefaultApplied])

  // The current default once the Dialog opened, OR a default we just set this session.
  const isCurrentDefault = isDefault || justSet

  return (
    <Dialog.Root
      open={model !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <Dialog className="p-6" size="lg">
        {model ? (
          <div className="flex flex-col gap-4">
            <div>
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center rounded-md bg-kumo-tint px-2 py-0.5 text-[12px] font-medium text-kumo-default">
                  {PROVIDER_LABEL[model.provider]}
                </span>
                {available && <AvailableBadge />}
              </span>
              <Dialog.Title className="mt-2 text-lg font-semibold tracking-tight text-kumo-strong">
                {model.name}
              </Dialog.Title>
              <Dialog.Description className="sr-only">
                Full model identifier, context window, and output limit for {model.name}.
              </Dialog.Description>
            </div>

            <dl className="flex flex-col gap-3">
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-wider text-kumo-subtle">
                  Model ID
                </dt>
                <dd className="mt-1 select-all break-all rounded-lg border border-kumo-line bg-kumo-base px-3 py-2 font-mono text-[13px] text-kumo-default">
                  {model.modelId}
                </dd>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-kumo-subtle">
                    Context window
                  </dt>
                  <dd className="mt-1 text-[14px] tabular-nums text-kumo-default">
                    {NUM.format(model.contextWindow)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-kumo-subtle">
                    Output limit
                  </dt>
                  <dd className="mt-1 text-[14px] tabular-nums text-kumo-default">
                    {model.outputLimit ? NUM.format(model.outputLimit) : '—'}
                  </dd>
                </div>
              </div>
            </dl>

            {/* Default-model affordance — honest + never doomed:
                  • current default        → disabled "Current default" pill
                  • available, not default  → prominent cyan "Set as default model" button
                  • not available           → muted "not enabled" line, no control */}
            <div className="flex min-h-[40px] flex-col gap-1.5">
              {isCurrentDefault ? (
                <span
                  className="inline-flex min-h-[40px] w-fit items-center gap-2 rounded-lg bg-kumo-brand/10 px-4 text-[13px] font-semibold tracking-[-0.1px] text-kumo-brand"
                  aria-live="polite"
                >
                  <CheckGlyph size={15} />
                  {justSet ? 'Your default' : 'Current default'}
                </span>
              ) : available ? (
                <button
                  type="button"
                  onClick={handleSetDefault}
                  disabled={saving}
                  aria-live="polite"
                  className="inline-flex min-h-[40px] w-fit cursor-pointer items-center gap-2 rounded-lg bg-kumo-brand px-4 text-[13px] font-semibold tracking-[-0.1px] text-kumo-inverse transition-colors hover:bg-kumo-brand/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-kumo-elevated focus-visible:ring-kumo-brand disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <span className="min-w-[14ch] text-left">Setting default…</span>
                  ) : (
                    <span className="min-w-[14ch] text-left">Set as default model</span>
                  )}
                </button>
              ) : (
                <p className="text-[12px] leading-[16px] tracking-[-0.1px] text-kumo-subtle">
                  Not enabled in this workspace yet.
                </p>
              )}
              {setError && (
                <p className="text-[12px] leading-[16px] text-kumo-danger" role="alert">
                  Couldn’t set as default. Please try again.
                </p>
              )}
            </div>

            <div className="mt-1 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={copyId}
                aria-live="polite"
                className={[
                  'inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg px-4 text-[13px] font-semibold tracking-[-0.1px] transition-colors',
                  'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-kumo-elevated focus-visible:ring-kumo-brand',
                  copied
                    ? 'bg-kumo-brand/15 text-kumo-brand'
                    : 'bg-kumo-tint text-kumo-default hover:bg-kumo-line',
                ].join(' ')}
              >
                {copied ? (
                  <>
                    <CheckGlyph size={15} />
                    <span className="min-w-[8ch] text-left">Copied!</span>
                  </>
                ) : (
                  <>
                    <svg aria-hidden width="15" height="15" viewBox="0 0 16 16" fill="none">
                      <rect x="5.25" y="5.25" width="7.5" height="7.5" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                      <path
                        d="M3.25 10.75H2.75A1.5 1.5 0 011.25 9.25V2.75A1.5 1.5 0 012.75 1.25H9.25a1.5 1.5 0 011.5 1.5v.5"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="min-w-[8ch] text-left">Copy model ID</span>
                  </>
                )}
              </button>

              <Dialog.Close
                render={(props) => (
                  <button
                    {...props}
                    type="button"
                    className="inline-flex min-h-[40px] cursor-pointer items-center rounded-lg border border-kumo-line bg-kumo-base px-4 text-[13px] font-medium text-kumo-subtle transition-colors hover:bg-kumo-tint hover:text-kumo-default focus:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand"
                  >
                    Done
                  </button>
                )}
              />
            </div>
          </div>
        ) : null}
      </Dialog>
    </Dialog.Root>
  )
}
