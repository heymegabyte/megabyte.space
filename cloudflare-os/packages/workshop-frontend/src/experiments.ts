/**
 * Experiments data model + pure helpers (A/B testing — the "PostHog telemetry → action" North-Star
 * characteristic, ULTIMATE-REQUIREMENTS §45). Megabyte runs variants, measures conversion, and ships
 * the winner. The route (routes/experiments.tsx) is a thin view over this; the derived logic
 * (conversion rate, lift, winner, stats) is pure + unit-proven in experiments.test.ts.
 *
 * DEMO-LEVEL: SAMPLE experiments; the live bridge (real PostHog experiments + assignment + decisions)
 * is a later, prod-data slice.
 */

export type ExperimentStatus = 'running' | 'winner' | 'inconclusive'

export const STATUS_META: Record<ExperimentStatus, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  running: { label: 'Running', dot: 'bg-kumo-brand' },
  winner: { label: 'Winner found', dot: 'bg-kumo-success' },
  inconclusive: { label: 'Inconclusive', dot: 'bg-kumo-inactive' },
}

export type Variant = {
  name: string
  isControl: boolean
  visitors: number
  conversions: number
}

export type Experiment = {
  id: string
  name: string
  goal: string
  status: ExperimentStatus
  startedDays: number
  variants: Variant[]
}

/** Conversion rate 0–1. Zero visitors ⇒ 0 (callers guard /0). */
export function convRate(v: Variant): number {
  return v.visitors === 0 ? 0 : v.conversions / v.visitors
}

/** Relative lift of a variant vs the control, as a fraction (e.g. 0.18 = +18%). 0 if no control/▽. */
export function lift(variant: Variant, control: Variant): number {
  const base = convRate(control)
  if (base === 0) return 0
  return (convRate(variant) - base) / base
}

export function controlOf(exp: Experiment): Variant | undefined {
  return exp.variants.find((v) => v.isControl)
}

/** The best-converting NON-control variant, or undefined. Pure (ties → first by order). */
export function winningVariant(exp: Experiment): Variant | undefined {
  const challengers = exp.variants.filter((v) => !v.isControl)
  if (challengers.length === 0) return undefined
  return challengers.reduce((best, v) => (convRate(v) > convRate(best) ? v : best))
}

export function experimentStats(exps: Experiment[]): {
  total: number
  running: number
  winners: number
} {
  let running = 0
  let winners = 0
  for (const e of exps) {
    if (e.status === 'running') running++
    else if (e.status === 'winner') winners++
  }
  return { total: exps.length, running, winners }
}

export function formatPct(fraction: number, withSign = false): string {
  const pct = fraction * 100
  const sign = withSign && pct > 0 ? '+' : ''
  return `${sign}${pct.toFixed(1)}%`
}

export const SAMPLE_EXPERIMENTS: Experiment[] = [
  {
    id: 'e1', name: 'Hero headline', goal: 'Signup rate', status: 'winner', startedDays: 12,
    variants: [
      { name: 'A · “Build on the edge”', isControl: true, visitors: 6200, conversions: 248 },
      { name: 'B · “Ship in minutes”', isControl: false, visitors: 6150, conversions: 338 },
    ],
  },
  {
    id: 'e2', name: 'Pricing CTA color', goal: 'Checkout start', status: 'running', startedDays: 4,
    variants: [
      { name: 'A · Cyan button', isControl: true, visitors: 2100, conversions: 189 },
      { name: 'B · Solid black', isControl: false, visitors: 2080, conversions: 203 },
      { name: 'C · Outline', isControl: false, visitors: 2060, conversions: 171 },
    ],
  },
  {
    id: 'e3', name: 'Onboarding steps', goal: 'Activation', status: 'inconclusive', startedDays: 21,
    variants: [
      { name: 'A · 5-step wizard', isControl: true, visitors: 1400, conversions: 602 },
      { name: 'B · 3-step wizard', isControl: false, visitors: 1380, conversions: 611 },
    ],
  },
]
