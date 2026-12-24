import { describe, it, expect } from 'vitest'
import {
  NATIVE_SIDEBAR_PATHS,
  isNativeSidebarPath,
  isNativePaletteCommand,
} from './nativeRoutes'

// Every custom top-level nav path in the sidebar (routes added 2026-10-03+). Native mode MUST hide
// all of these; none may ever leak into the native allow-set.
const CUSTOM_SIDEBAR_PATHS = [
  '/pulse', '/goals', '/automations', '/agents', '/research', '/activity', '/approvals', '/tasks',
  '/presence', '/analytics', '/customers', '/forms', '/inbox', '/booking', '/social', '/search',
  '/browser-runs', '/experiments', '/gadgets', '/database', '/artifacts', '/releases', '/billing',
  '/budgets', '/audit', '/logs', '/domains', '/queues', '/secrets', '/storage', '/images', '/stream',
  '/turnstile', '/hyperdrive', '/compute', '/sandboxes', '/environments', '/metrics',
  '/analytics-engine', '/permissions', '/provenance', '/workflows', '/ai-gateway', '/vectorize',
  '/autorag', '/durable-objects', '/realtime', '/email', '/notifications', '/knowledge', '/sources',
  '/tools', '/mcp', '/skills', '/models',
]

describe('isNativeSidebarPath', () => {
  it('accepts every native Cloudflare OS sidebar path', () => {
    for (const p of NATIVE_SIDEBAR_PATHS) expect(isNativeSidebarPath(p)).toBe(true)
  })

  it('accepts Home, Workspaces, Blueprints, Explore, Context, and the dynamic gatekeeper apps', () => {
    for (const p of ['/', '/workspaces', '/outputs', '/blueprints', '/explore', '/context', '/gatekeepers/$appId']) {
      expect(isNativeSidebarPath(p)).toBe(true)
    }
  })

  it('rejects EVERY custom preview page (none leaked into the native set)', () => {
    for (const p of CUSTOM_SIDEBAR_PATHS) expect(isNativeSidebarPath(p)).toBe(false)
  })

  it('rejects unknown / empty paths', () => {
    expect(isNativeSidebarPath('')).toBe(false)
    expect(isNativeSidebarPath('/does-not-exist')).toBe(false)
  })
})

describe('isNativePaletteCommand', () => {
  it('keeps native nav destinations + global actions', () => {
    for (const id of [
      'nav-new', 'nav-workspaces', 'nav-outputs', 'nav-blueprints', 'nav-explore', 'nav-context',
      'nav-connections', 'nav-providers', 'nav-gatekeepers', 'nav-profile', 'action-theme', 'action-signout',
    ]) {
      expect(isNativePaletteCommand(id)).toBe(true)
    }
  })

  it('keeps dynamic native data commands by prefix (formats / workspaces / blueprints)', () => {
    expect(isNativePaletteCommand('format-abc123')).toBe(true)
    expect(isNativePaletteCommand('ws-xyz')).toBe(true)
    expect(isNativePaletteCommand('bp-9')).toBe(true)
  })

  it('drops every custom nav destination', () => {
    for (const p of CUSTOM_SIDEBAR_PATHS) {
      // command ids are `nav-<slug>`; a few labels differ from the path but the id tracks the slug.
      const id = `nav-${p.slice(1)}`
      expect(isNativePaletteCommand(id)).toBe(false)
    }
  })
})
