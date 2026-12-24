import { useEffect, useMemo, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { PlugsConnected, Lightning, ArrowSquareOut, WarningCircle, CheckCircle } from '@phosphor-icons/react'
import {
  type AiChatAuthorInfo,
  type ConnectedAccountSummary,
} from '@gadgets/workshop-shared/api'
import { useAuthenticatedApi } from '../AuthContext'
import { useDocumentTitle } from '../useDocumentTitle'
import DataTable, { type DataTableColumn } from '../components/DataTable'

// WS-M2 Connections — the UNIFIED, read-only inventory of everything this workspace is connected to,
// in one place: gatekeeper integrations (listConnectedAccounts) + AI providers (listModels). It's a
// health-at-a-glance DASHBOARD that COMPLEMENTS (never duplicates) the management pages — every row
// links out to where you actually manage it (/gatekeepers, /providers). Read-only: no mutations here.
// Fails SOFT: an RPC error leaves a calm note, never a crash.

export const Route = createFileRoute('/connections')({ component: ConnectionsPage })

/** One unified row: an integration account OR an AI provider, normalized to a common shape. */
type ConnectionRow = {
  key: string
  kind: 'Integration' | 'AI Provider'
  name: string
  status: 'Connected' | 'Reconnect needed' | 'Available'
  ok: boolean
  manageTo: string
  manageLabel: string
}

function ConnectionsPage() {
  useDocumentTitle('Connections')
  const { authenticatedApi } = useAuthenticatedApi()

  const [accounts, setAccounts] = useState<ConnectedAccountSummary[]>([])
  const [models, setModels] = useState<AiChatAuthorInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError(false)
    ;(async () => {
      try {
        const [accts, mdls] = await Promise.all([
          authenticatedApi.listConnectedAccounts(),
          authenticatedApi.listModels(),
        ])
        if (cancelled) return
        setAccounts(accts)
        setModels(mdls)
      } catch (err) {
        console.error('Failed to load connections:', err)
        if (!cancelled) setLoadError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [authenticatedApi])

  const rows = useMemo<ConnectionRow[]>(() => {
    const integrationRows: ConnectionRow[] = accounts.map((a) => ({
      key: `acct-${a.id}`,
      kind: 'Integration',
      name: a.label,
      status: a.credentialsValid ? 'Connected' : 'Reconnect needed',
      ok: a.credentialsValid,
      manageTo: '/gatekeepers',
      manageLabel: 'Manage in Gatekeepers',
    }))
    const providerRows: ConnectionRow[] = models.map((m) => ({
      key: `model-${m.id}`,
      kind: 'AI Provider',
      name: m.name,
      status: 'Available',
      ok: true,
      manageTo: '/providers',
      manageLabel: 'Manage in Providers',
    }))
    return [...integrationRows, ...providerRows]
  }, [accounts, models])

  const columns = useMemo<DataTableColumn<ConnectionRow>[]>(
    () => [
      {
        key: 'kind',
        header: 'Type',
        cell: (r) => (
          <span className="inline-flex items-center gap-1.5 text-[13px] text-kumo-default">
            {r.kind === 'Integration' ? (
              <PlugsConnected size={15} className="text-kumo-subtle" aria-hidden />
            ) : (
              <Lightning size={15} className="text-kumo-subtle" aria-hidden />
            )}
            {r.kind}
          </span>
        ),
        sort: (a, b) => a.kind.localeCompare(b.kind),
      },
      {
        key: 'name',
        header: 'Name',
        cell: (r) => <span className="font-medium text-kumo-default">{r.name}</span>,
        sort: (a, b) => a.name.localeCompare(b.name),
      },
      {
        key: 'status',
        header: 'Status',
        cell: (r) => (
          <span className="inline-flex items-center gap-1.5 text-[13px] text-kumo-default">
            {r.ok ? (
              <CheckCircle size={14} weight="fill" className="text-kumo-subtle" aria-hidden />
            ) : (
              <WarningCircle size={14} weight="fill" className="text-kumo-subtle" aria-hidden />
            )}
            {r.status}
          </span>
        ),
        sort: (a, b) => a.status.localeCompare(b.status),
      },
      {
        key: 'manage',
        header: 'Manage',
        align: 'right',
        cell: (r) => (
          <Link
            to={r.manageTo}
            aria-label={`${r.manageLabel}: ${r.name}`}
            className="inline-flex items-center gap-1 rounded text-[13px] font-medium text-kumo-default underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand"
          >
            Manage
            <ArrowSquareOut size={13} aria-hidden />
          </Link>
        ),
      },
    ],
    [],
  )

  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col px-6 sm:px-10">
      <header className="px-1 pb-5 pt-10">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-kumo-default">
          <PlugsConnected size={22} weight="regular" className="text-kumo-brand" />
          Connections
        </h1>
        <p className="mt-1 text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
          Everything this workspace is connected to — integrations and AI providers — in one place.
        </p>
      </header>

      <div className="min-h-0 flex-1 pb-10">
        {loading ? (
          <div className="flex flex-col gap-2" aria-busy="true" aria-live="polite">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl border border-kumo-line bg-kumo-elevated" />
            ))}
          </div>
        ) : loadError ? (
          <div className="py-12 text-center text-[13px] text-kumo-subtle">
            Couldn’t load your connections just now — check your connection and refresh.
          </div>
        ) : (
          <DataTable<ConnectionRow>
            columns={columns}
            rows={rows}
            rowKey={(r) => r.key}
            caption="Your connections: type, name, status, and where to manage each"
            initialSort={{ key: 'kind', dir: 'asc' }}
            emptyState="No connections yet — connect an integration in Gatekeepers or add an AI provider."
            searchable
            getSearchText={(r) => `${r.kind} ${r.name} ${r.status}`}
            searchPlaceholder="Search connections…"
            searchLabel="Search connections by name, type, or status"
          />
        )}
      </div>
    </div>
  )
}
