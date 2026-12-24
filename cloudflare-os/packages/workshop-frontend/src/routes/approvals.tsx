import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, CaretDown, Check, Gavel, Lightning, ListChecks, MagnifyingGlass, X } from '@phosphor-icons/react'
import type { PendingApproval } from '@gadgets/workshop-shared/api'
import { useAuthenticatedApi } from '../AuthContext'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import {
  KINDS,
  KIND_META,
  RISK_LABEL,
  SAMPLE_APPROVALS,
  type ApprovalItem,
  type ApprovalKind,
  type ApprovalRisk,
  type ApprovalStatus,
  applyDecisions,
  autoApprovableIds,
  bulkDecisions,
  filterApprovals,
  highRiskPendingCount,
  kindCounts,
  needsHumanDividerIndex,
  partitionSelection,
  pruneSelection,
  resolvedCount,
  sortApprovalsByUrgency,
  statusCounts,
} from '../approvals'

/** Relative age of a server epoch-ms timestamp, for the live approval rows. */
function relativeTime(ms: number): string {
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000))
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.round(h / 24)}d ago`
}

/** Map a durable PendingApproval → the ApprovalItem shape ApprovalCard renders (always pending + live). */
function toApprovalItem(p: PendingApproval): ApprovalItem {
  return {
    id: p.id,
    title: p.title,
    requestedBy: p.requestedBy,
    kind: p.kind,
    risk: p.risk,
    detail: p.detail,
    amount: p.amount,
    ts: relativeTime(p.createdAt),
    status: 'pending',
  }
}

/**
 * Approvals — the human-in-the-loop (HITL) governance QUEUE. The Autonomous Business OS acts on its own,
 * but documented policy (ULTIMATE-REQUIREMENTS §34/§36/§41) requires sign-off on destructive / financial
 * / public-comms / mass actions. This is that queue — DISTINCT from /activity (the log of what happened),
 * /pulse (opportunities) and /notifications (FYI alerts). The signature interactions: a kind filter +
 * search narrow the queue (pure filterApprovals); Approve / Reject resolve one request and "Auto-approve
 * low-risk" applies the policy in bulk (pure applyDecisions).
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE requests; the live bridge (a durable approval bus agents
 * block on) is a later slice. Derived logic (counts, filtering, the policy) is unit-proven.
 */
export const Route = createFileRoute('/approvals')({
  component: ApprovalsPage,
})

// Risk chip: the WORD ("High risk") is the signal (AA both themes); the tint only reinforces it.
const RISK_CHIP: Record<ApprovalRisk, string> = {
  low: 'bg-kumo-tint text-kumo-subtle',
  medium: 'bg-kumo-warning/15 text-kumo-default',
  high: 'bg-kumo-danger/15 text-kumo-default',
}
const STATUS_CHIP: Record<Exclude<ApprovalStatus, 'pending'>, string> = {
  approved: 'bg-kumo-success/15 text-kumo-default',
  rejected: 'bg-kumo-danger/15 text-kumo-default',
}

function ApprovalsPage() {
  useDocumentTitle('Approvals')
  const navigate = useNavigate()
  const { authenticatedApi } = useAuthenticatedApi()
  const [kind, setKind] = useState<ApprovalKind | 'all'>('all')
  const [query, setQuery] = useState('')
  const [decisions, setDecisions] = useState<Record<string, ApprovalStatus>>({})

  // DEPTH: the LIVE durable approval bus — real pending decisions the user's agents are blocked on
  // (raised from Pulse via "Require approval"), augmenting the sample queue below. Fail-soft: if the RPC
  // fails the band reads "unavailable" and the sample surface stays fully usable. null = not-yet-loaded.
  const [liveApprovals, setLiveApprovals] = useState<PendingApproval[] | null>(null)
  const [liveLoaded, setLiveLoaded] = useState(false)
  useEffect(() => {
    let cancelled = false
    authenticatedApi
      .listApprovals()
      .then((list) => {
        if (!cancelled) {
          setLiveApprovals(list)
          setLiveLoaded(true)
        }
      })
      .catch(() => {
        if (!cancelled) setLiveLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [authenticatedApi])

  // Resolve a LIVE approval: optimistically drop it, persist via decideApproval (the decision is terminal
  // → it leaves the pending queue). On failure, re-fetch the authoritative list rather than guess.
  const decideLive = useCallback(
    (id: string, _decision: Exclude<ApprovalStatus, 'pending'>) => {
      setLiveApprovals((prev) => (prev ? prev.filter((a) => a.id !== id) : prev))
      authenticatedApi.decideApproval(id, _decision).catch((err) => {
        console.error('Failed to decide approval:', err)
        authenticatedApi
          .listApprovals()
          .then((list) => setLiveApprovals(list))
          .catch(() => {})
      })
    },
    [authenticatedApi],
  )

  const items = useMemo(() => applyDecisions(SAMPLE_APPROVALS, decisions), [decisions])
  const counts = useMemo(() => kindCounts(items), [items])
  const status = useMemo(() => statusCounts(items), [items])
  // Urgency-ordered: agent-blocking high-risk pending decisions first, resolved last (pure, stable).
  const visible = useMemo(() => sortApprovalsByUrgency(filterApprovals(items, kind, query)), [items, kind, query])
  // The "needs a human" cluster (leading pending high-risk) ends here → a labeled divider marks the
  // boundary before the lower-risk & resolved rest. -1 = no divider (no cluster, or nothing below it).
  const dividerAt = useMemo(() => needsHumanDividerIndex(visible), [visible])
  const filtered = kind !== 'all' || query.trim() !== ''
  const autoIds = useMemo(() => autoApprovableIds(items), [items])
  const highRisk = useMemo(() => highRiskPendingCount(items), [items])
  const resolved = useMemo(() => resolvedCount(items), [items])

  function decide(id: string, decision: Exclude<ApprovalStatus, 'pending'>) {
    setDecisions((d) => ({ ...d, [id]: decision }))
  }
  function autoApprove() {
    if (autoIds.length === 0) return
    setDecisions((d) => ({ ...d, ...Object.fromEntries(autoIds.map((id) => [id, 'approved' as const])) }))
    setKind('all'); setQuery('')
  }

  // --- Bulk multi-select: per-card checkboxes + a sticky action bar resolve MANY at once ---
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const livePendingIds = useMemo(() => (liveApprovals ?? []).map((a) => a.id), [liveApprovals])
  // Selectable = every pending card currently rendered: the live band + the visible sample queue.
  const selectableIds = useMemo(
    () => [...livePendingIds, ...visible.filter((v) => v.status === 'pending').map((v) => v.id)],
    [livePendingIds, visible],
  )
  // Prune to still-selectable ids so the action-bar count never lies after resolves/filters.
  const selectedList = useMemo(() => pruneSelection(selected, selectableIds), [selected, selectableIds])
  const allSelected = selectableIds.length > 0 && selectedList.length === selectableIds.length
  const selectAllRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = selectedList.length > 0 && !allSelected
  }, [selectedList.length, allSelected])
  const toggleSelect = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])
  const clearSelection = useCallback(() => setSelected(new Set()), [])
  // Resolve the selected set through the EXISTING paths — live ids via the decideLive RPC, sample ids via
  // applyDecisions (bulkDecisions map) — partitioned by live membership. No new decision mechanism.
  function resolveSelected(decision: Exclude<ApprovalStatus, 'pending'>) {
    const ids = pruneSelection(selected, selectableIds)
    if (ids.length === 0) return
    const { live, sample } = partitionSelection(ids, livePendingIds)
    live.forEach((id) => decideLive(id, decision))
    if (sample.length > 0) setDecisions((d) => ({ ...d, ...bulkDecisions(sample, decision) }))
    setSelected(new Set())
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Pending', value: String(status.pending) },
    { label: 'Needs a human', value: String(highRisk), dot: highRisk > 0 ? 'bg-kumo-danger' : undefined },
    { label: 'Auto-approvable', value: String(autoIds.length), dot: autoIds.length > 0 ? 'bg-kumo-success' : undefined },
    { label: 'Resolved', value: String(resolved) },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Approvals"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Approvals</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Decisions your agents are waiting on. Policy requires human sign-off before anything destructive, financial, or sent to the public — approve, reject, or let low-risk requests auto-clear.
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/activity' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <ListChecks size={13} weight="bold" className="text-kumo-brand" />
            Activity
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <Gavel size={13} weight="bold" className="text-kumo-brand" />
            Preview · sample data
          </span>
        </div>
      </header>

      {/* LIVE durable approval bus — the real pending decisions the user's agents are blocked on (raised
          from Pulse via "Require approval"). Augment-not-replace: the sample queue below stays as examples. */}
      <section
        aria-label="Live approval queue"
        className="mb-4 rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4"
      >
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" aria-hidden />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· pending decisions from your agents · durable, per-account · sample queue below</span>
        </div>
        {!liveLoaded && liveApprovals === null ? (
          <p className="mt-2.5 text-[13px] text-kumo-subtle">Checking your approval queue…</p>
        ) : liveApprovals === null ? (
          <p className="mt-2.5 text-[13px] text-kumo-subtle">Live approval queue is unavailable right now — the sample queue below still works.</p>
        ) : liveApprovals.length === 0 ? (
          <p className="mt-2.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-kumo-subtle">
            No approvals awaiting your decision. Agents route destructive, financial, or public actions here for sign-off —
            <button
              type="button"
              onClick={() => navigate({ to: '/pulse' })}
              className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline"
            >
              raise one from Pulse →
            </button>
          </p>
        ) : (
          <div className="mt-3 flex flex-col gap-2.5">
            <p className="text-[12px] font-medium text-kumo-default">
              {liveApprovals.length} {liveApprovals.length === 1 ? 'request is' : 'requests are'} waiting on you
            </p>
            {sortApprovalsByUrgency(liveApprovals.map(toApprovalItem)).map((it) => (
              <ApprovalCard
                key={it.id}
                item={it}
                onDecide={decideLive}
                selectable
                selected={selected.has(it.id)}
                onToggleSelect={toggleSelect}
              />
            ))}
          </div>
        )}
      </section>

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

      {/* Controls: kind filter + search + bulk auto-approve */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by kind">
          <FilterPill label="All" count={items.length} active={kind === 'all'} onClick={() => setKind('all')} />
          {KINDS.map((k) => (
            <FilterPill key={k} label={KIND_META[k].label} count={counts[k]} dot={KIND_META[k].dot} active={kind === k} onClick={() => setKind(k)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search requests…"
            aria-label="Search approvals"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
        <button
          type="button"
          onClick={autoApprove}
          disabled={autoIds.length === 0}
          className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-kumo-brand px-3 py-1.5 text-[12px] font-semibold text-kumo-inverse outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:cursor-not-allowed disabled:opacity-40"
          title={autoIds.length === 0 ? 'No low-risk requests to auto-approve' : `Auto-approve ${autoIds.length} low-risk request${autoIds.length === 1 ? '' : 's'} per policy`}
        >
          <Lightning size={13} weight="bold" />
          Auto-approve low-risk{autoIds.length > 0 ? ` (${autoIds.length})` : ''}
        </button>
      </div>

      {/* Bulk select-all — both the live band + the visible sample pending participate. A real checkbox
          (keyboard-operable, indeterminate when partial); the count reads as TEXT (AA, not color-only). */}
      {selectableIds.length > 0 && (
        <div className="mt-4 flex items-center gap-2 px-1">
          <input
            ref={selectAllRef}
            type="checkbox"
            checked={allSelected}
            onChange={() => setSelected(allSelected ? new Set() : new Set(selectableIds))}
            aria-label="Select all pending requests"
            className="h-4 w-4 cursor-pointer rounded-[4px] outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring"
            style={{ accentColor: 'var(--color-kumo-brand)' }}
          />
          <span className="text-[11px] text-kumo-inactive">
            {selectedList.length > 0 ? `${selectedList.length} of ${selectableIds.length} selected` : `Select all ${selectableIds.length} pending`}
          </span>
        </div>
      )}

      {/* Queue */}
      <section aria-label="Approval queue" className="mt-3 flex flex-col gap-3">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-6 py-16 text-center">
            <Gavel size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No requests match these filters.</p>
            <button type="button" onClick={() => { setKind('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          visible.map((a, i) => (
            <Fragment key={a.id}>
              {i === dividerAt && <NeedsHumanDivider />}
              <ApprovalCard
                item={a}
                onDecide={decide}
                selectable
                selected={selected.has(a.id)}
                onToggleSelect={toggleSelect}
              />
            </Fragment>
          ))
        )}
      </section>

      <p className="mt-4 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {items.length} · <button type="button" onClick={() => { setKind('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{status.pending} pending · {highRisk} need a human · {autoIds.length} auto-approvable · sign-off required on deploy, spend, delete + public sends.</>
        )}
      </p>

      {/* Sticky bulk action bar — acts on the whole selected set at once (the queue-ergonomics →10 lever).
          Appears only with a selection; "N selected" + the counts are TEXT (AA, not color-only). */}
      {selectedList.length > 0 && (
        <div
          role="region"
          aria-label="Bulk approval actions"
          className="sticky bottom-0 z-10 -mx-6 mt-4 flex flex-wrap items-center gap-2 border-t border-kumo-brand/30 bg-kumo-base/85 px-6 py-3 backdrop-blur-md sm:-mx-10 sm:px-10"
        >
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-kumo-strong">
            <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" aria-hidden />
            {selectedList.length} selected
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => resolveSelected('approved')}
              className="press inline-flex cursor-pointer items-center gap-1 rounded-lg bg-kumo-brand px-3 py-1.5 text-[12px] font-semibold text-kumo-inverse outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-kumo-ring"
            >
              <Check size={12} weight="bold" />
              Approve {selectedList.length}
            </button>
            <button
              type="button"
              onClick={() => resolveSelected('rejected')}
              className="press inline-flex cursor-pointer items-center gap-1 rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
            >
              <X size={12} weight="bold" />
              Reject {selectedList.length}
            </button>
            <button
              type="button"
              onClick={clearSelection}
              className="press inline-flex cursor-pointer items-center rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-kumo-subtle outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Separator between the leading "needs a human" cluster (pending high-risk — the decisions an agent is
 * blocked on) and the lower-risk & resolved rest of the queue. The boundary is marked by a TEXT label +
 * an icon + flanking hairlines, so it is perceivable without relying on color (WCAG AA, not color-only).
 * Non-interactive (role="separator"); the decorative rules + icon are aria-hidden.
 */
function NeedsHumanDivider() {
  return (
    <div
      role="separator"
      aria-label="Lower-risk and resolved requests below"
      className="flex items-center gap-3 px-1 py-0.5"
    >
      <span className="h-px flex-1 bg-gradient-to-r from-kumo-line to-transparent" aria-hidden />
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider text-kumo-inactive">
        <CaretDown size={10} weight="bold" aria-hidden />
        Lower-risk &amp; resolved
      </span>
      <span className="h-px flex-1 bg-gradient-to-l from-kumo-line to-transparent" aria-hidden />
    </div>
  )
}

function ApprovalCard({
  item,
  onDecide,
  selectable,
  selected,
  onToggleSelect,
}: {
  item: ApprovalItem
  onDecide: (id: string, d: Exclude<ApprovalStatus, 'pending'>) => void
  selectable?: boolean
  selected?: boolean
  onToggleSelect?: (id: string) => void
}) {
  const meta = KIND_META[item.kind]
  const pending = item.status === 'pending'
  const showCheckbox = Boolean(selectable && pending && onToggleSelect)

  return (
    <article
      className={`rounded-2xl border bg-kumo-base p-4 transition-colors ${
        selected ? 'border-kumo-brand/60 bg-kumo-brand/5' : 'border-kumo-line'
      }`}
    >
      <div className="flex flex-wrap items-start gap-x-2.5 gap-y-1.5">
        {showCheckbox && (
          <input
            type="checkbox"
            checked={Boolean(selected)}
            onChange={() => onToggleSelect!(item.id)}
            aria-label={`Select "${item.title}"`}
            className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded-[4px] outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring"
            style={{ accentColor: 'var(--color-kumo-brand)' }}
          />
        )}
        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[14px] font-semibold text-kumo-strong">{item.title}</span>
            <span className="rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">{meta.label}</span>
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${RISK_CHIP[item.risk]}`}>{RISK_LABEL[item.risk]}</span>
            {item.amount !== undefined && (
              <span className="tabular-nums text-[11px] font-medium text-kumo-default">${item.amount.toLocaleString('en-US')}</span>
            )}
          </div>
          <p className="mt-1 text-[12px] leading-4 text-kumo-subtle">{item.detail}</p>
          <p className="mt-1 text-[11px] text-kumo-inactive">Requested by {item.requestedBy} · {item.ts}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {pending ? (
            <>
              <button
                type="button"
                onClick={() => onDecide(item.id, 'approved')}
                className="press inline-flex cursor-pointer items-center gap-1 rounded-lg bg-kumo-brand px-2.5 py-1.5 text-[12px] font-semibold text-kumo-inverse outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-kumo-ring"
              >
                <Check size={12} weight="bold" />
                Approve
              </button>
              <button
                type="button"
                onClick={() => onDecide(item.id, 'rejected')}
                className="press inline-flex cursor-pointer items-center gap-1 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
              >
                <X size={12} weight="bold" />
                Reject
              </button>
            </>
          ) : (
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium ${STATUS_CHIP[item.status as Exclude<ApprovalStatus, 'pending'>]}`}>
              {item.status === 'approved' ? <Check size={11} weight="bold" /> : <X size={11} weight="bold" />}
              {item.status === 'approved' ? 'Approved' : 'Rejected'}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
