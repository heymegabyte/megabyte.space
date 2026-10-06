/**
 * Tools data model + pure helpers — the capability/TOOL registry (a NEW Resources panel). In the §30
 * capability chain (Connection → Gatekeeper → Capability → Toolkit → Tool/MCP → Agent), this is the
 * Tool/MCP layer: the callable capabilities an agent can actually invoke — built-in tools (web search,
 * run code), connection-powered tools (Gmail "send email", Slack "post") and external MCP-server tools.
 * DISTINCT from /connections (the ACCOUNTS/providers that power them) + /models (the AI models): this is
 * "what can my agents DO". The route is a thin view; the derived logic (counts, filtering, toggles) is
 * pure + unit-proven; the route ALSO shows a LIVE connected-account count (the real listConnectedAccounts).
 *
 * DEMO-LEVEL + HONEST: a SAMPLE tool catalog ("Preview · sample catalog") with TWO live data points — the
 * connected-account count (listConnectedAccounts) + the enabled-AI-provider count (getAiConfig); the live
 * registry (real per-connection capability discovery) is a later slice.
 */

import type { AiGatewayInfo } from '@gadgets/workshop-shared/api'

export type ToolCategory = 'web' | 'communication' | 'data' | 'code' | 'payments' | 'ai'
// Accent on the DOT (graphical); labels render in neutral text (AA both themes).
export const CATEGORY_META: Record<ToolCategory, { label: string; dot: string }> = {
  web: { label: 'Web', dot: 'bg-kumo-brand' },
  communication: { label: 'Communication', dot: 'bg-kumo-success' },
  data: { label: 'Data', dot: 'bg-kumo-warning' },
  code: { label: 'Code', dot: 'bg-kumo-inactive' },
  payments: { label: 'Payments', dot: 'bg-kumo-danger' },
  ai: { label: 'AI', dot: 'bg-kumo-brand' },
}
export const CATEGORIES: ToolCategory[] = ['web', 'communication', 'data', 'code', 'payments', 'ai']

// Where a tool comes from — the §30 chain's source layer.
export type ToolKind = 'builtin' | 'connection' | 'mcp'
export const KIND_LABEL: Record<ToolKind, string> = {
  builtin: 'Built-in',
  connection: 'Connection',
  mcp: 'MCP',
}

export type ToolItem = {
  id: string
  name: string
  category: ToolCategory
  kind: ToolKind
  source: string // "Built-in" / "Gmail" / "Stripe MCP" — the connection or server it rides on
  enabled: boolean
  description: string
  callsToday: number
}

/** Count tools by category (per-category filter counts). Pure. */
export function categoryCounts(items: ToolItem[]): Record<ToolCategory, number> {
  const c: Record<ToolCategory, number> = { web: 0, communication: 0, data: 0, code: 0, payments: 0, ai: 0 }
  for (const i of items) c[i.category]++
  return c
}

/** Count tools by kind (built-in vs connection vs MCP). Pure. */
export function kindCounts(items: ToolItem[]): Record<ToolKind, number> {
  const c: Record<ToolKind, number> = { builtin: 0, connection: 0, mcp: 0 }
  for (const i of items) c[i.kind]++
  return c
}

/**
 * Filter by category ('all' = no category filter) + a free-text query (case-insensitive over name +
 * source + description). Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterTools(items: ToolItem[], category: ToolCategory | 'all', query: string): ToolItem[] {
  const q = query.trim().toLowerCase()
  return items.filter((i) => {
    if (category !== 'all' && i.category !== category) return false
    if (!q) return true
    return `${i.name} ${i.source} ${i.description}`.toLowerCase().includes(q)
  })
}

/** How many tools are enabled (agents may call them). Pure. */
export function enabledCount(items: ToolItem[]): number {
  return items.filter((i) => i.enabled).length
}

/** Total tool invocations today across the catalog. Pure. */
export function callsTotal(items: ToolItem[]): number {
  return items.reduce((sum, i) => sum + i.callsToday, 0)
}

/**
 * Apply enable/disable toggles: any tool whose id maps to a boolean takes that enabled state; the rest are
 * untouched. Pure — the per-row Enable/Disable control runs through this.
 */
export function applyToggles(items: ToolItem[], toggles: Record<string, boolean>): ToolItem[] {
  return items.map((i) => (i.id in toggles ? { ...i, enabled: toggles[i.id] } : i))
}

/**
 * How many AI providers are enabled, from the real AiGatewayInfo (getAiConfig). null = not yet loaded /
 * errored; 0 = AI gateway disabled. Pure — the 2nd LIVE data point behind the sample tool catalog.
 */
export function enabledProviderCount(config: AiGatewayInfo | null): number | null {
  if (config === null) return null
  return config.enabled ? config.enabledProviders.length : 0
}

export const SAMPLE_TOOLS: ToolItem[] = [
  { id: 'tl1', name: 'Web search', category: 'web', kind: 'builtin', source: 'Built-in', enabled: true, description: 'Search the live web and read results.', callsToday: 142 },
  { id: 'tl2', name: 'Fetch URL', category: 'web', kind: 'builtin', source: 'Built-in', enabled: true, description: 'Read the contents of a web page.', callsToday: 88 },
  { id: 'tl3', name: 'Run code', category: 'code', kind: 'builtin', source: 'Built-in', enabled: true, description: 'Execute code in a sandbox.', callsToday: 54 },
  { id: 'tl4', name: 'Send email', category: 'communication', kind: 'connection', source: 'Gmail', enabled: true, description: 'Send an email on your behalf.', callsToday: 37 },
  { id: 'tl5', name: 'Search inbox', category: 'communication', kind: 'connection', source: 'Gmail', enabled: true, description: 'Find and read messages.', callsToday: 21 },
  { id: 'tl6', name: 'Post to channel', category: 'communication', kind: 'connection', source: 'Slack', enabled: true, description: 'Post a message to a Slack channel.', callsToday: 64 },
  { id: 'tl7', name: 'Query database', category: 'data', kind: 'builtin', source: 'D1', enabled: true, description: 'Run a read-only SQL query.', callsToday: 203 },
  { id: 'tl8', name: 'Create invoice', category: 'payments', kind: 'mcp', source: 'Stripe MCP', enabled: false, description: 'Draft and send a Stripe invoice.', callsToday: 0 },
  { id: 'tl9', name: 'Lookup customer', category: 'data', kind: 'connection', source: 'HubSpot', enabled: true, description: 'Fetch a CRM contact record.', callsToday: 48 },
  { id: 'tl10', name: 'Generate image', category: 'ai', kind: 'builtin', source: 'Workers AI', enabled: true, description: 'Text-to-image generation.', callsToday: 12 },
  { id: 'tl11', name: 'Transcribe audio', category: 'ai', kind: 'builtin', source: 'Workers AI', enabled: false, description: 'Speech-to-text transcription.', callsToday: 0 },
  { id: 'tl12', name: 'Deploy Worker', category: 'code', kind: 'mcp', source: 'Cloudflare MCP', enabled: false, description: 'Ship a Cloudflare Worker.', callsToday: 0 },
]
