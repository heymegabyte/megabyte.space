import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, MagnifyingGlass, PlugsConnected, ShieldCheck, Wrench } from '@phosphor-icons/react'
import { useAuthenticatedApi } from '../AuthContext'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  CATEGORIES,
  CATEGORY_META,
  KIND_LABEL,
  SAMPLE_TOOLS,
  type ToolCategory,
  type ToolItem,
  applyToggles,
  callsTotal,
  categoryCounts,
  enabledCount,
  filterTools,
} from '../tools'

/**
 * Tools — the capability/TOOL registry. In the §30 chain (Connection → Gatekeeper → Capability →
 * Toolkit → Tool/MCP → Agent), this is the Tool/MCP layer: what an agent can actually DO — built-in
 * tools, connection-powered tools (Gmail "send email"), and external MCP-server tools. DISTINCT from
 * /connections (the accounts/providers that power them) + /models (the AI models). The signature
 * interactions: a category filter + search narrow the catalog (pure filterTools) and a per-row
 * Enable/Disable toggle governs which tools agents may call (pure applyToggles).
 *
 * DEPTH-FLAVORED + HONEST: a SAMPLE catalog ("Preview · sample catalog") with ONE LIVE data point — the
 * real connected-account count (listConnectedAccounts), fail-soft. The live registry is a later slice.
 */
export const Route = createFileRoute('/tools')({
  component: ToolsPage,
})

function ToolsPage() {
  useDocumentTitle('Tools')
  const navigate = useNavigate()
  const { authenticatedApi } = useAuthenticatedApi()
  const [category, setCategory] = useState<ToolCategory | 'all'>('all')
  const [query, setQuery] = useState('')
  const [toggles, setToggles] = useState<Record<string, boolean>>({})
  const [connCount, setConnCount] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    // LIVE: the real count of connected accounts powering connection-based tools. Fail-soft — on error
    // the stat shows "—" (never a crash), consistent with the ResourcesPanel + /connections pattern.
    authenticatedApi.listConnectedAccounts().then((a) => { if (!cancelled) setConnCount(a.length) }).catch(() => {})
    return () => { cancelled = true }
  }, [authenticatedApi])

  const items = useMemo(() => applyToggles(SAMPLE_TOOLS, toggles), [toggles])
  const counts = useMemo(() => categoryCounts(items), [items])
  const visible = useMemo(() => filterTools(items, category, query), [items, category, query])
  const filtered = category !== 'all' || query.trim() !== ''
  const enabled = useMemo(() => enabledCount(items), [items])
  const calls = useMemo(() => callsTotal(items), [items])

  function toggle(id: string, next: boolean) {
    setToggles((t) => ({ ...t, [id]: next }))
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Tools', value: String(items.length) },
    { label: 'Enabled', value: String(enabled), dot: enabled > 0 ? 'bg-kumo-success' : undefined },
    { label: 'Categories', value: String(CATEGORIES.length) },
    { label: 'Connections', value: connCount === null ? '—' : String(connCount), dot: connCount !== null ? 'bg-kumo-brand' : undefined },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Tools"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Tools</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            What your agents can actually do — built-in tools, the capabilities your connections expose, and external MCP servers. Toggle which ones agents may call.
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/connections' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <PlugsConnected size={13} weight="bold" className="text-kumo-brand" />
            Connections
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: '/gatekeepers' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <ShieldCheck size={13} weight="bold" className="text-kumo-brand" />
            Gatekeepers
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <Wrench size={13} weight="bold" className="text-kumo-brand" />
            Preview · sample catalog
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

      {/* Controls: category filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by category">
          <FilterPill label="All" count={items.length} active={category === 'all'} onClick={() => setCategory('all')} />
          {CATEGORIES.map((c) => (
            <FilterPill key={c} label={CATEGORY_META[c].label} count={counts[c]} dot={CATEGORY_META[c].dot} active={category === c} onClick={() => setCategory(c)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools…"
            aria-label="Search tools"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      {/* Catalog */}
      <section aria-label="Tool catalog" className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
        {visible.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-6 py-16 text-center">
            <Wrench size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No tools match these filters.</p>
            <button type="button" onClick={() => { setCategory('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          visible.map((t) => <ToolCard key={t.id} tool={t} onToggle={toggle} />)
        )}
      </section>

      <p className="mt-4 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {items.length} · <button type="button" onClick={() => { setCategory('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{items.length} tools · {enabled} enabled · {calls.toLocaleString('en-US')} calls today{connCount !== null ? ` · ${connCount} connection${connCount === 1 ? '' : 's'} live` : ''}.</>
        )}
      </p>
    </div>
  )
}

function ToolCard({ tool, onToggle }: { tool: ToolItem; onToggle: (id: string, next: boolean) => void }) {
  const meta = CATEGORY_META[tool.category]
  return (
    <article className="flex items-start gap-2.5 rounded-2xl border border-kumo-line bg-kumo-base p-3.5">
      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[13px] font-semibold text-kumo-strong">{tool.name}</span>
          <span className="rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">{KIND_LABEL[tool.kind]}</span>
          <span className="text-[11px] text-kumo-subtle">{tool.source}</span>
        </div>
        <p className="mt-1 text-[12px] leading-4 text-kumo-subtle">{tool.description}</p>
        <p className="mt-1 tabular-nums text-[11px] text-kumo-inactive">{meta.label} · {tool.callsToday.toLocaleString('en-US')} calls today</p>
      </div>
      <button
        type="button"
        onClick={() => onToggle(tool.id, !tool.enabled)}
        aria-pressed={tool.enabled}
        className={`press inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${
          tool.enabled ? 'border border-kumo-line text-kumo-default hover:bg-kumo-tint' : 'bg-kumo-brand font-semibold text-kumo-inverse hover:opacity-90'
        }`}
      >
        {tool.enabled ? 'Disable' : 'Enable'}
      </button>
    </article>
  )
}

function FilterPill({ label, count, dot, active, onClick }: { label: string; count: number; dot?: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${
        active ? 'border-kumo-line bg-kumo-fill text-kumo-strong' : 'border-transparent text-kumo-subtle hover:bg-kumo-tint hover:text-kumo-default'
      }`}
    >
      {dot && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />}
      {label}
      <span className="tabular-nums text-kumo-inactive">{count}</span>
    </button>
  )
}
