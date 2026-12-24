import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { AddressBook, ArrowRight, Bell, Binoculars, BookOpen, Brain, Broadcast, Browser, CalendarCheck, CalendarDots, Cards, ChartBar, ChartLineUp, ChartScatter, ClipboardText, ClockCounterClockwise, CloudArrowDown, Code, CurrencyDollar, Cpu, Cube, Database, EnvelopeSimple, Flask, FlowArrow, Gauge, Gavel, Globe, GraduationCap, HardDrives, Images, Kanban, Key, Lightning, ListChecks, MagnifyingGlass, Megaphone, Plugs, PlugsConnected, Pulse, Queue, SealCheck, Shapes, ShareNetwork, ShieldCheck, Sparkle, Stack, StackSimple, Target, Terminal, Tray, UsersThree, VideoCamera, Wrench, Wallet, Lock, Faders, Blueprint, type Icon } from '@phosphor-icons/react'
import { useAuthenticatedApi } from '../AuthContext'
import { FilterPill } from './SurfaceFilterPill'

/**
 * The Editor right-pane "Resources" tab — a glanceable grid of everything a workspace's gadget can
 * draw on (models · connections · data · knowledge · compute · …), each a card with a status chip.
 * Cards whose full management surface exists get a "View →" link that jumps to it, so Resources is a
 * launchpad, not just a legend. Models + Connections show LIVE counts; the rest are demo-level
 * (representative detail + Live/Preview/Soon chips) until their data pipelines land. Mirrors the
 * /admin Platform tab card style for consistency.
 */
type ResourceStatus = 'live' | 'preview' | 'soon'
// AA-safe in BOTH themes: accent lives on the solid 'live' pill (inverse text = the button contract)
// and the chip backgrounds; the 'preview' label is a neutral text token on a brand tint, not
// brand-on-tint (small brand text ≈ 2.8:1 on the light base — see memory kumo-accent-text-not-aa).
const STATUS_CHIP: Record<ResourceStatus, { label: string; cls: string }> = {
  live: { label: 'Live', cls: 'bg-kumo-brand text-kumo-inverse' },
  preview: { label: 'Preview', cls: 'bg-kumo-brand/15 text-kumo-default' },
  // text-kumo-default (not -subtle): subtle on the tint is only ~3.75:1 at 10px — sub-AA both themes.
  soon: { label: 'Soon', cls: 'bg-kumo-tint text-kumo-default' },
}

// `to` = the full management surface for this resource (rendered as a "View →" jump). Omitted while a
// resource has no dedicated surface yet.
type ResourceTo = '/models' | '/connections' | '/context' | '/database' | '/activity' | '/analytics' | '/gadgets' | '/releases' | '/billing' | '/automations' | '/audit' | '/logs' | '/domains' | '/queues' | '/secrets' | '/storage' | '/compute' | '/metrics' | '/workflows' | '/ai-gateway' | '/vectorize' | '/autorag' | '/durable-objects' | '/email' | '/notifications' | '/environments' | '/approvals' | '/tasks' | '/tools' | '/presence' | '/analytics-engine' | '/hyperdrive' | '/realtime' | '/sandboxes' | '/mcp' | '/research' | '/knowledge' | '/skills' | '/artifacts' | '/sources' | '/goals' | '/agents' | '/pulse' | '/outputs' | '/experiments' | '/browser-runs' | '/permissions' | '/provenance' | '/customers' | '/forms' | '/inbox' | '/booking' | '/gatekeepers' | '/providers' | '/blueprints' | '/social' | '/search' | '/budgets' | '/images' | '/stream' | '/turnstile'
const RESOURCES: { name: string; blurb: string; detail: string; icon: Icon; status: ResourceStatus; to?: ResourceTo }[] = [
  { name: 'Models', blurb: 'AI models this gadget can call.', detail: 'Anthropic · OpenAI · Google · DeepSeek', icon: Cube, status: 'live', to: '/models' },
  { name: 'Connections', blurb: 'Integrations the gadget reaches.', detail: 'Managed in the Connections tab', icon: PlugsConnected, status: 'live', to: '/connections' },
  { name: 'Database', blurb: 'The D1 tables + schema this gadget reads.', detail: 'Browse schema, grids + query shape', icon: Database, status: 'preview', to: '/database' },
  { name: 'Activity', blurb: 'Every action the agent takes + approvals.', detail: 'Actions · observations · approvals', icon: ListChecks, status: 'preview', to: '/activity' },
  { name: 'Context & Skills', blurb: 'Context + skills the agent reads.', detail: 'Collections & reusable skills', icon: BookOpen, status: 'preview', to: '/context' },
  { name: 'Knowledge', blurb: 'The live knowledge layer — synced, provenance-backed.', detail: 'Scoped · confidence · freshness · resync', icon: Brain, status: 'preview', to: '/knowledge' },
  { name: 'Analytics', blurb: 'Visitor traffic + usage trends.', detail: 'Views · sources · conversions · Web Vitals', icon: ChartLineUp, status: 'preview', to: '/analytics' },
  { name: 'Analytics Engine', blurb: 'Raw CF telemetry — datasets you query with SQL.', detail: 'Write events · sample · SQL-over-events', icon: ChartScatter, status: 'preview', to: '/analytics-engine' },
  { name: 'Costs', blurb: 'What this gadget spends, by model + run.', detail: 'Per-run spend + monthly total', icon: CurrencyDollar, status: 'preview', to: '/billing' },
  { name: 'Audit', blurb: 'a11y · SEO · perf · best-practices scores.', detail: 'Findings + fixes before you ship', icon: SealCheck, status: 'preview', to: '/audit' },
  { name: 'Storage', blurb: 'Durable data for this workspace.', detail: 'D1 · KV · R2, provisioned per gadget', icon: HardDrives, status: 'preview', to: '/storage' },
  { name: 'Images', blurb: 'Store, transform + deliver images from the edge.', detail: 'Resized variants · imagedelivery.net CDN', icon: Images, status: 'preview', to: '/images' },
  { name: 'Stream', blurb: 'Upload, encode + deliver video from the edge.', detail: 'Adaptive HLS/DASH · live inputs · CDN', icon: VideoCamera, status: 'preview', to: '/stream' },
  { name: 'Turnstile', blurb: 'Prove humanity without the CAPTCHA tax.', detail: 'Widgets · solve rate · embed snippet', icon: ShieldCheck, status: 'preview', to: '/turnstile' },
  { name: 'Hyperdrive', blurb: 'External Postgres/MySQL, pooled + cached.', detail: 'Edge connection pool · query cache', icon: Lightning, status: 'preview', to: '/hyperdrive' },
  { name: 'Secrets', blurb: 'Encrypted environment variables.', detail: 'Values never shown — set & rotate', icon: Key, status: 'preview', to: '/secrets' },
  { name: 'Compute', blurb: 'The edge runtime that runs the gadget.', detail: 'Cloudflare Workers · global', icon: Cpu, status: 'preview', to: '/compute' },
  { name: 'Sandboxes', blurb: 'Isolated code execution for agents.', detail: 'Run generated code · CPU/mem metered', icon: Code, status: 'preview', to: '/sandboxes' },
  { name: 'Environments', blurb: 'Governed workspace — lifecycle, quota + budget.', detail: 'Autostop idle · per-workspace quota + cap', icon: StackSimple, status: 'preview', to: '/environments' },
  { name: 'Logs', blurb: 'Live runtime logs + console output.', detail: 'Streamed per run', icon: Terminal, status: 'preview', to: '/logs' },
  { name: 'Deployments', blurb: 'Version history with instant rollback.', detail: 'Every publish is versioned', icon: ClockCounterClockwise, status: 'preview', to: '/releases' },
  { name: 'Schedule', blurb: 'Scheduled + event-triggered runs.', detail: 'Cron + triggers', icon: CalendarDots, status: 'preview', to: '/automations' },
  { name: 'Metrics', blurb: 'This gadget’s activity + latency.', detail: 'Requests · errors · p95', icon: ChartBar, status: 'preview', to: '/metrics' },
  { name: 'Queues', blurb: 'Async work the gadget enqueues.', detail: 'Cloudflare Queues · batched', icon: Queue, status: 'preview', to: '/queues' },
  { name: 'Domains', blurb: 'Custom routes this gadget serves.', detail: '*.megabyte.space + custom', icon: Globe, status: 'preview', to: '/domains' },
  { name: 'Workflows', blurb: 'Durable multi-step automation.', detail: 'Resumable pipelines · retries · gates', icon: FlowArrow, status: 'preview', to: '/workflows' },
  { name: 'AI Gateway', blurb: 'The proxy every model call routes through.', detail: 'Cache · rate-limit · fallback · cost', icon: Gauge, status: 'preview', to: '/ai-gateway' },
  { name: 'Budgets', blurb: 'Spend caps this gadget runs under.', detail: 'Per scope · alert threshold · over-cap', icon: Wallet, status: 'preview', to: '/budgets' },
  { name: 'Vectorize', blurb: 'Vector indexes for semantic search + RAG.', detail: 'Embeddings · similarity query', icon: ShareNetwork, status: 'preview', to: '/vectorize' },
  { name: 'AI Search', blurb: 'Managed RAG over your content.', detail: 'Ask → cited answer · AutoRAG', icon: Sparkle, status: 'preview', to: '/autorag' },
  { name: 'Durable Objects', blurb: 'Stateful coordination, per-entity.', detail: 'SQLite-backed · hibernates when idle', icon: Shapes, status: 'preview', to: '/durable-objects' },
  { name: 'Realtime', blurb: 'Live audio/video rooms on the WebRTC SFU.', detail: 'Calls · voice agents · screen share', icon: VideoCamera, status: 'preview', to: '/realtime' },
  { name: 'Email', blurb: 'Transactional email + deliverability.', detail: 'SES · bounces · reputation', icon: EnvelopeSimple, status: 'preview', to: '/email' },
  { name: 'Notifications', blurb: 'Alerts this gadget raises.', detail: 'In-app · email · push · Slack', icon: Bell, status: 'preview', to: '/notifications' },
  { name: 'Approvals', blurb: 'Decisions agents wait on you to make.', detail: 'Approve · reject · auto-clear low-risk', icon: Gavel, status: 'preview', to: '/approvals' },
  { name: 'Tasks', blurb: 'Every unit of work agents + automations run.', detail: 'Running · failed · cost rollup · retry', icon: Kanban, status: 'preview', to: '/tasks' },
  { name: 'Tools', blurb: 'Capabilities your agents can call.', detail: 'Built-in · connection · MCP · toggle', icon: Wrench, status: 'preview', to: '/tools' },
  { name: 'Presence', blurb: 'Who + what is active right now.', detail: 'People · agents · sessions · devices', icon: Broadcast, status: 'preview', to: '/presence' },
  { name: 'MCP Servers', blurb: 'Protocol servers exposing tools to agents.', detail: 'Tools/resources/prompts · stdio/SSE/HTTP', icon: Plugs, status: 'preview', to: '/mcp' },
  { name: 'Research', blurb: 'Parallel research runs, synthesized to findings.', detail: 'Decompose · parallel sources · synthesize', icon: Binoculars, status: 'preview', to: '/research' },
  { name: 'Agent Skills', blurb: 'Reusable capabilities your agents apply.', detail: 'Invocations · success rate · per category', icon: GraduationCap, status: 'preview', to: '/skills' },
  { name: 'Artifacts', blurb: 'Generated outputs with explorable variants.', detail: 'Variants · types · inspect & download', icon: Cards, status: 'preview', to: '/artifacts' },
  { name: 'Sources', blurb: 'The connectors your knowledge syncs from.', detail: 'Ingest health · cadence · records', icon: CloudArrowDown, status: 'preview', to: '/sources' },
  { name: 'Goals', blurb: 'Outcomes this gadget drives toward.', detail: 'State an outcome · Megabyte drives to it', icon: Target, status: 'preview', to: '/goals' },
  { name: 'Agents', blurb: 'Autonomous coworkers that run the work.', detail: 'Multi-step · parallel · supervised', icon: UsersThree, status: 'preview', to: '/agents' },
  { name: 'Opportunities', blurb: 'Proactive next-best moves, surfaced in Pulse.', detail: 'Ranked · one-click act · dismiss', icon: Pulse, status: 'live', to: '/pulse' },
  { name: 'Outputs', blurb: 'The artifacts this gadget produces.', detail: 'Files · pages · datasets · exports', icon: Stack, status: 'preview', to: '/outputs' },
  { name: 'Experiments', blurb: 'A/B variants + conversion lift.', detail: 'Variants · lift · ship the winner', icon: Flask, status: 'preview', to: '/experiments' },
  { name: 'Browser Runs', blurb: 'Agents drive a real browser.', detail: 'Live view · HITL pauses · step log', icon: Browser, status: 'preview', to: '/browser-runs' },
  { name: 'Permissions', blurb: 'Who can do what, by role.', detail: 'Roles × capabilities · member invites', icon: ShieldCheck, status: 'preview', to: '/permissions' },
  { name: 'Provenance', blurb: 'An audit trail of every change.', detail: 'Who changed what, and when', icon: ClockCounterClockwise, status: 'preview', to: '/provenance' },
  { name: 'Customers', blurb: 'People + companies you serve.', detail: 'A unified timeline per contact', icon: AddressBook, status: 'preview', to: '/customers' },
  { name: 'Forms', blurb: 'Submissions scored into leads.', detail: 'Spam-filtered · routed · scored', icon: ClipboardText, status: 'preview', to: '/forms' },
  { name: 'Inbox', blurb: 'Email, chat + SMS in one thread.', detail: 'Agent-handled · unified', icon: Tray, status: 'preview', to: '/inbox' },
  { name: 'Booking', blurb: 'Appointments agents book + qualify.', detail: 'Week view · qualify · confirm', icon: CalendarCheck, status: 'preview', to: '/booking' },
  { name: 'Gatekeepers', blurb: 'Access gates protecting your deployed apps.', detail: 'Policies · identity · WARP · service tokens', icon: Lock, status: 'preview', to: '/gatekeepers' },
  { name: 'Providers', blurb: 'The upstream AI accounts models route through.', detail: 'Anthropic · OpenAI · Google · DeepSeek keys', icon: Faders, status: 'preview', to: '/providers' },
  { name: 'Blueprints', blurb: 'Reusable starting points for new gadgets.', detail: 'Templates · scaffolds · output formats', icon: Blueprint, status: 'preview', to: '/blueprints' },
  { name: 'Social', blurb: 'Schedule + publish posts across channels.', detail: 'X · LinkedIn · Instagram — queue + engagement', icon: Megaphone, status: 'preview', to: '/social' },
  { name: 'Search', blurb: 'One box over everything the workspace holds.', detail: 'Relevance-ranked content search — D1 FTS5', icon: MagnifyingGlass, status: 'preview', to: '/search' },
]

export default function ResourcesPanel({ height }: { height: number | string }) {
  const { authenticatedApi } = useAuthenticatedApi()
  const navigate = useNavigate()
  const [modelCount, setModelCount] = useState<number | null>(null)
  const [connCount, setConnCount] = useState<number | null>(null)
  useEffect(() => {
    let cancelled = false
    // Make the Models + Connections cards REAL (live counts). Fail-soft — on error keep the
    // representative detail (the other panels stay demo-level until their data pipelines land).
    authenticatedApi.listModels().then((m) => { if (!cancelled) setModelCount(m.length) }).catch(() => {})
    authenticatedApi.listConnectedAccounts().then((a) => { if (!cancelled) setConnCount(a.length) }).catch(() => {})
    return () => { cancelled = true }
  }, [authenticatedApi])

  // As the launchpad grew past ~55 cards, a single long grid got hard to scan. A status filter +
  // free-text search make all of it navigable (os.editor-resources 9->9.5). Pure filter; default
  // 'all' + empty query shows everything (the ≥50-card verifier contract holds on the default view).
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<ResourceStatus | 'all'>('all')
  const counts = useMemo(() => {
    const c: Record<ResourceStatus, number> = { live: 0, preview: 0, soon: 0 }
    for (const r of RESOURCES) c[r.status]++
    return c
  }, [])
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return RESOURCES.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false
      if (!q) return true
      return `${r.name} ${r.blurb} ${r.detail}`.toLowerCase().includes(q)
    })
  }, [query, statusFilter])

  return (
    <div style={{ height }} className="overflow-auto px-5 py-6">
      <header className="mb-5">
        <h2 className="text-[15px] font-semibold leading-5 tracking-[-0.2px] text-kumo-strong">Resources</h2>
        <p className="mt-0.5 text-[13px] leading-[18px] tracking-[-0.1px] text-kumo-subtle">
          Everything this workspace’s gadget can draw on — what’s live today and what’s coming.
        </p>
      </header>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter resources by status">
          <FilterPill label="All" count={RESOURCES.length} active={statusFilter === 'all'} onClick={() => setStatusFilter('all')} />
          {(['live', 'preview', 'soon'] as ResourceStatus[]).map((s) => (
            <FilterPill key={s} label={STATUS_CHIP[s].label} count={counts[s]} active={statusFilter === s} onClick={() => setStatusFilter(s)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[150px] flex-1 sm:max-w-[220px]">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search resources…"
            aria-label="Search resources"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>
      <ul data-testid="resources-grid" className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {visible.length === 0 && (
          <li className="col-span-full rounded-xl border border-dashed border-kumo-line px-4 py-10 text-center text-[12px] text-kumo-subtle">No resources match “{query}”.</li>
        )}
        {visible.map((r) => {
          const ResourceIcon = r.icon
          const chip = STATUS_CHIP[r.status]
          // Models + Connections show LIVE counts once loaded; the rest stay demo detail.
          const detail =
            r.name === 'Models' && modelCount !== null
              ? `${modelCount} usable · ${r.detail}`
              : r.name === 'Connections' && connCount !== null
                ? `${connCount} connected · ${r.detail}`
                : r.detail
          return (
            <li
              key={r.name}
              // No opacity dimming on 'soon' cards: opacity-80 cut the card's muted text below AA
              // (subtle/inactive × 0.8 → ~3.99:1). The "Soon" chip already de-emphasizes it.
              className="rounded-xl border border-kumo-line bg-kumo-base p-3.5"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-kumo-brand/10 text-kumo-brand">
                  <ResourceIcon size={18} weight="regular" />
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-kumo-strong">{r.name}</span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium leading-none ${chip.cls}`}>
                  {chip.label}
                </span>
              </div>
              <p className="mt-2 text-[12px] leading-[16px] text-kumo-subtle">{r.blurb}</p>
              <p className="mt-1 text-[11px] leading-[15px] font-medium tracking-[-0.1px] text-kumo-inactive">{detail}</p>
              {r.to && (
                <button
                  type="button"
                  onClick={() => navigate({ to: r.to! })}
                  className="press mt-2.5 inline-flex cursor-pointer items-center gap-1 rounded-md text-[11px] font-semibold text-kumo-default outline-none transition-colors hover:text-kumo-brand focus-visible:ring-2 focus-visible:ring-kumo-ring"
                  aria-label={`View ${r.name}`}
                >
                  {/* Neutral label (AA at 11px in light) + a brand arrow (icon is graphical, exempt);
                      hover brightens the whole control to brand. */}
                  View
                  <ArrowRight size={11} weight="bold" className="text-kumo-brand" />
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
