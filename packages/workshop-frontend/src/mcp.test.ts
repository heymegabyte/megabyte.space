import { describe, expect, it } from 'vitest'
import {
  SAMPLE_SERVERS,
  TRANSPORTS,
  type McpServer,
  applyToggle,
  connectedCount,
  filterServers,
  fmtCount,
  statusCounts,
  totalCalls24h,
  totalTools,
  transportCounts,
} from './mcp'

/**
 * MCP pure helpers — the derived logic behind the MCP-servers demo. Extracted + unit-tested per the
 * "pure-logic unit test beats mutable-account verify" lesson: the counts, filtering, sums and the
 * enable/disable toggle are deterministic + provable here; the live surface is covered by verify-mcp.
 */

const mk = (over: Partial<McpServer>): McpServer => ({
  id: 'x',
  name: 'Test MCP',
  transport: 'http',
  status: 'connected',
  tier: 2,
  endpoint: 'mcp.test',
  tools: 3,
  resources: 1,
  prompts: 0,
  calls24h: 100,
  enabled: true,
  ...over,
})

const enabledCount = (servers: McpServer[]) => servers.filter((s) => s.enabled).length

describe('transportCounts', () => {
  it('counts every server by transport', () => {
    expect(transportCounts(SAMPLE_SERVERS)).toEqual({ stdio: 2, sse: 2, http: 3 })
  })
  it('zero-fills every transport for an empty list', () => {
    const c = transportCounts([])
    for (const t of TRANSPORTS) expect(c[t]).toBe(0)
  })
})

describe('statusCounts', () => {
  it('counts connected / degraded / disconnected', () => {
    expect(statusCounts(SAMPLE_SERVERS)).toEqual({ connected: 5, degraded: 1, disconnected: 1 })
  })
})

describe('filterServers', () => {
  it("returns everything for 'all' + empty query", () => {
    expect(filterServers(SAMPLE_SERVERS, 'all', '')).toHaveLength(SAMPLE_SERVERS.length)
  })
  it('narrows to a single transport', () => {
    const http = filterServers(SAMPLE_SERVERS, 'http', '')
    expect(http).toHaveLength(3)
    expect(http.every((s) => s.transport === 'http')).toBe(true)
  })
  it('matches name / endpoint, case-insensitively', () => {
    expect(filterServers(SAMPLE_SERVERS, 'all', 'GITHUB').map((s) => s.id)).toEqual(['mcp2'])
    expect(filterServers(SAMPLE_SERVERS, 'all', 'posthog').map((s) => s.id)).toEqual(['mcp5'])
    expect(filterServers(SAMPLE_SERVERS, 'all', 'mcp')).toHaveLength(SAMPLE_SERVERS.length)
  })
  it('intersects transport + query', () => {
    expect(filterServers(SAMPLE_SERVERS, 'stdio', 'github').map((s) => s.id)).toEqual(['mcp2'])
    expect(filterServers(SAMPLE_SERVERS, 'http', 'github')).toHaveLength(0)
  })
  it('preserves order', () => {
    expect(filterServers(SAMPLE_SERVERS, 'all', '').map((s) => s.id)).toEqual(SAMPLE_SERVERS.map((s) => s.id))
  })
})

describe('totals', () => {
  it('sums tools exposed across servers', () => {
    expect(totalTools(SAMPLE_SERVERS)).toBe(60)
  })
  it('sums 24h call volume across servers', () => {
    expect(totalCalls24h(SAMPLE_SERVERS)).toBe(10370)
  })
  it('counts connected servers', () => {
    expect(connectedCount(SAMPLE_SERVERS)).toBe(5)
  })
})

describe('applyToggle', () => {
  it('disables an enabled server', () => {
    const next = applyToggle(SAMPLE_SERVERS, ['mcp1'])
    expect(next.find((s) => s.id === 'mcp1')!.enabled).toBe(false)
    expect(enabledCount(next)).toBe(enabledCount(SAMPLE_SERVERS) - 1)
  })
  it('enables a disabled server', () => {
    const next = applyToggle(SAMPLE_SERVERS, ['mcp7']) // mcp7 starts disabled
    expect(next.find((s) => s.id === 'mcp7')!.enabled).toBe(true)
  })
  it('flips only the targeted servers, leaving the rest untouched', () => {
    const servers = [mk({ id: 'a', enabled: true }), mk({ id: 'b', enabled: false })]
    const next = applyToggle(servers, ['a'])
    expect(next.find((s) => s.id === 'a')!.enabled).toBe(false)
    expect(next.find((s) => s.id === 'b')!.enabled).toBe(false)
  })
  it('is a no-op for an empty id list', () => {
    expect(applyToggle(SAMPLE_SERVERS, [])).toEqual(SAMPLE_SERVERS)
  })
})

describe('fmtCount', () => {
  it('formats thousands vs small counts', () => {
    expect(fmtCount(540)).toBe('540')
    expect(fmtCount(4200)).toBe('4.2k')
    expect(fmtCount(10370)).toBe('10.4k')
  })
})
