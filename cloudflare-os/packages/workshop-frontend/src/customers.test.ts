import { describe, expect, it } from 'vitest'
import {
  FUNNEL_COUNTS,
  SAMPLE_CUSTOMERS,
  STAGES,
  TIMELINE_KIND,
  buildColumns,
  buildFunnel,
  countByStage,
  customerStats,
  formatDate,
  formatMoney,
  searchText,
} from './customers'

/**
 * Customers / People pure helpers — the derived/formatting logic behind the /customers demo surface.
 * Extracted + unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: the
 * funnel math, stage counts, stats, column derivation, money/date formatting, and row search are all
 * deterministic + provable here; the live surface is covered by verify-customers against prod.
 */
describe('customers pure helpers', () => {
  it('ships ≥6 sample customers; each has a known stage, a value, a lastTouch, and a non-empty timeline', () => {
    expect(SAMPLE_CUSTOMERS.length).toBeGreaterThanOrEqual(6)
    const stageSet = new Set(STAGES.map((s) => s.key))
    const kindSet = new Set(Object.keys(TIMELINE_KIND))
    for (const c of SAMPLE_CUSTOMERS) {
      expect(c.id).toBeTruthy()
      expect(c.name).toBeTruthy()
      expect(c.company).toBeTruthy()
      expect(stageSet.has(c.stage)).toBe(true)
      expect(typeof c.value).toBe('number')
      expect(typeof c.lastTouch).toBe('number')
      expect(c.timeline.length).toBeGreaterThan(0)
      for (const ev of c.timeline) expect(kindSet.has(ev.kind)).toBe(true)
    }
  })

  it('every active customer has MRR > 0; leads have 0 (honest value model)', () => {
    for (const c of SAMPLE_CUSTOMERS) {
      if (c.stage === 'active') expect(c.value).toBeGreaterThan(0)
      if (c.stage === 'lead') expect(c.value).toBe(0)
    }
  })

  it('countByStage partitions the whole customer list (sums to the count)', () => {
    const counts = countByStage(SAMPLE_CUSTOMERS)
    const total = Object.values(counts).reduce((a, b) => a + b, 0)
    expect(total).toBe(SAMPLE_CUSTOMERS.length)
    for (const key of Object.keys(counts)) {
      expect(STAGES.some((s) => s.key === key)).toBe(true)
    }
  })

  it('buildFunnel yields 4 ordered stages with monotonically non-increasing counts', () => {
    const funnel = buildFunnel(FUNNEL_COUNTS)
    expect(funnel).toHaveLength(4)
    expect(funnel.map((s) => s.label)).toEqual(['Visitors', 'Leads', 'Qualified', 'Customers'])
    for (let i = 1; i < funnel.length; i += 1) {
      expect(funnel[i].count).toBeLessThanOrEqual(funnel[i - 1].count)
    }
  })

  it('funnel percentOfTop is 100 at the top, in (0,100] after, and widths shrink down the funnel', () => {
    const funnel = buildFunnel(FUNNEL_COUNTS)
    expect(funnel[0].percentOfTop).toBe(100)
    for (const s of funnel) {
      expect(s.percentOfTop).toBeGreaterThan(0)
      expect(s.percentOfTop).toBeLessThanOrEqual(100)
    }
    for (let i = 1; i < funnel.length; i += 1) {
      expect(funnel[i].percentOfTop).toBeLessThanOrEqual(funnel[i - 1].percentOfTop)
    }
  })

  it('funnel percentOfPrev relates each stage to the one above (top = 100)', () => {
    const funnel = buildFunnel({ visitors: 1000, leads: 100, qualified: 50, customers: 10 })
    expect(funnel[0].percentOfPrev).toBe(100)
    expect(funnel[1].percentOfPrev).toBe(10) // 100/1000
    expect(funnel[2].percentOfPrev).toBe(50) // 50/100
    expect(funnel[3].percentOfPrev).toBe(20) // 10/50
  })

  it('customerStats aggregates shown count, active-MRR sum, and active count', () => {
    const stats = customerStats(SAMPLE_CUSTOMERS)
    expect(stats.shown).toBe(SAMPLE_CUSTOMERS.length)
    const activeMrr = SAMPLE_CUSTOMERS.filter((c) => c.stage === 'active').reduce((a, c) => a + c.value, 0)
    expect(stats.activeMrr).toBe(activeMrr)
    expect(stats.activeCount).toBe(SAMPLE_CUSTOMERS.filter((c) => c.stage === 'active').length)
  })

  it('formatMoney renders whole-dollar USD with thousands separators', () => {
    expect(formatMoney(0)).toBe('$0')
    expect(formatMoney(490)).toBe('$490')
    expect(formatMoney(1200)).toBe('$1,200')
  })

  it('formatDate turns epoch-seconds into an ISO yyyy-mm-dd', () => {
    expect(formatDate(1727900000)).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('buildColumns yields a column per field; value is right-aligned + sortable', () => {
    const cols = buildColumns()
    expect(cols.some((c) => c.key === 'name')).toBe(true)
    expect(cols.some((c) => c.key === 'company')).toBe(true)
    expect(cols.some((c) => c.key === 'stage')).toBe(true)
    const value = cols.find((c) => c.key === 'value')
    expect(value?.align).toBe('right')
    expect(typeof value?.sort).toBe('function')
    // value sorter orders by number, not lexicographically (1200 after 490)
    const sorted = [...SAMPLE_CUSTOMERS].sort(value!.sort!)
    for (let i = 1; i < sorted.length; i += 1) {
      expect(sorted[i].value).toBeGreaterThanOrEqual(sorted[i - 1].value)
    }
  })

  it('searchText spans name, company, and stage so DataTable search finds a customer by any of them', () => {
    const c = SAMPLE_CUSTOMERS[0]
    const txt = searchText(c).toLowerCase()
    expect(txt).toContain(c.name.toLowerCase())
    expect(txt).toContain(c.company.toLowerCase())
    expect(txt).toContain(c.stage.toLowerCase())
  })
})
