import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowRight, CaretDown, MagnifyingGlass, Plug, Plugs, Wrench } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import {
  LATENCY_META,
  SAMPLE_SERVERS,
  STATUS_META,
  TRANSPORTS,
  TRANSPORT_META,
  type McpServer,
  type McpTransport,
  applyToggle,
  connectedCount,
  filterServers,
  fmtCount,
  fmtLatency,
  latencyHealth,
  totalCalls24h,
  totalTools,
  transportCounts,
} from '../mcp'

/**
 * MCP Servers — the OS's capability PORTABILITY layer: Model Context Protocol servers that each EXPOSE a
 * bundle of tools + resources + prompts over a transport (stdio/SSE/HTTP), sitting on the tool-preference
 * ladder (#67 "ProjectSites MCP → specialized MCP → CF API/MCP → GitHub API → …"; #30 capability chain
 * "…Tool/MCP → Agent"). DISTINCT from /connections (raw OAuth accounts) and /tools (the flat registry of
 * individual tools) — this is the protocol-SERVER view. The signature interactions: a transport filter +
 * search narrow the servers (pure filterServers), and Enable/Disable toggles a server (pure applyToggle).
 * Cross-links Tools + Connections.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE servers; the live binding (real wired MCP servers + metrics)
 * is a later slice. Derived logic (counts, filtering, sums, toggle) is unit-proven in mcp.test.ts.
 */
export const Route = createFileRoute('/mcp')({
  component: McpPage,
})

function McpPage() {
  useDocumentTitle('MCP Servers')
  const navigate = useNavigate()
  const [transport, setTransport] = useState<McpTransport | 'all'>('all')
  const [query, setQuery] = useState('')
  const [toggledIds, setToggledIds] = useState<string[]>([])

  const base = useMemo(() => applyToggle(SAMPLE_SERVERS, toggledIds), [toggledIds])
  const counts = useMemo(() => transportCounts(base), [base])
  const visible = useMemo(() => filterServers(base, transport, query), [base, transport, query])
  const filtered = transport !== 'all' || query.trim() !== ''

  function toggle(id: string) {
    setToggledIds((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]))
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Servers', value: String(base.length) },
    { label: 'Connected', value: String(connectedCount(base)), dot: connectedCount(base) > 0 ? 'bg-kumo-success' : undefined },
    { label: 'Tools exposed', value: String(totalTools(base)) },
    { label: 'Calls · 24h', value: fmtCount(totalCalls24h(base)) },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="MCP Servers"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">MCP Servers</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Model Context Protocol servers your agents call — each exposes a bundle of tools, resources and prompts over a transport, ranked on the tool-preference ladder.
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/tools' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Wrench size={13} weight="bold" className="text-kumo-brand" />
            Tools
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: '/connections' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Plug size={13} weight="bold" className="text-kumo-brand" />
            Connections
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <Plugs size={13} weight="bold" className="text-kumo-brand" />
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

      {/* Controls: transport filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by transport">
          <FilterPill label="All" count={base.length} active={transport === 'all'} onClick={() => setTransport('all')} />
          {TRANSPORTS.map((t) => (
            <FilterPill key={t} label={TRANSPORT_META[t].label} count={counts[t]} dot={TRANSPORT_META[t].dot} active={transport === t} onClick={() => setTransport(t)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search servers…"
            aria-label="Search servers"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      {/* Server list */}
      <section aria-label="MCP servers" className="mt-4 flex flex-col gap-3">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-6 py-16 text-center">
            <Plugs size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No servers match these filters.</p>
            <button type="button" onClick={() => { setTransport('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          visible.map((s) => <ServerCard key={s.id} server={s} onToggle={toggle} />)
        )}
      </section>

      <p className="mt-4 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {base.length} · <button type="button" onClick={() => { setTransport('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{base.length} servers · {connectedCount(base)} connected · {totalTools(base)} tools · {fmtCount(totalCalls24h(base))} calls / 24h.</>
        )}
      </p>
    </div>
  )
}

function ServerCard({ server, onToggle }: { server: McpServer; onToggle: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const tp = TRANSPORT_META[server.transport]
  const st = STATUS_META[server.status]
  const health = latencyHealth(server.latencyP95)
  const lat = LATENCY_META[health]
  const panelId = `mcp-tools-${server.id}`
  return (
    <article className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
      <div className="flex items-start gap-2">
        {/* Expand trigger — accessible name = the server name + meta (no aria-label masking) */}
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          aria-controls={panelId}
          className="press -m-1 flex flex-1 cursor-pointer flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-lg p-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring"
        >
          <span className={`h-2 w-2 shrink-0 rounded-full ${st.dot}`} />
          <span className="text-[13px] font-semibold text-kumo-strong">{server.name}</span>
          <span className="inline-flex items-center gap-1 rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">
            <span className={`h-1.5 w-1.5 rounded-full ${tp.dot}`} />
            {tp.label}
          </span>
          <span
            className="inline-flex items-center rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-kumo-subtle"
            title={`Tool-preference ladder tier ${server.tier}`}
          >
            T{server.tier}
          </span>
          <span className="text-[12px] text-kumo-subtle">{st.label}</span>
          <CaretDown
            size={13}
            weight="bold"
            aria-hidden
            className={`ml-0.5 text-kumo-inactive transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
        <button
          type="button"
          onClick={() => onToggle(server.id)}
          className="press inline-flex shrink-0 cursor-pointer items-center rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
        >
          {server.enabled ? 'Disable' : 'Enable'}
        </button>
      </div>
      <p className="mt-2 font-mono text-[11px] text-kumo-inactive">{server.endpoint}</p>
      <p className="mt-1.5 tabular-nums text-[11px] text-kumo-inactive">
        {server.tools} tools · {server.resources} resources · {server.prompts} prompts · {fmtCount(server.calls24h)} calls / 24h{server.enabled ? '' : ' · disabled'}
      </p>

      {expanded && (
        <div id={panelId} className="mt-3 flex flex-col gap-3 border-t border-kumo-line pt-3">
          {/* Last-call latency — graphical health DOT only (labels neutral, AA both themes) */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${lat.dot}`} />
            <span className="text-[11px] font-medium text-kumo-subtle">Latency</span>
            <span className="tabular-nums text-[11px] text-kumo-default">
              {server.latencyP95 > 0 ? `p50 ${fmtLatency(server.latencyP50)} · p95 ${fmtLatency(server.latencyP95)}` : 'no recent calls'}
            </span>
            <span className="rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">{lat.label}</span>
          </div>
          {/* Exposed tool NAMES — what an agent can actually call through this server */}
          <div>
            <p className="text-[11px] font-medium text-kumo-subtle">
              Exposed tools <span className="tabular-nums text-kumo-inactive">· {server.toolNames.length}</span>
            </p>
            <ul className="mt-1.5 flex flex-wrap gap-1">
              {server.toolNames.map((t) => (
                <li
                  key={t}
                  className="rounded border border-kumo-line bg-kumo-tint px-1.5 py-0.5 font-mono text-[10px] leading-none text-kumo-subtle"
                >
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </article>
  )
}
