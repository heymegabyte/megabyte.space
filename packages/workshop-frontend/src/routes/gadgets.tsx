import { useCallback, useEffect, useMemo, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Clock, CurrencyDollar, GridFour, PencilSimple, Star, Trash } from '@phosphor-icons/react'
import { useKumoToastManager } from '@cloudflare/kumo'
import type { GadgetMetadataWithTimestamps } from '@gadgets/workshop-shared/api'
import DataTable, { type DataTableColumn } from '../components/DataTable'
import DeleteConfirmationDialog from '../components/DeleteConfirmationDialog'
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

/** Format a USD total: 2dp at/above a dollar, 4dp for the sub-cent AI-inference costs below it. */
function formatUsd(amount: number): string {
  return amount >= 1 ? `$${amount.toFixed(2)}` : `$${amount.toFixed(4)}`
}

/**
 * Cost/activity summary — the Governance/Metrics primitive (North Star WS-N4) computed over the
 * already-resolved gadget rows (NO new RPC). A calm, Coinbase-Pro-dense strip: total AI spend (with
 * per-gadget average), gadget count, favorites, and most-recent activity. Rendered only when there's
 * ≥1 gadget so it never shows an all-zero "lying-empty" band. Total-spend card carries the cyan brand
 * accent as the primary metric.
 */
function CostSummaryStrip({
  totalCost,
  avgCost,
  count,
  favorites,
  lastActiveMs,
}: {
  totalCost: number
  avgCost: number
  count: number
  favorites: number
  lastActiveMs: number
}) {
  const stats = [
    {
      key: 'spend',
      label: 'Total spend',
      icon: <CurrencyDollar size={13} weight="bold" />,
      value: formatUsd(totalCost),
      sub: `avg ${formatUsd(avgCost)} / gadget`,
      accent: true,
    },
    {
      key: 'count',
      label: 'Gadgets',
      icon: <GridFour size={13} />,
      value: String(count),
      sub: 'workspaces built',
      accent: false,
    },
    {
      key: 'favorites',
      label: 'Favorites',
      icon: <Star size={13} weight={favorites > 0 ? 'fill' : 'regular'} />,
      value: String(favorites),
      sub: 'pinned to sidebar',
      accent: false,
    },
    {
      key: 'active',
      label: 'Last active',
      icon: <Clock size={13} />,
      value: lastActiveMs > 0 ? formatRelativeTime(new Date(lastActiveMs)) : '—',
      sub: 'most recent',
      accent: false,
    },
  ]
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {stats.map((s) => (
        <div
          key={s.key}
          className={[
            'rounded-xl border p-3',
            s.accent
              ? 'border-kumo-brand/30 bg-gradient-to-br from-kumo-brand/10 to-transparent'
              : 'border-kumo-line bg-kumo-elevated',
          ].join(' ')}
        >
          <dt
            className={[
              'flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider',
              s.accent ? 'text-kumo-brand' : 'text-kumo-inactive',
            ].join(' ')}
          >
            {s.icon}
            {s.label}
          </dt>
          <dd
            className={[
              'mt-1.5 text-xl font-semibold tabular-nums',
              s.accent ? 'text-kumo-brand' : 'text-kumo-strong',
            ].join(' ')}
          >
            {s.value}
            {/* Sublabel lives INSIDE the <dd> (not a sibling <p>): a <dl>'s div group may only
                contain <dt>/<dd>, so a sibling <p> is an a11y (definition-list) violation. (fire-93) */}
            <span className="mt-0.5 block text-[11px] font-normal text-kumo-subtle">{s.sub}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * The Workspace cell: a favorite star + the title (a <Link> that opens the workspace) + a pencil
 * that flips the title into an inline rename input (Enter saves, Escape cancels, blur saves). Holds
 * its OWN editing/draft state so keystrokes don't rebuild the parent's column defs (keeping input
 * focus). The actual persist + optimistic-with-revert lives in the parent `onRename`. (fire-96)
 */
function EditableGadgetTitle({
  gadget: g,
  onRename,
  onTogglePin,
  onDelete,
}: {
  gadget: GadgetMetadataWithTimestamps
  onRename: (g: GadgetMetadataWithTimestamps, nextTitle: string) => void
  onTogglePin: (g: GadgetMetadataWithTimestamps) => void
  onDelete: (g: GadgetMetadataWithTimestamps) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(g.title || '')

  const commit = () => {
    setEditing(false)
    const next = draft.trim()
    if (next && next !== (g.title || '')) onRename(g, next)
  }

  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      {/* Favorite star — toggles pin (→ sidebar FAVORITES). */}
      <button
        type="button"
        onClick={() => onTogglePin(g)}
        aria-label={g.pinned ? `Unfavorite ${g.title || 'workspace'}` : `Favorite ${g.title || 'workspace'}`}
        aria-pressed={!!g.pinned}
        className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-kumo-inactive transition-colors hover:bg-kumo-fill hover:text-kumo-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand"
      >
        <Star size={15} weight={g.pinned ? 'fill' : 'regular'} className={g.pinned ? 'text-kumo-brand' : ''} />
      </button>

      {editing ? (
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); commit() }
            else if (e.key === 'Escape') { e.preventDefault(); setEditing(false); setDraft(g.title || '') }
          }}
          onBlur={commit}
          aria-label={`Rename ${g.title || 'workspace'}`}
          className="min-w-0 flex-1 rounded-md border border-kumo-brand bg-kumo-control px-1.5 py-0.5 text-[13px] font-medium text-kumo-strong focus:outline-none focus:ring-2 focus:ring-kumo-brand"
        />
      ) : (
        <>
          {/* Title = the row's primary action (a real <Link>, not a role=button row wrapper — a11y). */}
          <Link
            to="/workspace/$id"
            params={{ id: g.id }}
            search={{}}
            aria-label={`Open ${g.title || 'Untitled Workspace'}`}
            className="inline-flex min-w-0 items-center gap-2.5 rounded hover:text-kumo-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand"
          >
            <span aria-hidden className={`h-7 w-7 shrink-0 rounded-md bg-gradient-to-br ${getGradient(g.id)}`} />
            <span className="truncate font-medium text-kumo-strong">{g.title || 'Untitled Workspace'}</span>
          </Link>
          <button
            type="button"
            onClick={() => { setDraft(g.title || ''); setEditing(true) }}
            aria-label={`Rename ${g.title || 'workspace'}`}
            className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-kumo-inactive transition-colors hover:bg-kumo-fill hover:text-kumo-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand"
          >
            <PencilSimple size={13} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(g)}
            aria-label={`Delete ${g.title || 'workspace'}`}
            className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-kumo-inactive transition-colors hover:bg-kumo-fill hover:text-kumo-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kumo-danger"
          >
            <Trash size={13} />
          </button>
        </>
      )}
    </span>
  )
}

function GadgetsRoute() {
  useDocumentTitle('Gadgets')
  const { enabled, loading: flagLoading } = useUiFeatureFlag('gadgets-table')
  const { authenticatedApi } = useAuthenticatedApi()
  const toasts = useKumoToastManager()

  // The user's gadgets, fetched once on mount. Fails SOFT: a network/RPC error leaves a clear error
  // state, never a crash. `loading` covers the in-flight fetch; `loadError` the failure.
  const [gadgets, setGadgets] = useState<GadgetMetadataWithTimestamps[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  // Delete-confirm state — mirrors GadgetList: a trash click sets the target (opens the dialog);
  // confirm runs the same owner→dismissShared / else openGadget().deleteSelf() flow.
  const [deleteTarget, setDeleteTarget] = useState<GadgetMetadataWithTimestamps | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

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

  // Rename a gadget: optimistic title swap + persist via the gadget stub's setTitle (mirrors
  // handleTogglePin), reverting the optimistic title if the RPC fails.
  const handleRename = useCallback(
    async (g: GadgetMetadataWithTimestamps, nextTitle: string) => {
      const prevTitle = g.title
      setGadgets((prev) => prev.map((x) => (x.id === g.id ? { ...x, title: nextTitle } : x)))
      const stub = authenticatedApi.openGadget(g.id)
      try {
        await stub.setTitle(nextTitle)
      } catch (err) {
        console.error('Failed to rename gadget:', err)
        setGadgets((prev) => prev.map((x) => (x.id === g.id ? { ...x, title: prevTitle } : x)))
      } finally {
        ;(await stub)[Symbol.dispose]()
      }
    },
    [authenticatedApi],
  )

  // Delete: a trash click opens the confirm dialog; confirm runs the SAME flow as GadgetList
  // (owner/shared → dismiss; otherwise openGadget().deleteSelf()), then drops the row + toasts.
  const handleDelete = useCallback((g: GadgetMetadataWithTimestamps) => setDeleteTarget(g), [])

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      if (deleteTarget.owner) {
        await authenticatedApi.dismissSharedGadget(deleteTarget.id)
        toasts.add({ title: 'Workspace removed from list', variant: 'success' })
      } else {
        const stub = authenticatedApi.openGadget(deleteTarget.id)
        try {
          await stub.deleteSelf()
        } finally {
          ;(await stub)[Symbol.dispose]()
        }
        toasts.add({ title: 'Workspace deleted', variant: 'success' })
      }
      setGadgets((prev) => prev.filter((x) => x.id !== deleteTarget.id))
    } catch (err) {
      console.error('Failed to delete workspace:', err)
      toasts.add({ title: 'Failed to delete workspace', variant: 'error' })
    } finally {
      setIsDeleting(false)
      setDeleteTarget(null)
    }
  }, [authenticatedApi, deleteTarget, toasts])

  const columns = useMemo<DataTableColumn<GadgetMetadataWithTimestamps>[]>(
    () => [
      {
        key: 'title',
        header: 'Workspace',
        cell: (g) => (
          <EditableGadgetTitle gadget={g} onRename={handleRename} onTogglePin={handleTogglePin} onDelete={handleDelete} />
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
    [handleTogglePin, handleRename, handleDelete],
  )

  // Aggregates for the cost/activity strip — computed over the already-resolved rows (no new RPC).
  const summary = useMemo(() => {
    const totalCost = gadgets.reduce((sum, g) => sum + (g.totalCost ?? 0), 0)
    const favorites = gadgets.filter((g) => g.pinned).length
    const lastActiveMs = gadgets.reduce((max, g) => Math.max(max, g.lastActive.getTime()), 0)
    return {
      totalCost,
      favorites,
      lastActiveMs,
      avgCost: gadgets.length ? totalCost / gadgets.length : 0,
    }
  }, [gadgets])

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
          <div className="flex flex-col gap-4">
            {gadgets.length > 0 && (
              <CostSummaryStrip
                totalCost={summary.totalCost}
                avgCost={summary.avgCost}
                count={gadgets.length}
                favorites={summary.favorites}
                lastActiveMs={summary.lastActiveMs}
              />
            )}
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
            />
          </div>
        )}
      </div>

      <DeleteConfirmationDialog
        open={deleteTarget !== null}
        title="Delete workspace?"
        description={
          deleteTarget?.owner
            ? 'This removes the shared workspace from your list.'
            : `“${deleteTarget?.title || 'Untitled Workspace'}” and its contents will be permanently deleted. This can’t be undone.`
        }
        isDeleting={isDeleting}
        confirmLabel="Delete workspace"
        onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  )
}
