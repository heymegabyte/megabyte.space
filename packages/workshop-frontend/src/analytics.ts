/**
 * Analytics — pure chart-derivation helpers for the /analytics observability dashboard
 * (routes/analytics.tsx). The route is a thin view; the y-axis-scale + bar-height math lives here so
 * it's deterministic + unit-proven in analytics.test.ts.
 *
 * Why a pure module for a "simple" bar chart: a readable y-axis is exactly the off-by-one-prone
 * derivation that rots inline — picking a "nice" top gridline, keeping the tallest bar below it
 * (never clipped, never dwarfed), and positioning gridlines. Extracting it (per the pure-logic-
 * unit-test lesson) lets the boundaries be pinned deterministically instead of eyeballed on a mock.
 */

export type VisitorPoint = { day: string; v: number }

/**
 * Round a rough step UP to a "nice" number (1 / 2 / 2.5 / 5 / 10 × 10^k) so y-axis gridlines land on
 * human-readable values (500, 1000) instead of 310 / 413. Pure.
 */
export function niceStep(rough: number): number {
  if (!(rough > 0)) return 0
  const exp = Math.floor(Math.log10(rough))
  const base = Math.pow(10, exp)
  const frac = rough / base
  const niceFrac = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 2.5 ? 2.5 : frac <= 5 ? 5 : 10
  return niceFrac * base
}

/**
 * The y-axis tick values (ascending, from 0) for a chart whose tallest value is `max`. Picks a nice
 * step near max/targetSteps, then the smallest multiple of that step that covers `max` as the top
 * gridline — so the tallest bar sits just below the top line. Pure.
 */
export function axisTicks(max: number, targetSteps = 4): number[] {
  if (!(max > 0) || targetSteps <= 0) return [0]
  const step = niceStep(max / targetSteps)
  if (!(step > 0)) return [0]
  const top = Math.ceil(max / step) * step
  const n = Math.round(top / step)
  return Array.from({ length: n + 1 }, (_, i) => Number((step * i).toFixed(2)))
}

/** The top gridline value (the chart's 100% basis). Pure. */
export function axisTop(ticks: number[]): number {
  return ticks.length ? ticks[ticks.length - 1] : 0
}

/**
 * A bar's height as a % of the axis top (0..100) — rides the SAME `top` the gridlines use, so a bar's
 * height reads directly against the axis labels. A small floor keeps a non-zero value visible. Pure.
 */
export function barHeightPct(value: number, top: number): number {
  if (value <= 0 || !(top > 0)) return 0
  return Math.max(2, Math.min(100, Math.round((value / top) * 100)))
}

/**
 * A tick's vertical position as a % DOWN from the top of the plot (0 = top line, 100 = baseline) — for
 * absolutely-positioning a gridline inside the fixed-height plot. Pure.
 */
export function tickOffsetPct(tick: number, top: number): number {
  if (!(top > 0)) return 100
  return Math.max(0, Math.min(100, Math.round((1 - tick / top) * 100)))
}

/**
 * Map a stat-card mini-trend series to an SVG `<polyline points="…">` string inside a `w`×`h` box, with
 * y INVERTED (higher value → smaller y, so the line rises as the metric rises). Normalized between the
 * series' own min/max with a small `inset` so the peak/trough aren't clipped; a flat/single series draws
 * a centered midline (no divide-by-zero). Pure — the sparkline path math is unit-proven in
 * analytics.test.ts rather than eyeballed inline (per the pure-logic-unit-test lesson).
 */
export function sparklinePoints(values: number[], w: number, h: number, inset = 1.5): string {
  if (!Array.isArray(values) || values.length === 0 || !(w > 0) || !(h > 0)) return ''
  const round = (n: number) => Number(n.toFixed(2))
  const top = inset
  const bottom = h - inset
  const mid = round((top + bottom) / 2)
  if (values.length === 1) return `0,${mid} ${round(w)},${mid}`
  const min = Math.min(...values)
  const span = Math.max(...values) - min
  const stepX = w / (values.length - 1)
  return values
    .map((v, i) => {
      const x = round(i * stepX)
      const y = span === 0 ? mid : round(bottom - ((v - min) / span) * (bottom - top))
      return `${x},${y}`
    })
    .join(' ')
}
