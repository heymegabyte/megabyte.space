import { describe, expect, it } from 'vitest'
import {
  MODES,
  MODE_META,
  SAMPLE_WIDGETS,
  type TurnstileWidget,
  type WidgetMode,
  blockedCount,
  embedSnippet,
  filterWidgets,
  fleetSolveRate,
  formatCount,
  modeCounts,
  solveRate,
  summarizeTurnstileOwners,
  totalChallenges,
  totalSolved,
} from './turnstile'

/**
 * Turnstile pure helpers — the derived logic behind the /turnstile demo surface. Extracted + unit-tested
 * per the "pure-logic unit test beats mutable-account verify" lesson: count formatting, solve/blocked
 * rates, filtering and snippet composition are deterministic + provable here; the live surface is covered
 * by verify-a11y + verify-demo-surfaces.
 */

const mk = (mode: WidgetMode, name: string, opts: Partial<TurnstileWidget> = {}): TurnstileWidget => ({
  id: Math.random().toString(36).slice(2),
  name,
  sitekey: '0x4AAAAAAADEMO',
  mode,
  hostnames: ['example.com'],
  challenges: 0,
  solved: 0,
  created: 't',
  gadget: 'g',
  paused: false,
  ...opts,
})

describe('formatCount', () => {
  it('formats compact k/M', () => {
    expect(formatCount(999)).toBe('999')
    expect(formatCount(1000)).toBe('1.0k')
    expect(formatCount(48_210)).toBe('48.2k')
    expect(formatCount(90_410)).toBe('90.4k')
    expect(formatCount(161_200)).toBe('161k') // >=100 of a unit → rounded, no decimal
    expect(formatCount(1_200_000)).toBe('1.2M')
  })
})

describe('solveRate', () => {
  it('computes solved/challenges as a 1-decimal percent', () => {
    expect(solveRate({ challenges: 48_210, solved: 47_980 })).toBe(99.5)
    expect(solveRate({ challenges: 3_204, solved: 2_410 })).toBe(75.2)
    expect(solveRate({ challenges: 100, solved: 50 })).toBe(50)
  })
  it('is total — 0 challenges → 0 (never NaN)', () => {
    expect(solveRate({ challenges: 0, solved: 0 })).toBe(0)
  })
})

describe('blockedCount', () => {
  it('counts challenges that did not solve (non-negative)', () => {
    expect(blockedCount({ challenges: 48_210, solved: 47_980 })).toBe(230)
    expect(blockedCount({ challenges: 3_204, solved: 2_410 })).toBe(794)
    expect(blockedCount({ challenges: 10, solved: 20 })).toBe(0) // clamp
  })
})

describe('modeCounts', () => {
  it('counts widgets by mode', () => {
    const r = [mk('managed', 'a'), mk('managed', 'b'), mk('invisible', 'c'), mk('non-interactive', 'd')]
    expect(modeCounts(r)).toEqual({ managed: 2, 'non-interactive': 1, invisible: 1 })
  })
  it('matches the sample set (3 managed · 2 non-interactive · 1 invisible)', () => {
    expect(modeCounts(SAMPLE_WIDGETS)).toEqual({ managed: 3, 'non-interactive': 2, invisible: 1 })
  })
})

describe('totals + fleetSolveRate', () => {
  it('sums challenges + solved and computes a fleet-wide rate', () => {
    expect(totalChallenges(SAMPLE_WIDGETS)).toBe(161_200)
    expect(totalSolved(SAMPLE_WIDGETS)).toBe(158_847)
    expect(fleetSolveRate(SAMPLE_WIDGETS)).toBe(98.5)
  })
  it('fleet rate is 0 on an empty set (never NaN)', () => {
    expect(fleetSolveRate([])).toBe(0)
  })
})

describe('filterWidgets', () => {
  const r = [
    mk('managed', 'contact', { hostnames: ['acme.com'], gadget: 'Lead Scorer', sitekey: '0xAAA' }),
    mk('invisible', 'newsletter', { hostnames: ['acme.com'], gadget: 'Automations', sitekey: '0xBBB' }),
    mk('non-interactive', 'checkout', { hostnames: ['shop.acme.com'], gadget: 'Billing', sitekey: '0xCCC' }),
    mk('managed', 'comments', { hostnames: ['blog.acme.com'], gadget: 'Docs Agent', sitekey: '0xDDD' }),
  ]
  it("mode 'all' + empty query returns everything, order preserved", () => {
    expect(filterWidgets(r, 'all', '')).toHaveLength(4)
    expect(filterWidgets(r, 'all', '')[0].name).toBe('contact')
  })
  it('filters by exact mode', () => {
    expect(filterWidgets(r, 'managed', '')).toHaveLength(2)
    expect(filterWidgets(r, 'invisible', '').map((x) => x.name)).toEqual(['newsletter'])
  })
  it('query matches name + hostname + gadget + sitekey case-insensitively', () => {
    expect(filterWidgets(r, 'all', 'SHOP')).toHaveLength(1)
    expect(filterWidgets(r, 'all', 'blog').map((x) => x.name)).toEqual(['comments'])
    expect(filterWidgets(r, 'all', '0xbbb').map((x) => x.name)).toEqual(['newsletter'])
  })
  it('combines mode + query (AND)', () => {
    expect(filterWidgets(r, 'managed', 'comments')).toHaveLength(1)
    expect(filterWidgets(r, 'invisible', 'checkout')).toHaveLength(0)
  })
})

describe('embedSnippet (the real drop-in Turnstile snippet — useful even on a sample sitekey)', () => {
  it('includes the api.js script + a cf-turnstile div carrying the sitekey', () => {
    const s = embedSnippet('0x4AAAAAAADEMOsitekeyA1')
    expect(s).toContain('challenges.cloudflare.com/turnstile/v0/api.js')
    expect(s).toContain('class="cf-turnstile"')
    expect(s).toContain('data-sitekey="0x4AAAAAAADEMOsitekeyA1"')
  })
})

describe('metadata + sample data', () => {
  it('has a bg-kumo dot + label for every mode', () => {
    for (const m of MODES) {
      expect(MODE_META[m].dot).toMatch(/^bg-kumo-/)
      expect(MODE_META[m].label.length).toBeGreaterThan(0)
    }
  })
  it('the sample set covers every mode (no dead filter) + solved never exceeds challenges', () => {
    const c = modeCounts(SAMPLE_WIDGETS)
    for (const m of MODES) expect(c[m]).toBeGreaterThan(0)
    for (const w of SAMPLE_WIDGETS) expect(w.solved).toBeLessThanOrEqual(w.challenges)
  })
})

describe('summarizeTurnstileOwners (DEPTH — the live "workspaces protected by Turnstile" band off listWorkspaces)', () => {
  it('reads "loading" before the RPC resolves (never a misleading 0)', () => {
    const s = summarizeTurnstileOwners(null, false)
    expect(s.state).toBe('loading')
    expect(s.headline).toMatch(/checking/i)
  })
  it('reads "unavailable" when the RPC failed (null after load) — not "0 workspaces"', () => {
    const s = summarizeTurnstileOwners(null, true)
    expect(s.state).toBe('unavailable')
    expect(s.headline).toMatch(/unavailable/i)
  })
  it('reads "empty" when the account has no gadgets yet', () => {
    const s = summarizeTurnstileOwners([], true)
    expect(s.state).toBe('empty')
    expect(s.headline).toMatch(/no workspaces/i)
  })
  it('singular noun for exactly one gadget (the ba-e2e account case)', () => {
    const s = summarizeTurnstileOwners([{ title: 'lead-scorer' }], true)
    expect(s.state).toBe('running')
    expect(s.headline).toBe('1 workspace protected by Turnstile')
    expect(s.sub).toBe('lead-scorer')
  })
  it('plural noun + " · "-joined names for several gadgets', () => {
    const s = summarizeTurnstileOwners([{ title: 'a' }, { title: 'b' }, { title: 'c' }], true)
    expect(s.headline).toBe('3 workspaces protected by Turnstile')
    expect(s.sub).toBe('a · b · c')
  })
  it('shows at most 4 names then "+N more"', () => {
    const s = summarizeTurnstileOwners(
      [{ title: 'a' }, { title: 'b' }, { title: 'c' }, { title: 'd' }, { title: 'e' }, { title: 'f' }], true,
    )
    expect(s.headline).toBe('6 workspaces protected by Turnstile')
    expect(s.sub).toBe('a · b · c · d +2 more')
  })
  it('falls back to a generic sub when every title is blank', () => {
    const s = summarizeTurnstileOwners([{ title: '' }, { title: '' }], true)
    expect(s.state).toBe('running')
    expect(s.sub).toBe('Your workspaces, each able to challenge bots')
  })
})
