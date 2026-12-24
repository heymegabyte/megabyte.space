import { describe, expect, it } from 'vitest'
import {
  CATEGORIES,
  SAMPLE_SKILLS,
  type AgentSkill,
  type SkillInvocation,
  applyToggle,
  avgSuccessRate,
  categoryCounts,
  enabledCount,
  filterSkills,
  fmtCount,
  invocationOutcomeCounts,
  totalInvocations,
} from './skills'

/**
 * Agent Skills pure helpers — the derived logic behind the skill-registry demo. Extracted + unit-tested per
 * the "pure-logic unit test beats mutable-account verify" lesson: the counts, filtering, the averages and
 * the enable/disable toggle are deterministic + provable here; the live surface is covered by verify-skills.
 */

const mk = (over: Partial<AgentSkill>): AgentSkill => ({
  id: 'x',
  name: 'Test skill',
  description: 'does a thing',
  category: 'ops',
  invocations: 10,
  successRate: 90,
  agents: 1,
  lastUsed: 'just now',
  enabled: true,
  definition: 'does the thing, in detail',
  recentInvocations: [],
  ...over,
})

const enabled = (skills: AgentSkill[]) => skills.filter((s) => s.enabled).length

describe('categoryCounts', () => {
  it('counts every skill by category', () => {
    expect(categoryCounts(SAMPLE_SKILLS)).toEqual({ research: 1, writing: 3, sales: 2, support: 1, ops: 1 })
  })
  it('zero-fills every category for an empty list', () => {
    const c = categoryCounts([])
    for (const cat of CATEGORIES) expect(c[cat]).toBe(0)
  })
})

describe('filterSkills', () => {
  it("returns everything for 'all' + empty query", () => {
    expect(filterSkills(SAMPLE_SKILLS, 'all', '')).toHaveLength(SAMPLE_SKILLS.length)
  })
  it('narrows to a single category', () => {
    const writing = filterSkills(SAMPLE_SKILLS, 'writing', '')
    expect(writing).toHaveLength(3)
    expect(writing.every((s) => s.category === 'writing')).toBe(true)
  })
  it('matches name / description, case-insensitively', () => {
    expect(filterSkills(SAMPLE_SKILLS, 'all', 'INVOICE').map((s) => s.id)).toEqual(['s7'])
    expect(filterSkills(SAMPLE_SKILLS, 'all', 'lead').map((s) => s.id)).toEqual(['s4'])
  })
  it('intersects category + query', () => {
    expect(filterSkills(SAMPLE_SKILLS, 'sales', 'profile').map((s) => s.id)).toEqual(['s8'])
    expect(filterSkills(SAMPLE_SKILLS, 'writing', 'profile')).toHaveLength(0)
  })
  it('preserves order', () => {
    expect(filterSkills(SAMPLE_SKILLS, 'all', '').map((s) => s.id)).toEqual(SAMPLE_SKILLS.map((s) => s.id))
  })
})

describe('derived stats', () => {
  it('sums invocations across skills', () => {
    expect(totalInvocations(SAMPLE_SKILLS)).toBe(6460)
  })
  it('averages success rate, rounded', () => {
    // 742 / 8 = 92.75 → 93
    expect(avgSuccessRate(SAMPLE_SKILLS)).toBe(93)
  })
  it('is div-0-safe for an empty list', () => {
    expect(avgSuccessRate([])).toBe(0)
  })
  it('counts enabled skills', () => {
    expect(enabledCount(SAMPLE_SKILLS)).toBe(7)
  })
})

describe('applyToggle', () => {
  it('disables an enabled skill', () => {
    const next = applyToggle(SAMPLE_SKILLS, ['s1'])
    expect(next.find((s) => s.id === 's1')!.enabled).toBe(false)
    expect(enabled(next)).toBe(enabled(SAMPLE_SKILLS) - 1)
  })
  it('enables a disabled skill', () => {
    const next = applyToggle(SAMPLE_SKILLS, ['s7']) // s7 starts disabled
    expect(next.find((s) => s.id === 's7')!.enabled).toBe(true)
  })
  it('flips only the targeted skills', () => {
    const skills = [mk({ id: 'a', enabled: true }), mk({ id: 'b', enabled: false })]
    const next = applyToggle(skills, ['a'])
    expect(next.find((s) => s.id === 'a')!.enabled).toBe(false)
    expect(next.find((s) => s.id === 'b')!.enabled).toBe(false)
  })
  it('is a no-op for an empty id list', () => {
    expect(applyToggle(SAMPLE_SKILLS, [])).toEqual(SAMPLE_SKILLS)
  })
})

describe('fmtCount', () => {
  it('formats thousands vs small counts', () => {
    expect(fmtCount(430)).toBe('430')
    expect(fmtCount(6460)).toBe('6.5k')
  })
})

describe('invocationOutcomeCounts', () => {
  const invs: SkillInvocation[] = [
    { agent: 'a', outcome: 'success', startedAgo: 'now' },
    { agent: 'b', outcome: 'success', startedAgo: 'now' },
    { agent: 'c', outcome: 'failed', startedAgo: 'now' },
    { agent: 'd', outcome: 'running', startedAgo: 'now' },
  ]
  it('tallies invocations by outcome', () => {
    expect(invocationOutcomeCounts(invs)).toEqual({ success: 2, failed: 1, running: 1 })
  })
  it('zero-fills every outcome for an empty list', () => {
    expect(invocationOutcomeCounts([])).toEqual({ success: 0, failed: 0, running: 0 })
  })
  it('every sample skill carries a definition + its recentInvocations count is consistent', () => {
    for (const s of SAMPLE_SKILLS) {
      expect(s.definition.length).toBeGreaterThan(0)
      const c = invocationOutcomeCounts(s.recentInvocations)
      expect(c.success + c.failed + c.running).toBe(s.recentInvocations.length)
    }
  })
})
