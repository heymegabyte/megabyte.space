import { useEffect, useState } from 'react'
import { BookOpen, CalendarDots, ChartBar, ChartLineUp, ClockCounterClockwise, Cube, Database, Globe, HardDrives, Key, PlugsConnected, Terminal, type Icon } from '@phosphor-icons/react'
import { useAuthenticatedApi } from '../AuthContext'

/**
 * The Editor right-pane "Resources" tab — a glanceable grid of everything a workspace's gadget can
 * draw on (models · connections · knowledge · storage · secrets · compute), each a card with a
 * status chip. Demo-level (representative content + Live/Preview/Soon chips) so the Resources surface
 * is visible now; the live data per panel lands in later WS-DEMO slices. Mirrors the /admin Platform
 * tab card style for consistency.
 */
type ResourceStatus = 'live' | 'preview' | 'soon'
const STATUS_CHIP: Record<ResourceStatus, { label: string; cls: string }> = {
  live: { label: 'Live', cls: 'bg-kumo-brand/15 text-kumo-brand' },
  preview: { label: 'Preview', cls: 'bg-kumo-brand/10 text-kumo-brand/80' },
  soon: { label: 'Soon', cls: 'bg-kumo-tint text-kumo-subtle' },
}

const RESOURCES: { name: string; blurb: string; detail: string; icon: Icon; status: ResourceStatus }[] = [
  { name: 'Models', blurb: 'AI models this gadget can call.', detail: 'Anthropic · OpenAI · Google · DeepSeek', icon: Cube, status: 'live' },
  { name: 'Connections', blurb: 'Integrations the gadget reaches.', detail: 'Managed in the Connections tab', icon: PlugsConnected, status: 'live' },
  { name: 'Knowledge', blurb: 'Context + skills the agent reads.', detail: 'Collections & reusable skills', icon: BookOpen, status: 'preview' },
  { name: 'Storage', blurb: 'Durable data for this workspace.', detail: 'D1 · KV · R2, provisioned per gadget', icon: Database, status: 'soon' },
  { name: 'Secrets', blurb: 'Encrypted environment variables.', detail: 'Values never shown — set & rotate', icon: Key, status: 'soon' },
  { name: 'Compute', blurb: 'The edge runtime that runs the gadget.', detail: 'Cloudflare Workers · global', icon: HardDrives, status: 'soon' },
  { name: 'Logs', blurb: 'Live runtime logs + console output.', detail: 'Streamed per run', icon: Terminal, status: 'soon' },
  { name: 'Deployments', blurb: 'Version history with instant rollback.', detail: 'Every publish is versioned', icon: ClockCounterClockwise, status: 'soon' },
  { name: 'Schedule', blurb: 'Scheduled + event-triggered runs.', detail: 'Cron + triggers', icon: CalendarDots, status: 'soon' },
  { name: 'Metrics', blurb: 'This gadget’s activity + latency.', detail: 'Requests · errors · p95', icon: ChartBar, status: 'soon' },
  { name: 'Analytics', blurb: 'Visitor traffic + usage trends.', detail: 'Views · sources · conversions · Web Vitals', icon: ChartLineUp, status: 'preview' },
  { name: 'Domains', blurb: 'Custom routes this gadget serves.', detail: '*.megabyte.space + custom', icon: Globe, status: 'soon' },
]

export default function ResourcesPanel({ height }: { height: number | string }) {
  const { authenticatedApi } = useAuthenticatedApi()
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

  return (
    <div style={{ height }} className="overflow-auto px-5 py-6">
      <header className="mb-5">
        <h2 className="text-[15px] font-semibold leading-5 tracking-[-0.2px] text-kumo-strong">Resources</h2>
        <p className="mt-0.5 text-[13px] leading-[18px] tracking-[-0.1px] text-kumo-subtle">
          Everything this workspace’s gadget can draw on — what’s live today and what’s coming.
        </p>
      </header>
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {RESOURCES.map((r) => {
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
              className={`rounded-xl border border-kumo-line bg-kumo-base p-3.5 ${r.status === 'soon' ? 'opacity-80' : ''}`}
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
            </li>
          )
        })}
      </ul>
    </div>
  )
}
