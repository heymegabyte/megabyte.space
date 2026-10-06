import { describe, expect, it } from 'vitest'
import {
  CAPABILITIES,
  CAPABILITY_MATRIX,
  ROLES,
  ROLE_META,
  SAMPLE_MEMBERS,
  type Member,
  canRole,
  filterMembers,
  makeInvite,
  pendingCount,
  roleCapabilityCount,
  roleCounts,
  summarizeAccess,
} from './permissions'

/**
 * Permissions pure helpers — the derived logic behind the /permissions demo surface. Extracted +
 * unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: capability lookup,
 * counts, and invite parsing are deterministic + provable here; the live surface is covered by
 * verify-permissions.
 */

const mk = (role: Member['role'], name: string, email: string, status: Member['status'] = 'active'): Member => ({
  id: Math.random().toString(36).slice(2),
  name,
  email,
  role,
  lastActive: 't',
  status,
})

describe('canRole', () => {
  it('owner holds everything; viewer holds view only', () => {
    expect(canRole('billing', 'owner')).toBe(true)
    expect(canRole('delete', 'owner')).toBe(true)
    expect(canRole('view', 'viewer')).toBe(true)
    expect(canRole('edit', 'viewer')).toBe(false)
    expect(canRole('billing', 'admin')).toBe(false) // admin can't bill
  })
  it('is false for an unknown capability', () => {
    expect(canRole('nope', 'owner')).toBe(false)
  })
})

describe('roleCounts', () => {
  it('counts members by role', () => {
    const m = [mk('owner', 'a', 'a@x.com'), mk('admin', 'b', 'b@x.com'), mk('admin', 'c', 'c@x.com'), mk('viewer', 'd', 'd@x.com')]
    expect(roleCounts(m)).toEqual({ owner: 1, admin: 2, member: 0, viewer: 1 })
  })
})

describe('pendingCount', () => {
  it('counts invited (not-yet-active) members', () => {
    expect(pendingCount([mk('member', 'a', 'a@x.com', 'invited'), mk('member', 'b', 'b@x.com', 'active')])).toBe(1)
  })
  it('matches the sample (Sam Okafor is invited)', () => {
    expect(pendingCount(SAMPLE_MEMBERS)).toBe(1)
  })
})

describe('makeInvite', () => {
  it('builds a pending invite + derives a name from the local part', () => {
    const inv = makeInvite('jamie.rivera@acme.com', 'member', 'x')
    expect(inv).not.toBeNull()
    expect(inv!.status).toBe('invited')
    expect(inv!.role).toBe('member')
    expect(inv!.name).toBe('Jamie Rivera')
    expect(inv!.email).toBe('jamie.rivera@acme.com')
  })
  it('rejects invalid emails', () => {
    expect(makeInvite('nope', 'member', 'x')).toBeNull()
    expect(makeInvite('nope@localhost', 'member', 'x')).toBeNull() // no dotted domain
    expect(makeInvite('  ', 'viewer', 'x')).toBeNull()
  })
})

describe('filterMembers', () => {
  const m = [
    mk('owner', 'Brian Zalewski', 'brian@megabyte.space'),
    mk('admin', 'Ava Chen', 'ava@megabyte.space'),
    mk('member', 'Priya Natarajan', 'priya@acme.com'),
    mk('member', 'Tomás Ibarra', 'tomas@acme.com'),
  ]
  it("role 'all' + empty query returns everything, order preserved", () => {
    expect(filterMembers(m, 'all', '')).toHaveLength(4)
    expect(filterMembers(m, 'all', '')[0].name).toBe('Brian Zalewski')
  })
  it('filters by exact role', () => {
    expect(filterMembers(m, 'member', '')).toHaveLength(2)
    expect(filterMembers(m, 'owner', '').map((x) => x.name)).toEqual(['Brian Zalewski'])
  })
  it('query matches name + email case-insensitively', () => {
    expect(filterMembers(m, 'all', 'ACME')).toHaveLength(2)
    expect(filterMembers(m, 'all', 'ava').map((x) => x.name)).toEqual(['Ava Chen'])
  })
  it('combines role + query (AND)', () => {
    expect(filterMembers(m, 'member', 'priya')).toHaveLength(1)
    expect(filterMembers(m, 'owner', 'ava')).toHaveLength(0)
  })
})

describe('summarizeAccess (DEPTH live band — real whoami)', () => {
  it('loading before the whoami resolves', () => {
    expect(summarizeAccess(null, false)).toEqual({ headline: 'Loading…', sub: 'Checking your access', state: 'loading' })
  })
  it('unavailable when loaded but the RPC returned null', () => {
    expect(summarizeAccess(null, true).state).toBe('unavailable')
  })
  it('active shows the real display name + login id · Owner', () => {
    expect(summarizeAccess({ name: 'Brian Zalewski', id: 'brian@megabyte.space' }, true)).toEqual({
      headline: 'Brian Zalewski',
      sub: 'brian@megabyte.space · Owner',
      state: 'active',
    })
  })
  it('falls back to the login id as the headline when the display name is blank', () => {
    const s = summarizeAccess({ name: '   ', id: 'ba-e2e@megabyte.space' }, true)
    expect(s.headline).toBe('ba-e2e@megabyte.space')
    expect(s.sub).toBe('Owner') // id === headline → no redundant id prefix
    expect(s.state).toBe('active')
  })
  it('falls back to "You" when both name and id are blank', () => {
    expect(summarizeAccess({ name: '', id: '' }, true)).toEqual({ headline: 'You', sub: 'Owner', state: 'active' })
  })
})

describe('roleCapabilityCount (band capability tally — reuses the matrix)', () => {
  it('owner holds every capability', () => {
    expect(roleCapabilityCount('owner')).toBe(CAPABILITIES.length)
  })
  it('admin holds all but billing + delete', () => {
    expect(roleCapabilityCount('admin')).toBe(CAPABILITIES.length - 2)
  })
  it('member holds view + edit; viewer holds view only', () => {
    expect(roleCapabilityCount('member')).toBe(2)
    expect(roleCapabilityCount('viewer')).toBe(1)
  })
})

describe('metadata', () => {
  it('has a label + rank for every role', () => {
    expect(ROLES.map((r) => ROLE_META[r].rank)).toEqual([0, 1, 2, 3])
    for (const r of ROLES) expect(ROLE_META[r].label.length).toBeGreaterThan(0)
  })
  it('the capability matrix has a row for every listed capability + every role', () => {
    for (const c of CAPABILITIES) {
      expect(CAPABILITY_MATRIX[c.key]).toBeDefined()
      for (const r of ROLES) expect(typeof CAPABILITY_MATRIX[c.key][r]).toBe('boolean')
    }
  })
})
