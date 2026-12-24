/**
 * MCP servers data model + pure helpers (a NEW Resources panel). Model Context Protocol servers are the
 * OS's capability PORTABILITY layer — a first-class NORTH-STAR primitive ("MCP/MCP-Apps/Agent-Skills
 * capabilities portable", the primitive list "…Tools · Skills · MCP-Apps · Integrations…"). Each server
 * EXPOSES a bundle of tools + resources + prompts over a transport (stdio/SSE/HTTP) and sits on the
 * tool-preference LADDER (ULTIMATE-REQUIREMENTS #67 "ProjectSites MCP → specialized MCP → CF API/MCP →
 * GitHub API → …"; #30 capability chain "Connection → Gatekeeper → Capability → Toolkit → Tool/MCP →
 * Agent"). DISTINCT from /connections (raw OAuth ACCOUNTS / credential grants) and /tools (the flat
 * registry of individual callable tools): this is the PROTOCOL-SERVER view — which servers are wired, what
 * transport, how many tools/resources/prompts each exposes, its ladder tier, and its call volume. The route
 * is a thin view; the derived logic (counts, filtering, sums, the enable/disable toggle) is pure + unit-
 * proven in mcp.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE servers ("Preview · sample data"); the live binding (the account's real wired
 * MCP servers + call metrics) is a later slice.
 */

export type McpTransport = 'stdio' | 'sse' | 'http'
export const TRANSPORT_META: Record<McpTransport, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  stdio: { label: 'stdio', dot: 'bg-kumo-inactive' },
  sse: { label: 'SSE', dot: 'bg-kumo-warning' },
  http: { label: 'HTTP', dot: 'bg-kumo-brand' },
}
export const TRANSPORTS: McpTransport[] = ['stdio', 'sse', 'http']

export type McpStatus = 'connected' | 'degraded' | 'disconnected'
export const STATUS_META: Record<McpStatus, { label: string; dot: string }> = {
  connected: { label: 'Connected', dot: 'bg-kumo-success' },
  degraded: { label: 'Degraded', dot: 'bg-kumo-warning' },
  disconnected: { label: 'Disconnected', dot: 'bg-kumo-inactive' },
}

export type McpServer = {
  id: string
  name: string
  transport: McpTransport
  status: McpStatus
  tier: number // the #67 tool-preference ladder rung (1 = ProjectSites MCP, higher = further down)
  endpoint: string // host / stdio command (not a secret — public control-plane address)
  tools: number // tools this server EXPOSES (always === toolNames.length — see the demo-honesty test)
  toolNames: string[] // the NAMES of the exposed tools (revealed in the expand row) — what an agent can call
  resources: number // resources exposed
  prompts: number // prompt templates exposed
  calls24h: number // tool-call volume in the last 24h
  latencyP50: number // median tool-call round-trip (ms) over the last 24h; 0 = no recent calls
  latencyP95: number // p95 tool-call round-trip (ms) over the last 24h; 0 = no recent calls
  enabled: boolean
}

/** Latency health band from the p95 round-trip. Pure — drives the graphical health dot (AA-safe). */
export type LatencyHealth = 'none' | 'fast' | 'ok' | 'slow'
export function latencyHealth(p95: number): LatencyHealth {
  if (p95 <= 0) return 'none' // no recent calls → no signal
  if (p95 < 300) return 'fast'
  if (p95 < 600) return 'ok'
  return 'slow'
}
/** Dot color + neutral label per health band. Accent lives on the DOT only (kumo-accent-text-not-aa). */
export const LATENCY_META: Record<LatencyHealth, { label: string; dot: string }> = {
  none: { label: 'No recent calls', dot: 'bg-kumo-inactive' },
  fast: { label: 'Fast', dot: 'bg-kumo-success' },
  ok: { label: 'Nominal', dot: 'bg-kumo-inactive' },
  slow: { label: 'Slow', dot: 'bg-kumo-warning' },
}

/** Format a latency in ms: 0 → "—" (no calls) · <1000 → "820ms" · ≥1000 → "1.2s". Pure. */
export function fmtLatency(ms: number): string {
  if (ms <= 0) return '—'
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`
}

/** Count servers by transport (per-transport filter counts). Pure. */
export function transportCounts(servers: McpServer[]): Record<McpTransport, number> {
  const c: Record<McpTransport, number> = { stdio: 0, sse: 0, http: 0 }
  for (const s of servers) c[s.transport]++
  return c
}

/** Count servers by status (stat strip: connected). Pure. */
export function statusCounts(servers: McpServer[]): Record<McpStatus, number> {
  const c: Record<McpStatus, number> = { connected: 0, degraded: 0, disconnected: 0 }
  for (const s of servers) c[s.status]++
  return c
}

/**
 * Filter by transport ('all' = no transport filter) + a free-text query (case-insensitive over name +
 * endpoint). Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterServers(servers: McpServer[], transport: McpTransport | 'all', query: string): McpServer[] {
  const q = query.trim().toLowerCase()
  return servers.filter((s) => {
    if (transport !== 'all' && s.transport !== transport) return false
    if (!q) return true
    return `${s.name} ${s.endpoint}`.toLowerCase().includes(q)
  })
}

/** Total tools exposed across all servers (stat strip). Pure. */
export function totalTools(servers: McpServer[]): number {
  return servers.reduce((sum, s) => sum + s.tools, 0)
}

/** Total 24h tool-call volume across all servers (stat strip). Pure. */
export function totalCalls24h(servers: McpServer[]): number {
  return servers.reduce((sum, s) => sum + s.calls24h, 0)
}

/** Count of currently-connected servers (stat strip). Pure. */
export function connectedCount(servers: McpServer[]): number {
  return servers.filter((s) => s.status === 'connected').length
}

/**
 * Apply an enable/disable toggle: every server whose id is in `ids` flips its `enabled` flag. Pure — the
 * per-server Enable/Disable button runs through this (mirrors /tools + /hyperdrive toggles).
 */
export function applyToggle(servers: McpServer[], ids: string[]): McpServer[] {
  const flip = new Set(ids)
  return servers.map((s) => (flip.has(s.id) ? { ...s, enabled: !s.enabled } : s))
}

/** Compact count: 540 → "540" · 4_200 → "4.2k" · 10_370 → "10.4k". Pure. */
export function fmtCount(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${n}`
}

export const SAMPLE_SERVERS: McpServer[] = [
  {
    id: 'mcp1', name: 'ProjectSites MCP', transport: 'http', status: 'connected', tier: 1, endpoint: 'mcp.projectsites.dev',
    tools: 14, resources: 6, prompts: 3, calls24h: 4200, latencyP50: 38, latencyP95: 210, enabled: true,
    toolNames: ['create_site', 'list_sites', 'get_site', 'deploy_site', 'delete_site', 'list_templates', 'apply_template', 'set_dns', 'get_analytics', 'list_forms', 'get_form_submissions', 'purge_cache', 'set_redirect', 'get_build_logs'],
  },
  {
    id: 'mcp2', name: 'GitHub MCP', transport: 'stdio', status: 'connected', tier: 4, endpoint: 'stdio: github-mcp',
    tools: 9, resources: 2, prompts: 0, calls24h: 1800, latencyP50: 52, latencyP95: 280, enabled: true,
    toolNames: ['create_issue', 'list_issues', 'create_pr', 'get_pr', 'merge_pr', 'search_code', 'get_file', 'list_commits', 'create_branch'],
  },
  {
    id: 'mcp3', name: 'Cloudflare MCP', transport: 'http', status: 'connected', tier: 3, endpoint: 'api.cloudflare.com/mcp',
    tools: 11, resources: 4, prompts: 1, calls24h: 2600, latencyP50: 44, latencyP95: 190, enabled: true,
    toolNames: ['list_workers', 'deploy_worker', 'tail_logs', 'list_kv', 'get_kv', 'put_kv', 'list_r2', 'list_d1', 'query_d1', 'purge_cache', 'get_analytics'],
  },
  {
    id: 'mcp4', name: 'Resend MCP', transport: 'stdio', status: 'connected', tier: 2, endpoint: 'stdio: resend-mcp',
    tools: 6, resources: 0, prompts: 2, calls24h: 540, latencyP50: 61, latencyP95: 240, enabled: true,
    toolNames: ['send_email', 'send_batch', 'get_email', 'list_domains', 'verify_domain', 'create_contact'],
  },
  {
    id: 'mcp5', name: 'PostHog MCP', transport: 'sse', status: 'degraded', tier: 2, endpoint: 'mcp.posthog.com/sse',
    tools: 8, resources: 3, prompts: 0, calls24h: 920, latencyP50: 180, latencyP95: 820, enabled: true,
    toolNames: ['capture_event', 'query_insights', 'list_dashboards', 'get_feature_flag', 'create_annotation', 'list_experiments', 'get_funnel', 'query_sql'],
  },
  {
    id: 'mcp6', name: 'Stripe MCP', transport: 'http', status: 'connected', tier: 2, endpoint: 'mcp.stripe.com',
    tools: 7, resources: 1, prompts: 1, calls24h: 310, latencyP50: 70, latencyP95: 320, enabled: true,
    toolNames: ['create_payment', 'list_charges', 'create_customer', 'get_customer', 'create_subscription', 'list_invoices', 'refund_charge'],
  },
  {
    id: 'mcp7', name: 'Neon MCP', transport: 'sse', status: 'disconnected', tier: 2, endpoint: 'mcp.neon.tech/sse',
    tools: 5, resources: 2, prompts: 0, calls24h: 0, latencyP50: 0, latencyP95: 0, enabled: false,
    toolNames: ['run_sql', 'list_projects', 'create_branch', 'get_connection_string', 'list_tables'],
  },
]
