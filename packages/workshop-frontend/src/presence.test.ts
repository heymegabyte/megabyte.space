import { describe, expect, it } from 'vitest'
import {
  SAMPLE_PRESENCE,
  KINDS,
  type PresenceEntry,
  activeCount,
  agentsRunning,
  applyStatus,
  filterPresence,
  kindCounts,
  summarizePresence,
} from './presence'

/**
 * Presence pure helpers — the derived logic behind the live "active now" manifest demo. Extracted +
 * unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: counts, filtering and
 * the self-status toggle are deterministic + provable here; the live surface is covered by verify-presence.
 */

const mk = (over: Partial<PresenceEntry>): PresenceEntry => ({
  id: 'x',
  name: 'n',
  kind: 'person',
  status: 'active',
  context: 'c',
  lastActive: 'now',
  ...over,
})

describe('kindCounts', () => {
  it('counts every entry by kind and zero-fills the rest', () => {
    expect(kindCounts(SAMPLE_PRESENCE)).toEqual({ person: 3, agent: 3, session: 2, device: 2 })
  })
  it('zero-fills every kind for an empty list', () => {
    const c = kindCounts([])
    for (const k of KINDS) expect(c[k]).toBe(0)
  })
})

describe('activeCount', () => {
  it('counts active OR running entries', () => {
    // You + Ava (active) + Lead Scorer + Churn + Browser + Sandbox (running) + MacBook (active) = 7
    expect(activeCount(SAMPLE_PRESENCE)).toBe(7)
  })
  it('excludes idle + away', () => {
    expect(activeCount([mk({ status: 'idle' }), mk({ status: 'away' })])).toBe(0)
    expect(activeCount([mk({ status: 'active' }), mk({ status: 'running' }), mk({ status: 'away' })])).toBe(2)
  })
})

describe('agentsRunning', () => {
  it('counts only running agents', () => {
    expect(agentsRunning(SAMPLE_PRESENCE)).toBe(2)
  })
  it('ignores running non-agents and idle agents', () => {
    expect(agentsRunning([mk({ kind: 'session', status: 'running' }), mk({ kind: 'agent', status: 'idle' })])).toBe(0)
  })
})

describe('filterPresence', () => {
  it("returns everything for 'all' + empty query", () => {
    expect(filterPresence(SAMPLE_PRESENCE, 'all', '')).toHaveLength(SAMPLE_PRESENCE.length)
  })
  it('narrows to a single kind', () => {
    const agents = filterPresence(SAMPLE_PRESENCE, 'agent', '')
    expect(agents).toHaveLength(3)
    expect(agents.every((e) => e.kind === 'agent')).toBe(true)
  })
  it('matches name / context, case-insensitively', () => {
    expect(filterPresence(SAMPLE_PRESENCE, 'all', 'SCRAPING').map((e) => e.id)).toEqual(['s1'])
    expect(filterPresence(SAMPLE_PRESENCE, 'all', 'ava').map((e) => e.id)).toEqual(['p2'])
  })
  it('intersects kind + query', () => {
    expect(filterPresence(SAMPLE_PRESENCE, 'agent', 'scraping')).toHaveLength(0)
    expect(filterPresence(SAMPLE_PRESENCE, 'session', 'scraping').map((e) => e.id)).toEqual(['s1'])
  })
  it('preserves order', () => {
    expect(filterPresence(SAMPLE_PRESENCE, 'all', '').map((e) => e.id)).toEqual(SAMPLE_PRESENCE.map((e) => e.id))
  })
})

describe('applyStatus', () => {
  it('flips your own status and leaves the rest untouched', () => {
    const next = applyStatus(SAMPLE_PRESENCE, 'you', 'away')
    expect(next.find((e) => e.id === 'you')!.status).toBe('away')
    expect(next.find((e) => e.id === 'p2')!.status).toBe('active') // untouched
    // active count drops by 1 (7 → 6) once you go away
    expect(activeCount(next)).toBe(6)
  })
  it('can set you back to active', () => {
    const away = applyStatus(SAMPLE_PRESENCE, 'you', 'away')
    const back = applyStatus(away, 'you', 'active')
    expect(back.find((e) => e.id === 'you')!.status).toBe('active')
    expect(activeCount(back)).toBe(7)
  })
  it('is a no-op when the id is absent', () => {
    expect(applyStatus(SAMPLE_PRESENCE, 'nope', 'away')).toEqual(SAMPLE_PRESENCE)
  })
})

describe('summarizePresence (the live DEPTH band)', () => {
  it('is loading before whoami resolves', () => {
    expect(summarizePresence(null, false)).toEqual({ headline: 'Loading…', sub: 'Checking your session', state: 'loading' })
  })
  it('is unavailable when whoami failed (null, loaded)', () => {
    expect(summarizePresence(null, true).state).toBe('unavailable')
  })
  it('shows the real user name as active now', () => {
    const s = summarizePresence({ name: 'Brian Z' }, true)
    expect(s.state).toBe('active')
    expect(s.headline).toBe('Brian Z')
    expect(s.sub).toBe('Active now · this session')
  })
  it('falls back to "You" for a blank name', () => {
    expect(summarizePresence({ name: '  ' }, true).headline).toBe('You')
  })
})
