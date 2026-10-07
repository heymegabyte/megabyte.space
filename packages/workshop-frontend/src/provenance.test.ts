import { describe, expect, it } from 'vitest'
import {
  ACTIONS,
  ACTION_META,
  SAMPLE_AUDIT,
  type AuditEntry,
  type GadgetLike,
  actionCounts,
  filterAudit,
  summarizeProvenanceSubjects,
  uniqueActors,
} from './provenance'

/**
 * Provenance pure helpers — the derived logic behind the /provenance demo surface. Extracted +
 * unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: action counts,
 * unique actors, and filtering are deterministic + provable here; the live surface is covered by
 * verify-provenance.
 */

const mk = (actor: string, action: AuditEntry['action'], target: string, extra: Partial<AuditEntry> = {}): AuditEntry => ({
  id: Math.random().toString(36).slice(2),
  actor,
  action,
  target,
  ts: '00:00',
  day: 'Today',
  ...extra,
})

describe('actionCounts', () => {
  it('counts entries by action', () => {
    const e = [mk('a', 'created', 'x'), mk('b', 'created', 'y'), mk('c', 'deployed', 'z'), mk('d', 'deleted', 'w')]
    expect(actionCounts(e)).toEqual({ created: 2, updated: 0, deleted: 1, deployed: 1, access: 0 })
  })
})

describe('uniqueActors', () => {
  it('counts distinct actors', () => {
    expect(uniqueActors([mk('Ava', 'updated', 'x'), mk('Ava', 'deployed', 'y'), mk('Brian', 'deleted', 'z')])).toBe(2)
  })
  it('matches the sample (Brian, Ava, Marcus, Priya, System)', () => {
    expect(uniqueActors(SAMPLE_AUDIT)).toBe(5)
  })
})

describe('filterAudit', () => {
  const e = [
    mk('Brian Zalewski', 'access', 'dana@contractor.io', { before: 'viewer', after: 'member' }),
    mk('Ava Chen', 'deployed', 'lead-scorer', { before: 'v22', after: 'v23' }),
    mk('Ava Chen', 'updated', 'feature flag: beta_editor', { before: 'off', after: 'on' }),
    mk('Brian Zalewski', 'deleted', 'gadget: old-scraper'),
  ]
  it("action 'all' + empty query returns everything, order preserved", () => {
    expect(filterAudit(e, 'all', '')).toHaveLength(4)
    expect(filterAudit(e, 'all', '')[0].actor).toBe('Brian Zalewski')
  })
  it('filters by exact action', () => {
    expect(filterAudit(e, 'deployed', '')).toHaveLength(1)
    expect(filterAudit(e, 'updated', '').map((x) => x.target)).toEqual(['feature flag: beta_editor'])
  })
  it('query matches actor + target + before/after case-insensitively', () => {
    expect(filterAudit(e, 'all', 'AVA')).toHaveLength(2)
    expect(filterAudit(e, 'all', 'beta_editor')).toHaveLength(1)
    expect(filterAudit(e, 'all', 'viewer')).toHaveLength(1) // matches the before-value
  })
  it('combines action + query (AND)', () => {
    expect(filterAudit(e, 'deployed', 'lead')).toHaveLength(1)
    expect(filterAudit(e, 'deleted', 'ava')).toHaveLength(0)
  })
})

describe('summarizeProvenanceSubjects (DEPTH live band)', () => {
  const g = (title: string): GadgetLike => ({ title })

  it('loading: not yet resolved → never a misleading count', () => {
    const s = summarizeProvenanceSubjects(null, false)
    expect(s.state).toBe('loading')
    expect(s.headline).toMatch(/checking/i)
  })
  it('unavailable: null after load (RPC failed) → never a misleading "0"', () => {
    const s = summarizeProvenanceSubjects(null, true)
    expect(s.state).toBe('unavailable')
    expect(s.headline).not.toMatch(/\b0\b/)
  })
  it('empty: loaded, no gadgets → honest empty state', () => {
    const s = summarizeProvenanceSubjects([], true)
    expect(s.state).toBe('empty')
    expect(s.headline).toMatch(/nothing tracked|no /i)
  })
  it('tracked (singular): one gadget → "1 workspace tracked"', () => {
    const s = summarizeProvenanceSubjects([g('lead-scorer')], true)
    expect(s.state).toBe('tracked')
    expect(s.headline).toBe('1 workspace tracked')
    expect(s.sub).toContain('lead-scorer')
  })
  it('tracked (plural): N gadgets → "N workspaces tracked" + names', () => {
    const s = summarizeProvenanceSubjects([g('a'), g('b'), g('c')], true)
    expect(s.headline).toBe('3 workspaces tracked')
    expect(s.sub).toBe('a · b · c')
  })
  it('truncates to the first 4 names + "+N more"', () => {
    const s = summarizeProvenanceSubjects(['a', 'b', 'c', 'd', 'e', 'f'].map(g), true)
    expect(s.headline).toBe('6 workspaces tracked')
    expect(s.sub).toBe('a · b · c · d +2 more')
  })
  it('drops falsy titles from the name sub', () => {
    const s = summarizeProvenanceSubjects([g('a'), g(''), g('b')], true)
    expect(s.sub).toBe('a · b')
  })
})

describe('metadata', () => {
  it('has a bg-kumo dot + label for every action', () => {
    for (const a of ACTIONS) {
      expect(ACTION_META[a].dot).toMatch(/^bg-kumo-/)
      expect(ACTION_META[a].label.length).toBeGreaterThan(0)
    }
  })
  it('SAMPLE_AUDIT spans multiple actions + has before→after diffs', () => {
    const c = actionCounts(SAMPLE_AUDIT)
    const nonZero = ACTIONS.filter((a) => c[a] > 0)
    expect(nonZero.length).toBeGreaterThanOrEqual(4)
    expect(SAMPLE_AUDIT.some((e) => e.before && e.after)).toBe(true)
  })
})
