import { describe, expect, it } from 'vitest'
import {
  SAMPLE_RELEASES,
  STATUS_META,
  type Release,
  canPromote,
  canRollback,
  currentLive,
  releaseStats,
  summarizeReleaseGadgets,
} from './releases'

/**
 * Releases pure helpers — the derived logic behind the /releases demo surface. Extracted + unit-tested
 * per the "pure-logic unit test beats mutable-account verify" lesson: stats, current-live resolution,
 * and the rollback/promote guards are deterministic + provable here; the live surface is covered by
 * verify-releases.
 */

const mk = (id: string, status: Release['status'], env: Release['env'] = 'production'): Release => ({
  id, version: id, gadget: 'g', status, env, author: 'You', time: '1m', summary: 's', durationSec: 10, changes: [],
})

describe('currentLive', () => {
  it('finds the live production release', () => {
    const rel = [mk('a', 'superseded'), mk('b', 'live'), mk('c', 'live', 'preview')]
    expect(currentLive(rel)?.id).toBe('b')
  })
  it('returns undefined when nothing is live in production', () => {
    expect(currentLive([mk('a', 'superseded'), mk('b', 'live', 'preview')])).toBeUndefined()
  })
})

describe('releaseStats', () => {
  it('counts live/failed and computes success rate over FINISHED releases', () => {
    // 2 live, 1 superseded, 1 rolled-back (all good), 1 failed, 1 building (excluded from finished)
    const rel = [mk('a', 'live'), mk('b', 'live'), mk('c', 'superseded'), mk('d', 'rolled-back'), mk('e', 'failed'), mk('f', 'building')]
    const s = releaseStats(rel)
    expect(s.total).toBe(6)
    expect(s.live).toBe(2)
    expect(s.failed).toBe(1)
    // finished = 5 (exclude building); good = 4 (live+live+superseded+rolled-back) → 80%
    expect(s.successRate).toBe(80)
  })
  it('is 0% success with no finished releases', () => {
    expect(releaseStats([mk('a', 'building')]).successRate).toBe(0)
  })
  it('matches the sample data (2 live, 1 failed)', () => {
    const s = releaseStats(SAMPLE_RELEASES)
    expect(s.live).toBe(2)
    expect(s.failed).toBe(1)
    expect(s.total).toBe(6)
  })
})

describe('rollback / promote guards', () => {
  it('allows rollback only on a superseded/rolled-back PRODUCTION release', () => {
    expect(canRollback(mk('a', 'superseded'))).toBe(true)
    expect(canRollback(mk('b', 'rolled-back'))).toBe(true)
    expect(canRollback(mk('c', 'live'))).toBe(false)
    expect(canRollback(mk('d', 'superseded', 'preview'))).toBe(false)
  })
  it('allows promote only on a non-terminal-bad PREVIEW build', () => {
    expect(canPromote(mk('a', 'live', 'preview'))).toBe(true)
    expect(canPromote(mk('b', 'superseded', 'preview'))).toBe(true)
    expect(canPromote(mk('c', 'building', 'preview'))).toBe(false)
    expect(canPromote(mk('d', 'failed', 'preview'))).toBe(false)
    expect(canPromote(mk('e', 'live'))).toBe(false)
  })
})

describe('metadata', () => {
  it('every status has a label + a bg-kumo dot', () => {
    for (const m of Object.values(STATUS_META)) {
      expect(m.label).toBeTruthy()
      expect(m.dot).toMatch(/^bg-kumo-/)
    }
  })
})

describe('summarizeReleaseGadgets (DEPTH — the live "your deployments" band off listWorkspaces)', () => {
  it('loading before the gadgets resolve', () => {
    const s = summarizeReleaseGadgets(null, false)
    expect(s.state).toBe('loading')
    expect(s.headline).toMatch(/checking/i)
  })
  it('unavailable when the RPC fails (null + loaded)', () => {
    const s = summarizeReleaseGadgets(null, true)
    expect(s.state).toBe('unavailable')
    expect(s.headline).toMatch(/unavailable/i)
  })
  it('empty when no gadgets are deployed', () => {
    const s = summarizeReleaseGadgets([], true)
    expect(s.state).toBe('empty')
    expect(s.headline).toMatch(/nothing deployed/i)
  })
  it('counts deployed gadgets + lists up to 4 names, with a +N more overflow', () => {
    const s = summarizeReleaseGadgets(
      [{ title: 'A' }, { title: 'B' }, { title: 'C' }, { title: 'D' }, { title: 'E' }],
      true,
    )
    expect(s.state).toBe('deployed')
    expect(s.headline).toBe('5 gadgets deployed')
    expect(s.sub).toBe('A · B · C · D +1 more')
  })
  it('uses the singular noun for a single gadget + no overflow', () => {
    const s = summarizeReleaseGadgets([{ title: 'Solo' }], true)
    expect(s.headline).toBe('1 gadget deployed')
    expect(s.sub).toBe('Solo')
  })
  it('falls back to a generic sub when every title is blank', () => {
    const s = summarizeReleaseGadgets([{ title: '' }], true)
    expect(s.state).toBe('deployed')
    expect(s.headline).toBe('1 gadget deployed')
    expect(s.sub).toMatch(/versioned/i)
  })
})
