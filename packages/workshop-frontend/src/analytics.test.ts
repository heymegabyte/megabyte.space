import { describe, it, expect } from 'vitest'
import {
  niceStep,
  axisTicks,
  axisTop,
  barHeightPct,
  tickOffsetPct,
  sparklinePoints,
  type VisitorPoint,
} from './analytics'

// The real /analytics visitors series peaks at 1240 (SERIES_MAX in routes/analytics.tsx). These tests
// pin the derivation that turns that peak into a human-readable y-axis + bar heights that read against
// it — exactly the off-by-one-prone math that belongs in a tested pure fn, not inline JSX.

describe('niceStep — round a rough step up to 1/2/2.5/5/10 × 10^k', () => {
  it('rounds 310 up to 500 (the real 1240/4 case)', () => {
    expect(niceStep(310)).toBe(500)
  })
  it('keeps exact nice numbers', () => {
    expect(niceStep(1)).toBe(1)
    expect(niceStep(25)).toBe(25)
    expect(niceStep(500)).toBe(500)
  })
  it('uses the 2.5 band', () => {
    expect(niceStep(2.25)).toBe(2.5)
    expect(niceStep(2.5)).toBe(2.5)
  })
  it('jumps 7 → 10 (above the 5 band)', () => {
    expect(niceStep(7)).toBe(10)
  })
  it('guards non-positive input', () => {
    expect(niceStep(0)).toBe(0)
    expect(niceStep(-4)).toBe(0)
  })
})

describe('axisTicks — ascending y-axis ticks from 0 to a nice top ≥ max', () => {
  it('turns the real 1240 peak into [0, 500, 1000, 1500]', () => {
    expect(axisTicks(1240, 4)).toEqual([0, 500, 1000, 1500])
  })
  it('defaults to ~4 steps', () => {
    expect(axisTicks(1240)).toEqual([0, 500, 1000, 1500])
  })
  it('makes a clean 0..100 scale', () => {
    expect(axisTicks(100, 4)).toEqual([0, 25, 50, 75, 100])
  })
  it('ALWAYS covers max (top gridline ≥ the tallest value)', () => {
    for (const max of [9, 100, 1240, 3817, 50001]) {
      expect(axisTop(axisTicks(max))).toBeGreaterThanOrEqual(max)
    }
  })
  it('starts at 0 and is strictly ascending', () => {
    const t = axisTicks(1240)
    expect(t[0]).toBe(0)
    for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThan(t[i - 1])
  })
  it('guards non-positive / zero input', () => {
    expect(axisTicks(0)).toEqual([0])
    expect(axisTicks(-5)).toEqual([0])
    expect(axisTicks(1240, 0)).toEqual([0])
  })
})

describe('axisTop — the top gridline (the chart 100% basis)', () => {
  it('is the last tick', () => {
    expect(axisTop([0, 500, 1000, 1500])).toBe(1500)
  })
  it('is 0 for an empty scale', () => {
    expect(axisTop([])).toBe(0)
  })
})

describe('barHeightPct — a bar height as % of the axis top (rides the same top as the gridlines)', () => {
  it('the 1240 peak fills ~83% of a 1500 axis (not pinned to the top)', () => {
    expect(barHeightPct(1240, 1500)).toBe(83)
  })
  it('a value at the top fills 100%', () => {
    expect(barHeightPct(1500, 1500)).toBe(100)
  })
  it('floors a tiny non-zero value to a visible 2% sliver', () => {
    expect(barHeightPct(5, 1500)).toBe(2)
  })
  it('is 0 for a zero value', () => {
    expect(barHeightPct(0, 1500)).toBe(0)
  })
  it('clamps an over-axis value to 100% and guards a zero top', () => {
    expect(barHeightPct(3000, 1500)).toBe(100)
    expect(barHeightPct(100, 0)).toBe(0)
  })
})

describe('tickOffsetPct — a gridline position as % DOWN from the top of the plot', () => {
  it('top tick sits at 0% (the top edge)', () => {
    expect(tickOffsetPct(1500, 1500)).toBe(0)
  })
  it('the zero baseline sits at 100%', () => {
    expect(tickOffsetPct(0, 1500)).toBe(100)
  })
  it('the midpoint sits at 50%', () => {
    expect(tickOffsetPct(750, 1500)).toBe(50)
  })
  it('guards a zero top', () => {
    expect(tickOffsetPct(500, 0)).toBe(100)
  })
})

describe('sparklinePoints — map a stat-card mini-trend series to an SVG polyline `points` string', () => {
  const parse = (s: string) => s.split(' ').map((p) => p.split(',').map(Number))

  it('returns empty for an empty / invalid series or a zero box', () => {
    expect(sparklinePoints([], 100, 24)).toBe('')
    expect(sparklinePoints([1, 2, 3], 0, 24)).toBe('')
    expect(sparklinePoints([1, 2, 3], 100, 0)).toBe('')
    // @ts-expect-error — guards a non-array at the runtime boundary
    expect(sparklinePoints(null, 100, 24)).toBe('')
  })

  it('draws a flat midline for a single point (spans the full width)', () => {
    const pts = parse(sparklinePoints([5], 100, 24))
    expect(pts).toHaveLength(2)
    expect(pts[0][0]).toBe(0)
    expect(pts[1][0]).toBe(100)
    expect(pts[0][1]).toBe(pts[1][1]) // same y → flat
    expect(pts[0][1]).toBeCloseTo(12, 1) // the vertical middle of a 24-tall box
  })

  it('draws a flat midline for an all-equal series (no divide-by-zero on span)', () => {
    const pts = parse(sparklinePoints([7, 7, 7, 7], 100, 24))
    expect(pts).toHaveLength(4)
    const ys = pts.map((p) => p[1])
    expect(new Set(ys).size).toBe(1) // all identical
    expect(ys[0]).toBeCloseTo(12, 1) // all at the middle, not clipped to the baseline
  })

  it('inverts y so a RISING series ends HIGHER (smaller y) than it starts', () => {
    const pts = parse(sparklinePoints([1, 2, 3, 4, 5, 6, 7], 100, 24))
    expect(pts).toHaveLength(7)
    expect(pts[6][1]).toBeLessThan(pts[0][1]) // last point higher on screen
  })

  it('a FALLING series ends LOWER (larger y) than it starts', () => {
    const pts = parse(sparklinePoints([7, 6, 5, 4, 3, 2, 1], 100, 24))
    expect(pts[6][1]).toBeGreaterThan(pts[0][1])
  })

  it('spaces x evenly from 0 to the full width', () => {
    const pts = parse(sparklinePoints([1, 2, 3], 100, 24))
    expect(pts.map((p) => p[0])).toEqual([0, 50, 100])
  })

  it('keeps every point inside the inset box (never clipped top or bottom)', () => {
    const inset = 1.5
    const h = 24
    for (const [, y] of parse(sparklinePoints([3, 9, 1, 12, 5, 8, 2], 100, h, inset))) {
      expect(y).toBeGreaterThanOrEqual(inset)
      expect(y).toBeLessThanOrEqual(h - inset)
    }
  })
})

// type-only usage so VisitorPoint is covered by the import (and the route's SERIES can be typed by it)
const _pt: VisitorPoint = { day: 'M', v: 640 }
void _pt
