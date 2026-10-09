import { describe, expect, it } from 'vitest'
import {
  SAMPLE_ARTIFACTS,
  TYPES,
  type Artifact,
  applyNextVariant,
  distinctTypes,
  filterArtifacts,
  fmtSize,
  selectVariant,
  totalSizeKb,
  totalVariants,
  typeCounts,
} from './artifacts'

/**
 * Artifacts pure helpers — the derived logic behind the artifact-canvas demo. Extracted + unit-tested per
 * the "pure-logic unit test beats mutable-account verify" lesson: the counts, filtering, totals and the
 * variant stepper (incl. wrap-around) are deterministic + provable here; the live surface is covered by
 * verify-artifacts.
 */

const mk = (over: Partial<Artifact>): Artifact => ({
  id: 'x',
  name: 'Artifact',
  type: 'document',
  variants: 2,
  selected: 1,
  sizeKb: 10,
  producedBy: 'Agent',
  createdAgo: 'just now',
  ...over,
})

describe('typeCounts', () => {
  it('counts every artifact by type', () => {
    expect(typeCounts(SAMPLE_ARTIFACTS)).toEqual({ document: 3, image: 1, code: 2, dataset: 1, design: 1 })
  })
  it('zero-fills every type for an empty list', () => {
    const c = typeCounts([])
    for (const t of TYPES) expect(c[t]).toBe(0)
  })
})

describe('filterArtifacts', () => {
  it("returns everything for 'all' + empty query", () => {
    expect(filterArtifacts(SAMPLE_ARTIFACTS, 'all', '')).toHaveLength(SAMPLE_ARTIFACTS.length)
  })
  it('narrows to a single type', () => {
    const docs = filterArtifacts(SAMPLE_ARTIFACTS, 'document', '')
    expect(docs).toHaveLength(3)
    expect(docs.every((a) => a.type === 'document')).toBe(true)
  })
  it('matches name / producedBy, case-insensitively', () => {
    expect(filterArtifacts(SAMPLE_ARTIFACTS, 'all', 'LOGO').map((a) => a.id)).toEqual(['a6'])
    expect(filterArtifacts(SAMPLE_ARTIFACTS, 'all', 'build agent').map((a) => a.id)).toEqual(['a3', 'a7'])
  })
  it('intersects type + query', () => {
    expect(filterArtifacts(SAMPLE_ARTIFACTS, 'code', 'migration').map((a) => a.id)).toEqual(['a7'])
    expect(filterArtifacts(SAMPLE_ARTIFACTS, 'document', 'migration')).toHaveLength(0)
  })
  it('preserves order', () => {
    expect(filterArtifacts(SAMPLE_ARTIFACTS, 'all', '').map((a) => a.id)).toEqual(SAMPLE_ARTIFACTS.map((a) => a.id))
  })
})

describe('derived stats', () => {
  it('sums candidate variants', () => {
    expect(totalVariants(SAMPLE_ARTIFACTS)).toBe(26)
  })
  it('counts distinct types', () => {
    expect(distinctTypes(SAMPLE_ARTIFACTS)).toBe(5)
  })
  it('sums size in KB', () => {
    expect(totalSizeKb(SAMPLE_ARTIFACTS)).toBe(2828)
  })
})

describe('applyNextVariant', () => {
  it('steps the targeted artifact to its next variant', () => {
    const next = applyNextVariant(SAMPLE_ARTIFACTS, 'a1') // variants 3, selected 1
    expect(next.find((a) => a.id === 'a1')!.selected).toBe(2)
  })
  it('wraps 1-based at the last variant', () => {
    const two = mk({ id: 'w', variants: 2, selected: 2 })
    expect(applyNextVariant([two], 'w')[0].selected).toBe(1) // (2 % 2) + 1 = 1
  })
  it('is a safe no-op for a single-variant artifact', () => {
    const next = applyNextVariant(SAMPLE_ARTIFACTS, 'a4') // variants 1
    expect(next.find((a) => a.id === 'a4')!.selected).toBe(1)
  })
  it('leaves non-targeted artifacts untouched', () => {
    const next = applyNextVariant(SAMPLE_ARTIFACTS, 'a1')
    expect(next.find((a) => a.id === 'a2')!.selected).toBe(1)
  })
})

describe('selectVariant', () => {
  it('jumps the targeted artifact straight to a specific 1-based variant', () => {
    const next = selectVariant(SAMPLE_ARTIFACTS, 'a6', 4) // variants 6
    expect(next.find((a) => a.id === 'a6')!.selected).toBe(4)
  })
  it('clamps out-of-range into 1..variants (never invalid)', () => {
    const a = mk({ id: 'c', variants: 3, selected: 1 })
    expect(selectVariant([a], 'c', 0)[0].selected).toBe(1)
    expect(selectVariant([a], 'c', 9)[0].selected).toBe(3)
    expect(selectVariant([a], 'c', 2)[0].selected).toBe(2)
  })
  it('leaves non-targeted artifacts untouched', () => {
    const next = selectVariant(SAMPLE_ARTIFACTS, 'a1', 2)
    expect(next.find((a) => a.id === 'a2')!.selected).toBe(1)
  })
})

describe('fmtSize', () => {
  it('formats KB vs MB', () => {
    expect(fmtSize(840)).toBe('840 KB')
    expect(fmtSize(1560)).toBe('1.5 MB')
    expect(fmtSize(2828)).toBe('2.8 MB')
  })
})
