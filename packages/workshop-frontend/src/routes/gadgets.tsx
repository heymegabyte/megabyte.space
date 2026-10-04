import { useCallback, useEffect, useMemo, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { GridFour, Star } from '@phosphor-icons/react'
import type { GadgetMetadataWithTimestamps } from '@gadgets/workshop-shared/api'
import DataTable, { type DataTableColumn } from '../components/DataTable'
import { getGradient } from '../components/BlueprintCard'
import { useAuthenticatedApi } from '../AuthContext'
import { useUiFeatureFlag } from '../FeatureFlagsContext'
import { useDocumentTitle } from '../useDocumentTitle'

// The Gadgets table — a Notion/Airtable-style listing of every workspace the user has built, the
// second projectsites-absorption slice (reuses the generic `DataTable` primitive). FRONTEND-ONLY:
// on mount we fetch the user's gadgets via the existing `authenticatedApi.listGadgets()` RPC; there
// is no new backend. Gated behind the `gadgets-table` UI flag (dev:true → visible locally;
// default:true → a benign read-only view, flag kept as a killswitch). Authed routes render inside
// AppShell automatically; this just supplies the page body.
//
// Interactivity (all client-side, over the already-resolved rows): a search box (by title) + four
// sortable columns (gradient-swatch + title / last active / created / cost). Clicking a row opens
// that workspace (`/workspace/$id`) — the same destination the sidebar's Recent list links to.

export const Route = createFileRoute('/gadgets')({
  component: GadgetsRoute,
})

/** Compact relative time, mirrored from RecentApps.tsx so the two surfaces read identically. */
function formatRelativeTime(date: Date): string {
  const now = Date.now()
  const diff = now - date.getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

/** USD formatter for the per-gadget AI inference cost (4dp — costs are small). */
function formatCost(totalCost: number | undefined): string {
  return totalCost != null ? `$${totalCost.toFixed(4)}` : '—'
}

function GadgetsRoute() {
  useDocumentTitle('Gadgets')
  const { enabled, loading: flagLoading } = useUiFeatureFlag('gadgets-table')
  const { authenticatedApi } = useAuthenticatedApi()
  const navigate = useNavigate()

  // The user's gadgets, fetched once on mount. Fails SOFT: a network/RPC error leaves a clear error
  // state, never a crash. `loading` covers the in-flight fetch; `loadError` the failure.
  const [gadgets, setGadgets] = useState<GadgetMetadataWithTimestamps[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError(false)
    authenticatedApi
      .listGadgets()
      .then((list) => {
        if (cancelled) return
        setGadgets(list)
        setLoading(false)
      })
      .catch((err) => {
        console.error('Failed to load gadgets:', err)
        if (cancelled) return
        setLoadError(true)
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [authenticatedApi])

  // Favorite/unfavorite a gadget: optimistic flip + persist via the gadget stub (promise-pipelined,
  // mirrors GadgetList.handleTogglePin). A pinned gadget appears in the sidebar's FAVORITES list.
  // Reverts the optimistic flip if the RPC fails.
  const handleTogglePin = useCallback(
    async (g: GadgetMetadataWithTimestamps) => {
      const newPinned = !g.pinned
      setGadgets((prev) => prev.map((x) => (x.id === g.id ? { ...x, pinned: newPinned } : x)))
      const stub = authenticatedApi.openGadget(g.id)
      try {
        await stub.setPinned(newPinned)
      } catch (err) {
        console.error('Failed to update favorite:', err)
        setGadgets((prev) => prev.map((x) => (x.id === g.id ? { ...x, pinned: g.pinned } : x)))
      } finally {
        ;(await stub)[Symbol.dispose]()
      }
    },
    [authenticatedApi],
  )

  const columns = useMemo<DataTableColumn<GadgetMetadataWithTimestamps>[]>(
    () => [
      {
        key: 'title',
        header: 'Workspace',
        cell: (g) => (
          <span className="inline-flex items-center gap-2.5">
            {/* Favorite star — toggles pin (→ sidebar FAVORITES). stopPropagation so it doesn't open the row. */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                void handleTogglePin(g)
              }}
              aria-label={
                g.pinned
                  ? `Unfavorite ${g.title || 'workspace'}`
                  : `Favorite ${g.title || 'workspace'}`
              }
              aria-pressed={!!g.pinned}
              className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-kumo-inactive transition-colors hover:bg-kumo-fill hover:text-kumo-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand"
            >
              <Star
                size={15}
                weight={g.pinned ? 'fill' : 'regular'}
                className={g.pinned ? 'text-kumo-brand' : ''}
              />
            </button>
            {/* Deterministic brand-family gradient swatch — identical palette to the cards + sidebar. */}
            <span
              aria-hidden
              className={`h-7 w-7 shrink-0 rounded-md bg-gradient-to-br ${getGradient(g.id)}`}
            />
            <span className="font-medium text-kumo-strong">{g.title || 'Untitled Workspace'}</span>
          </span>
        ),
        sort: (a, b) =>
          (a.title || 'Untitled Workspace').localeCompare(b.title || 'Untitled Workspace'),
      },
      {
        key: 'lastActive',
        header: 'Last active',
        cell: (g) => <span className="text-kumo-default">{formatRelativeTime(g.lastActive)}</span>,
        sort: (a, b) => a.lastActive.getTime() - b.lastActive.getTime(),
        sortLabel: 'Sort by last active time',
      },
      {
        key: 'created',
        header: 'Created',
        cell: (g) => <span className="text-kumo-default">{formatRelativeTime(g.created)}</span>,
        sort: (a, b) => a.created.getTime() - b.created.getTime(),
        sortLabel: 'Sort by creation time',
      },
      {
        key: 'totalCost',
        header: 'Cost',
        align: 'right',
        cell: (g) =>
          g.totalCost != null ? (
            <span className="text-kumo-default">{formatCost(g.totalCost)}</span>
          ) : (
            <span className="text-kumo-inactive">—</span>
          ),
        // Treat an unknown cost as the smallest, so priced gadgets sort to the top descending.
        sort: (a, b) => (a.totalCost ?? -1) - (b.totalCost ?? -1),
        sortLabel: 'Sort by total cost',
      },
    ],
    [handleTogglePin],
  )

  // Flag off (or still resolving) → minimal "not available" state, never the table. Matches
  // models.tsx + the server-guard doctrine: a disabled feature reveals nothing, it isn't a 403.
  if (flagLoading || !enabled) {
    return (
      <div className="mx-auto flex h-full w-full max-w-5xl flex-col px-6 sm:px-10">
        <div className="flex flex-1 items-center justify-center py-24 text-center">
          <p className="text-[13px] text-kumo-subtle">
            {flagLoading ? 'Loading…' : 'This area is not available.'}
          </p>
        </div>
      </div>
    )
  }

  const countLabel = `${gadgets.length} ${gadgets.length === 1 ? 'gadget' : 'gadgets'}`

  return (
    <div className="mx-auto flex h-full w-full max-w-5xl flex-col px-6 sm:px-10">
      <header className="flex items-end justify-between gap-4 px-1 pb-4 pt-10">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-kumo-default">
            <GridFour size={22} weight="regular" className="text-kumo-brand" />
            Gadgets
          </h1>
          <p className="mt-1 text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Everything you&rsquo;ve built. Search by name, or click a column to sort by activity, age,
            or cost.
          </p>
        </div>
        <span className="shrink-0 rounded-md border border-kumo-line px-2 py-1 text-[12px] font-medium tabular-nums text-kumo-subtle">
          {countLabel}
        </span>
      </header>

      <div className="min-h-0 flex-1 pb-10">
        {loading ? (
          // Lightweight skeleton while the gadget list loads — mirrors RecentApps' pulse rows.
          <div className="flex flex-col gap-2" aria-busy="true" aria-live="polite">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[52px] animate-pulse rounded-xl border border-kumo-line bg-kumo-elevated"
              />
            ))}
          </div>
        ) : loadError ? (
          <div className="py-16 text-center text-[13px] text-kumo-danger" role="alert">
            Unable to load your gadgets. Check your connection and try refreshing.
          </div>
        ) : (
          <DataTable<GadgetMetadataWithTimestamps>
            columns={columns}
            rows={gadgets}
            rowKey={(g) => g.id}
            caption="Your gadgets: workspace, last active, created, and cost"
            initialSort={{ key: 'lastActive', dir: 'desc' }}
            emptyState="No gadgets yet — build one from the home composer."
            searchable
            getSearchText={(g) => g.title || 'Untitled Workspace'}
            searchPlaceholder="Search gadgets…"
            searchLabel="Search gadgets by name"
            onRowClick={(g) => navigate({ to: '/workspace/$id', params: { id: g.id }, search: {} })}
            rowActionLabel={(g) => `Open ${g.title || 'Untitled Workspace'}`}
          />
        )}
      </div>
    </div>
  )
}
