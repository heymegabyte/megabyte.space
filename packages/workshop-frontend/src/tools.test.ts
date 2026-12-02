import { describe, expect, it } from 'vitest'
import type { AiGatewayInfo } from '@gadgets/workshop-shared/api'
import {
  SAMPLE_TOOLS,
  CATEGORIES,
  type ToolItem,
  applyToggles,
  callsTotal,
  categoryCounts,
  enabledCount,
  enabledProviderCount,
  filterTools,
  kindCounts,
} from './tools'

/**
 * Tools pure helpers — the derived logic behind the capability-registry demo. Extracted + unit-tested per
 * the "pure-logic unit test beats mutable-account verify" lesson: counts, filtering and the enable/disable
 * toggle are deterministic + provable here; the live surface (incl. the live connection count) is covered
 * by verify-tools.
 */

const mk = (over: Partial<ToolItem>): ToolItem => ({
  id: 'x',
  name: 'tool',
  category: 'web',
  kind: 'builtin',
  source: 'Built-in',
  enabled: true,
  description: 'd',
  callsToday: 0,
  ...over,
})

describe('categoryCounts', () => {
  it('counts every tool by category and zero-fills the rest', () => {
    expect(categoryCounts(SAMPLE_TOOLS)).toEqual({ web: 2, communication: 3, data: 2, code: 2, payments: 1, ai: 2 })
  })
  it('zero-fills every category for an empty list', () => {
    const c = categoryCounts([])
    for (const k of CATEGORIES) expect(c[k]).toBe(0)
  })
})

describe('kindCounts', () => {
  it('counts built-in vs connection vs MCP', () => {
    expect(kindCounts(SAMPLE_TOOLS)).toEqual({ builtin: 6, connection: 4, mcp: 2 })
  })
})

describe('filterTools', () => {
  it("returns everything for 'all' + empty query", () => {
    expect(filterTools(SAMPLE_TOOLS, 'all', '')).toHaveLength(SAMPLE_TOOLS.length)
  })
  it('narrows to a single category', () => {
    const comms = filterTools(SAMPLE_TOOLS, 'communication', '')
    expect(comms).toHaveLength(3)
    expect(comms.every((t) => t.category === 'communication')).toBe(true)
  })
  it('matches name / source / description, case-insensitively', () => {
    expect(filterTools(SAMPLE_TOOLS, 'all', 'STRIPE').map((t) => t.id)).toEqual(['tl8'])
    expect(filterTools(SAMPLE_TOOLS, 'all', 'gmail').map((t) => t.id)).toEqual(['tl4', 'tl5'])
  })
  it('intersects category + query', () => {
    expect(filterTools(SAMPLE_TOOLS, 'web', 'stripe')).toHaveLength(0)
    expect(filterTools(SAMPLE_TOOLS, 'payments', 'stripe').map((t) => t.id)).toEqual(['tl8'])
  })
  it('preserves order', () => {
    expect(filterTools(SAMPLE_TOOLS, 'all', '').map((t) => t.id)).toEqual(SAMPLE_TOOLS.map((t) => t.id))
  })
})

describe('enabledCount', () => {
  it('counts enabled tools', () => {
    expect(enabledCount(SAMPLE_TOOLS)).toBe(9)
  })
  it('is 0 when all disabled', () => {
    expect(enabledCount([mk({ enabled: false }), mk({ enabled: false })])).toBe(0)
  })
})

describe('callsTotal', () => {
  it('sums invocations across the catalog', () => {
    expect(callsTotal(SAMPLE_TOOLS)).toBe(669)
  })
  it('is 0 for an empty list', () => {
    expect(callsTotal([])).toBe(0)
  })
})

describe('applyToggles', () => {
  it('sets the enabled state of toggled tools and leaves the rest untouched', () => {
    const next = applyToggles(SAMPLE_TOOLS, { tl1: false, tl8: true })
    expect(next.find((t) => t.id === 'tl1')!.enabled).toBe(false)
    expect(next.find((t) => t.id === 'tl8')!.enabled).toBe(true)
    expect(next.find((t) => t.id === 'tl2')!.enabled).toBe(true) // untouched
    // net: was 9 enabled; disable 1 + enable 1 → still 9
    expect(enabledCount(next)).toBe(9)
  })
  it('disabling an enabled tool drops the enabled count', () => {
    expect(enabledCount(applyToggles(SAMPLE_TOOLS, { tl1: false }))).toBe(8)
  })
  it('is a no-op for an empty toggle map', () => {
    expect(applyToggles(SAMPLE_TOOLS, {})).toEqual(SAMPLE_TOOLS)
  })
})

describe('enabledProviderCount', () => {
  it('is null before the config loads / on error', () => {
    expect(enabledProviderCount(null)).toBeNull()
  })
  it('is 0 when the AI gateway is disabled', () => {
    expect(enabledProviderCount({ enabled: false } as AiGatewayInfo)).toBe(0)
  })
  it('counts the enabled providers', () => {
    expect(enabledProviderCount({ enabled: true, enabledProviders: ['anthropic', 'openai', 'google'], builtInModelIds: [], userModelsEnabled: true })).toBe(3)
    expect(enabledProviderCount({ enabled: true, enabledProviders: [], builtInModelIds: [], userModelsEnabled: true })).toBe(0)
  })
})
