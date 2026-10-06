import { describe, expect, it } from 'vitest'
import {
  SAMPLE_ENVIRONMENTS,
  LIFECYCLES,
  type EnvironmentItem,
  applyStops,
  atRiskCount,
  autostopEtaMin,
  budgetPct,
  filterEnvironments,
  fmtUsd,
  isOverBudget,
  lifecycleCounts,
  peakQuotaPct,
  quotaStatus,
  storagePct,
  summarizeWorkspaces,
  totalCostMtd,
} from './environments'

/**
 * Environments pure helpers — the derived logic behind the Coder-inspired /environments governance demo.
 * Extracted + unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: lifecycle
 * counts, filtering, quota/budget math, the autostop ETA, at-risk and the stop-idle action are all
 * deterministic + provable here; the live surface is covered by verify-environments.
 */

const mk = (over: Partial<EnvironmentItem>): EnvironmentItem => ({
  id: 'x',
  name: 'env',
  template: 'node-edge',
  lifecycle: 'running',
  cpuPct: 10,
  memPct: 10,
  storageGb: 1,
  storageCapGb: 10,
  idleMin: 0,
  autostopMin: 30,
  costMtd: 0,
  budgetCap: 100,
  lastActive: 'now',
  ...over,
})

describe('lifecycleCounts', () => {
  it('counts every env by its lifecycle and zero-fills the rest', () => {
    const c = lifecycleCounts(SAMPLE_ENVIRONMENTS)
    expect(c).toEqual({ provisioning: 1, running: 2, idle: 2, autostopped: 2 })
  })
  it('zero-fills all lifecycles for an empty list', () => {
    expect(lifecycleCounts([])).toEqual({ provisioning: 0, running: 0, idle: 0, autostopped: 0 })
  })
  it('covers every lifecycle in LIFECYCLES', () => {
    const c = lifecycleCounts([])
    for (const lc of LIFECYCLES) expect(c[lc]).toBe(0)
  })
})

describe('filterEnvironments', () => {
  it("returns everything for 'all' + empty query", () => {
    expect(filterEnvironments(SAMPLE_ENVIRONMENTS, 'all', '')).toHaveLength(SAMPLE_ENVIRONMENTS.length)
  })
  it('narrows to a single lifecycle', () => {
    const running = filterEnvironments(SAMPLE_ENVIRONMENTS, 'running', '')
    expect(running).toHaveLength(2)
    expect(running.every((e) => e.lifecycle === 'running')).toBe(true)
  })
  it('matches name OR template, case-insensitively', () => {
    expect(filterEnvironments(SAMPLE_ENVIRONMENTS, 'all', 'RAG').map((e) => e.name)).toEqual(['docs-rag'])
    // template match — gpu-worker only backs image-gen
    expect(filterEnvironments(SAMPLE_ENVIRONMENTS, 'all', 'gpu').map((e) => e.name)).toEqual(['image-gen'])
  })
  it('intersects lifecycle + query', () => {
    expect(filterEnvironments(SAMPLE_ENVIRONMENTS, 'running', 'rag')).toHaveLength(0)
    expect(filterEnvironments(SAMPLE_ENVIRONMENTS, 'idle', 'rag').map((e) => e.name)).toEqual(['docs-rag'])
  })
  it('preserves order', () => {
    const names = filterEnvironments(SAMPLE_ENVIRONMENTS, 'all', '').map((e) => e.id)
    expect(names).toEqual(SAMPLE_ENVIRONMENTS.map((e) => e.id))
  })
})

describe('storagePct', () => {
  it('computes the rounded used/cap percentage', () => {
    expect(storagePct(mk({ storageGb: 3, storageCapGb: 10 }))).toBe(30)
  })
  it('is div-0-safe (no cap → 0)', () => {
    expect(storagePct(mk({ storageGb: 3, storageCapGb: 0 }))).toBe(0)
  })
  it('clamps to 100 when over cap', () => {
    expect(storagePct(mk({ storageGb: 20, storageCapGb: 10 }))).toBe(100)
  })
})

describe('peakQuotaPct', () => {
  it('returns the highest of cpu / mem / storage%', () => {
    expect(peakQuotaPct(mk({ cpuPct: 20, memPct: 40, storageGb: 7, storageCapGb: 10 }))).toBe(70)
    expect(peakQuotaPct(mk({ cpuPct: 95, memPct: 40, storageGb: 1, storageCapGb: 10 }))).toBe(95)
  })
})

describe('quotaStatus', () => {
  it('bands at 75 and 90', () => {
    expect(quotaStatus(0)).toBe('ok')
    expect(quotaStatus(74)).toBe('ok')
    expect(quotaStatus(75)).toBe('warn')
    expect(quotaStatus(89)).toBe('warn')
    expect(quotaStatus(90)).toBe('over')
    expect(quotaStatus(100)).toBe('over')
  })
})

describe('budgetPct / isOverBudget', () => {
  it('computes spend as a % of cap', () => {
    expect(budgetPct(mk({ costMtd: 50, budgetCap: 100 }))).toBe(50)
  })
  it('is div-0-safe (no cap → 0% and never over)', () => {
    expect(budgetPct(mk({ costMtd: 50, budgetCap: 0 }))).toBe(0)
    expect(isOverBudget(mk({ costMtd: 50, budgetCap: 0 }))).toBe(false)
  })
  it('flags over-budget at or past the cap', () => {
    expect(isOverBudget(mk({ costMtd: 99, budgetCap: 100 }))).toBe(false)
    expect(isOverBudget(mk({ costMtd: 100, budgetCap: 100 }))).toBe(true)
    expect(isOverBudget(mk({ costMtd: 120, budgetCap: 100 }))).toBe(true)
  })
})

describe('autostopEtaMin', () => {
  it('counts down only for idle envs with autostop enabled', () => {
    expect(autostopEtaMin(mk({ lifecycle: 'idle', idleMin: 18, autostopMin: 30 }))).toBe(12)
  })
  it('never goes negative', () => {
    expect(autostopEtaMin(mk({ lifecycle: 'idle', idleMin: 45, autostopMin: 30 }))).toBe(0)
  })
  it('is null for non-idle or autostop-disabled envs', () => {
    expect(autostopEtaMin(mk({ lifecycle: 'running', idleMin: 0 }))).toBeNull()
    expect(autostopEtaMin(mk({ lifecycle: 'idle', autostopMin: 0 }))).toBeNull()
    expect(autostopEtaMin(mk({ lifecycle: 'autostopped', idleMin: 200, autostopMin: 60 }))).toBeNull()
  })
})

describe('totalCostMtd', () => {
  it('sums spend across envs, rounded to cents', () => {
    expect(totalCostMtd(SAMPLE_ENVIRONMENTS)).toBe(363.75)
  })
  it('is 0 for an empty list', () => {
    expect(totalCostMtd([])).toBe(0)
  })
})

describe('atRiskCount', () => {
  it('counts envs over quota OR over budget', () => {
    // churn-winback (mem 91 → quota over) + docs-rag (61.20 ≥ 60 cap → over budget) = 2
    expect(atRiskCount(SAMPLE_ENVIRONMENTS)).toBe(2)
  })
  it('counts an env once even if both over quota AND over budget', () => {
    const both = mk({ memPct: 95, costMtd: 200, budgetCap: 100 })
    expect(atRiskCount([both])).toBe(1)
  })
  it('is 0 when nothing is at risk', () => {
    expect(atRiskCount([mk({ cpuPct: 10, memPct: 10, costMtd: 1, budgetCap: 100 })])).toBe(0)
  })
})

describe('applyStops', () => {
  it('transitions matching idle envs to autostopped and zeroes their live quotas', () => {
    const stopped = applyStops(SAMPLE_ENVIRONMENTS, ['e3', 'e4'])
    const e3 = stopped.find((e) => e.id === 'e3')!
    expect(e3.lifecycle).toBe('autostopped')
    expect(e3.cpuPct).toBe(0)
    expect(e3.memPct).toBe(0)
    expect(e3.idleMin).toBeGreaterThanOrEqual(e3.autostopMin)
    // idle count drops from 2 to 0
    expect(lifecycleCounts(stopped).idle).toBe(0)
    expect(lifecycleCounts(stopped).autostopped).toBe(4)
  })
  it('never touches non-idle envs even if their id is listed', () => {
    const stopped = applyStops(SAMPLE_ENVIRONMENTS, ['e1']) // e1 is running
    expect(stopped.find((e) => e.id === 'e1')!.lifecycle).toBe('running')
  })
  it('is a no-op for an empty id list', () => {
    expect(applyStops(SAMPLE_ENVIRONMENTS, [])).toEqual(SAMPLE_ENVIRONMENTS)
  })
})

describe('fmtUsd', () => {
  it('formats with a thousands separator + 2 decimals', () => {
    expect(fmtUsd(363.75)).toBe('$363.75')
    expect(fmtUsd(1240)).toBe('$1,240.00')
    expect(fmtUsd(0)).toBe('$0.00')
  })
})

describe('summarizeWorkspaces', () => {
  it('counts, sums cost (undefined-safe) and lists titles', () => {
    const s = summarizeWorkspaces([
      { title: 'lead-scorer', totalCost: 38.4 },
      { title: 'docs-rag' }, // no cost → treated as 0
      { title: 'invoice-parser', totalCost: 21.75 },
    ])
    expect(s.count).toBe(3)
    expect(s.totalCost).toBe(60.15)
    expect(s.titles).toEqual(['lead-scorer', 'docs-rag', 'invoice-parser'])
  })
  it('is zero/empty for no workspaces', () => {
    expect(summarizeWorkspaces([])).toEqual({ count: 0, totalCost: 0, titles: [] })
  })
})
