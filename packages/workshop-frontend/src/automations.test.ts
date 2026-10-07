import { describe, expect, it } from 'vitest'
import {
  EXAMPLE_AUTOMATIONS,
  SCHEDULES,
  buildAutomation,
  summarizeAutomationVendors,
  type AutomationVendorLike,
} from './automations'

/**
 * Automations pure helpers — the derived logic behind the composer + the live-integrations DEPTH band.
 * Extracted + unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: building an
 * automation + summarizing the real vendor list are deterministic + provable here; the live surface is
 * covered by verify-automations.mjs.
 */

const mk = (displayName: string, unavailable = false): AutomationVendorLike => ({ displayName, unavailable })

describe('buildAutomation', () => {
  it('builds an active automation from a name + schedule, trimming the name', () => {
    expect(buildAutomation('  Post weekly update  ', 'Every day')).toEqual({
      name: 'Post weekly update',
      trigger: 'Every day',
      next: 'in 1h',
      status: 'Active',
    })
  })
  it('uses the chosen schedule as the trigger', () => {
    expect(buildAutomation('x', SCHEDULES[2]).trigger).toBe('On a webhook')
  })
})

describe('summarizeAutomationVendors (the live DEPTH band)', () => {
  it('is loading before the RPC resolves', () => {
    expect(summarizeAutomationVendors(null, false)).toMatchObject({ state: 'loading', headline: 'Loading…' })
  })
  it('is unavailable when the RPC failed (null, loaded)', () => {
    expect(summarizeAutomationVendors(null, true).state).toBe('unavailable')
  })
  it('is empty when no integrations are connectable', () => {
    expect(summarizeAutomationVendors([], true)).toMatchObject({ state: 'empty', names: [] })
  })
  it('counts usable integrations and lists up to 4 names', () => {
    const s = summarizeAutomationVendors([mk('GitHub'), mk('Stripe'), mk('Slack')], true)
    expect(s.state).toBe('ready')
    expect(s.headline).toBe('3 integrations available')
    expect(s.sub).toBe('GitHub · Stripe · Slack')
    expect(s.names).toEqual(['GitHub', 'Stripe', 'Slack'])
  })
  it('shows "+N more" past four names', () => {
    const s = summarizeAutomationVendors(['A', 'B', 'C', 'D', 'E', 'F'].map((n) => mk(n)), true)
    expect(s.headline).toBe('6 integrations available')
    expect(s.sub).toBe('A · B · C · D · +2 more')
    expect(s.names).toHaveLength(4)
  })
  it('excludes unavailable (unqueryable) vendors from the count + names', () => {
    const s = summarizeAutomationVendors([mk('GitHub'), mk('Broken', true), mk('Stripe')], true)
    expect(s.headline).toBe('2 integrations available')
    expect(s.sub).toBe('GitHub · Stripe')
  })
  it('singularizes a single integration', () => {
    expect(summarizeAutomationVendors([mk('GitHub')], true).headline).toBe('1 integration available')
  })
  it('falls back to a generic sub when names are blank', () => {
    const s = summarizeAutomationVendors([mk('  ')], true)
    expect(s.state).toBe('ready')
    expect(s.headline).toBe('1 integration available')
    expect(s.sub).toBe('Ready to wire into your automations')
  })
})

describe('EXAMPLE_AUTOMATIONS', () => {
  it('ships 3 honest sample automations incl. a paused one', () => {
    expect(EXAMPLE_AUTOMATIONS).toHaveLength(3)
    expect(EXAMPLE_AUTOMATIONS.some((a) => a.status === 'Paused')).toBe(true)
  })
})
