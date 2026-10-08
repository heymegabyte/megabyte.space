import { describe, expect, it } from 'vitest'
import {
  SAMPLE_SECRETS,
  SCOPES,
  SCOPE_LABEL,
  type SecretEntry,
  filterSecrets,
  isStale,
  makeSecret,
  maskValue,
  pendingRotationCount,
  scopeCounts,
  secretAccent,
  staleCount,
} from './secrets'

/**
 * Secrets pure helpers — the derived logic behind the /secrets demo surface. Extracted + unit-tested
 * per the "pure-logic unit test beats mutable-account verify" lesson: masking, staleness, filtering
 * and counts are deterministic + provable here; the live surface is covered by verify-secrets.
 */

const mk = (scope: SecretEntry['scope'], name: string, daysAgo = 1, usedBy: string[] = []): SecretEntry => ({
  id: Math.random().toString(36).slice(2),
  name,
  masked: '••••0000',
  scope,
  updatedAgo: 't',
  daysAgo,
  usedBy,
})

describe('maskValue', () => {
  it('shows only a 4-char suffix behind dots', () => {
    expect(maskValue('sk-live-abcd4821')).toBe('••••4821')
  })
  it('fully masks short values + trims', () => {
    expect(maskValue('abc')).toBe('••••')
    expect(maskValue('  ')).toBe('')
  })
  it('never returns the full value', () => {
    const v = 'super-secret-token-value'
    expect(maskValue(v)).not.toContain('super')
  })
})

describe('isStale / staleCount', () => {
  it('is stale only past the policy window (90d)', () => {
    expect(isStale(12)).toBe(false)
    expect(isStale(90)).toBe(false)
    expect(isStale(91)).toBe(true)
  })
  it('counts the stale sample secrets (STRIPE 114d + CLEARBIT 140d)', () => {
    expect(staleCount(SAMPLE_SECRETS)).toBe(2)
  })
})

describe('pendingRotationCount', () => {
  // SAMPLE_SECRETS has exactly 2 stale ids: s3 STRIPE (114d) + s5 CLEARBIT (140d).
  it('equals staleCount when nothing has been rotated', () => {
    expect(pendingRotationCount(SAMPLE_SECRETS, {})).toBe(staleCount(SAMPLE_SECRETS))
    expect(pendingRotationCount(SAMPLE_SECRETS, {})).toBe(2)
  })
  it('decrements when a STALE secret is rotated', () => {
    expect(pendingRotationCount(SAMPLE_SECRETS, { s3: true })).toBe(1)
  })
  it('does NOT decrement when a NON-stale secret is rotated (the stat-lie bug)', () => {
    // s4 RESEND is 3d old — rotating it must not lower "Needs rotation".
    expect(pendingRotationCount(SAMPLE_SECRETS, { s4: true })).toBe(2)
  })
  it('floors at 0 once every stale secret is rotated', () => {
    expect(pendingRotationCount(SAMPLE_SECRETS, { s3: true, s5: true })).toBe(0)
  })
  it('ignores rotated ids that no longer exist', () => {
    expect(pendingRotationCount(SAMPLE_SECRETS, { ghost: true })).toBe(2)
  })
})

describe('secretAccent (surfaceAccent row-border)', () => {
  // The left-border that lifts a secret WANTING rotation out of the list — keyed on the SAME
  // `isStale(daysAgo) && !rotated` test as pendingRotationCount + the "Needs rotation" badge, so the
  // border, the badge and the stat can never disagree. 'warning' (rotation is a caution, nothing is
  // broken), never 'danger'. GRAPHICAL only (AA both themes).
  it('warns a stale, un-rotated secret', () => {
    const s = mk('account', 'STRIPE_SECRET_KEY', 114)
    expect(secretAccent(s, {})).toBe('warning')
  })
  it('a fresh secret is quiet (none)', () => {
    expect(secretAccent(mk('account', 'ANTHROPIC_API_KEY', 12), {})).toBe('none')
  })
  it('rotating a stale secret clears its accent (border + badge + stat agree)', () => {
    const s = mk('account', 'STRIPE_SECRET_KEY', 114)
    expect(secretAccent(s, { [s.id]: true })).toBe('none')
  })
  it('exactly at the policy window is NOT stale (> not >=)', () => {
    expect(secretAccent(mk('workspace', 'K', 90), {})).toBe('none')
    expect(secretAccent(mk('workspace', 'K', 91), {})).toBe('warning')
  })
  it('agrees with pendingRotationCount across the sample (every warning row ↔ one pending unit)', () => {
    const warnRows = SAMPLE_SECRETS.filter((s) => secretAccent(s, {}) === 'warning').length
    expect(warnRows).toBe(pendingRotationCount(SAMPLE_SECRETS, {}))
  })
})

describe('scopeCounts', () => {
  it('counts by scope', () => {
    const s = [mk('account', 'A'), mk('account', 'B'), mk('workspace', 'C')]
    expect(scopeCounts(s)).toEqual({ workspace: 1, account: 2 })
  })
})

describe('filterSecrets', () => {
  const s = [
    mk('account', 'ANTHROPIC_API_KEY', 12, ['Lead Scorer']),
    mk('workspace', 'RESEND_API_KEY', 3, ['Inbox Agent']),
    mk('account', 'STRIPE_SECRET_KEY', 114, ['Billing']),
  ]
  it("scope 'all' + empty query returns everything, order preserved", () => {
    expect(filterSecrets(s, 'all', '')).toHaveLength(3)
    expect(filterSecrets(s, 'all', '')[0].name).toBe('ANTHROPIC_API_KEY')
  })
  it('filters by exact scope', () => {
    expect(filterSecrets(s, 'account', '')).toHaveLength(2)
    expect(filterSecrets(s, 'workspace', '').map((x) => x.name)).toEqual(['RESEND_API_KEY'])
  })
  it('query matches name + usedBy case-insensitively', () => {
    expect(filterSecrets(s, 'all', 'stripe')).toHaveLength(1)
    expect(filterSecrets(s, 'all', 'inbox').map((x) => x.name)).toEqual(['RESEND_API_KEY'])
  })
  it('combines scope + query (AND)', () => {
    expect(filterSecrets(s, 'account', 'anthropic')).toHaveLength(1)
    expect(filterSecrets(s, 'workspace', 'stripe')).toHaveLength(0)
  })
})

describe('makeSecret', () => {
  it('normalizes the name to ENV_STYLE + masks the value', () => {
    const made = makeSecret('my api key', 'sk-live-9999', 'x')
    expect(made).not.toBeNull()
    expect(made!.name).toBe('MY_API_KEY')
    expect(made!.masked).toBe('••••9999')
    expect(made!.scope).toBe('workspace')
  })
  it('rejects empty name or empty value', () => {
    expect(makeSecret('', 'v', 'x')).toBeNull()
    expect(makeSecret('NAME', '   ', 'x')).toBeNull()
  })
})

describe('metadata', () => {
  it('has a label for every scope', () => {
    for (const s of SCOPES) expect(SCOPE_LABEL[s].length).toBeGreaterThan(0)
  })
  it('SAMPLE_SECRETS covers both scopes + has a stale one', () => {
    const c = scopeCounts(SAMPLE_SECRETS)
    for (const s of SCOPES) expect(c[s]).toBeGreaterThan(0)
    expect(staleCount(SAMPLE_SECRETS)).toBeGreaterThan(0)
  })
})
