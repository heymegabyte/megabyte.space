/**
 * Budgets data model + pure helpers (cost GOVERNANCE — the spend caps, alert thresholds, and
 * per-scope quotas that keep an autonomous business from running away with the bill). A first-class
 * NORTH-STAR primitive (budgets appear across the directive: per-agent budget · per-workspace cost
 * governance · account rate-limits · metered cost). DISTINCT from /billing, which shows what you've
 * SPENT: /budgets is the GUARDRAIL — what you've allowed, how close each thing is to its cap, and
 * what trips an alert. The route (routes/budgets.tsx) is a thin view over this; the derived logic
 * (status vs cap+threshold, utilization, totals, filtering, the composer's new-budget builder) is
 * pure + unit-proven in budgets.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE budgets (clearly labeled "Preview · sample data"); the live bridge —
 * real MTD spend metered per agent/workspace/gadget off AI Gateway + Workers usage, with enforcement
 * that degrades a route to a cheaper model (or pauses it) when a cap is hit — is a later slice.
 */

import type { RowAccent } from './surfaceAccent'

export type BudgetScope = 'agent' | 'workspace' | 'gadget' | 'account'
export type BudgetStatus = 'under' | 'near' | 'over'

// Scope = WHAT a cap governs. Dots are GRAPHICAL brand-family category colors (AA-exempt); the label
// carries the meaning in neutral text (small colored text fails light-mode AA — see memory
// kumo-accent-text-not-aa-in-light).
export const SCOPE_META: Record<BudgetScope, { label: string; dot: string }> = {
  agent: { label: 'Agent', dot: 'bg-sky-400' },
  workspace: { label: 'Workspace', dot: 'bg-violet-400' },
  gadget: { label: 'Gadget', dot: 'bg-cyan-400' },
  account: { label: 'Account', dot: 'bg-amber-400' },
}

export const SCOPES: BudgetScope[] = ['agent', 'workspace', 'gadget', 'account']

// Status = HOW a budget is tracking vs its cap + alert threshold. Accent lives on the DOT + the row
// LEFT-BORDER (both graphical, via the shared surfaceAccent helper) + the utilization bar — never
// colored text. 'over' = the attention row (danger), 'near' = warning, 'under' = quiet (no border).
export const STATUS_META: Record<BudgetStatus, { label: string; dot: string; bar: string; accent: RowAccent }> = {
  under: { label: 'On track', dot: 'bg-kumo-success', bar: 'bg-kumo-success', accent: 'none' },
  near: { label: 'Near cap', dot: 'bg-kumo-warning', bar: 'bg-kumo-warning', accent: 'warning' },
  over: { label: 'Over cap', dot: 'bg-kumo-danger', bar: 'bg-kumo-danger', accent: 'danger' },
}

export type Budget = {
  id: string
  name: string // what it caps, e.g. "Lead-scorer agent" / "Growth workspace"
  scope: BudgetScope
  cap: number // monthly cap, USD
  spent: number // month-to-date spend, USD
  alertAt: number // alert threshold as a fraction of the cap (0..1), e.g. 0.8 = warn at 80%
  period: string // display label, e.g. "Oct 2026"
}

/** Longest composer name we keep (bounded client input, per the bound-keys lesson). */
export const MAX_NAME_LENGTH = 60
/** Ceiling on a single budget's monthly cap (a pathological composer input can't blow up a total). */
export const MAX_CAP = 1_000_000

/** Fraction of the cap consumed (0..∞). An unset/zero cap can't be "over", so it reads 0. Pure. */
export function utilization(b: Budget): number {
  if (b.cap <= 0) return 0
  return b.spent / b.cap
}

/** Dollars left before the cap — never negative (an over-cap budget has 0 remaining). Pure. */
export function remaining(b: Budget): number {
  return Math.max(0, b.cap - b.spent)
}

/**
 * The derived STATUS — the whole point of a budget surface: 'over' once spend reaches the cap,
 * 'near' once it crosses the alert threshold, else 'under'. Pure + total; boundary cases
 * (exactly at cap, exactly at threshold, zero cap) are unit-proven.
 */
export function statusOf(b: Budget): BudgetStatus {
  if (b.cap > 0 && b.spent >= b.cap) return 'over'
  if (b.cap > 0 && b.spent >= b.cap * b.alertAt) return 'near'
  return 'under'
}

/** Count budgets by scope (for the stat strip + per-scope filter counts). Pure. */
export function scopeCounts(budgets: Budget[]): Record<BudgetScope, number> {
  const counts: Record<BudgetScope, number> = { agent: 0, workspace: 0, gadget: 0, account: 0 }
  for (const b of budgets) counts[b.scope]++
  return counts
}

/** Sum of every cap (total monthly ceiling). Pure. */
export function totalCap(budgets: Budget[]): number {
  return budgets.reduce((s, b) => s + b.cap, 0)
}

/** Sum of every month-to-date spend. Pure. */
export function totalSpent(budgets: Budget[]): number {
  return budgets.reduce((s, b) => s + b.spent, 0)
}

/** How many budgets are over their cap (the stat-strip alarm number). Pure. */
export function overCount(budgets: Budget[]): number {
  return budgets.filter((b) => statusOf(b) === 'over').length
}

/** How many budgets are in the near-cap warning band. Pure. */
export function nearCount(budgets: Budget[]): number {
  return budgets.filter((b) => statusOf(b) === 'near').length
}

/**
 * Filter by scope ('all' = no scope filter) + a free-text query (case-insensitive substring over the
 * name + the scope label). Order is preserved. Pure — the interactive surface is this one function.
 */
export function filterBudgets(budgets: Budget[], scope: BudgetScope | 'all', query: string): Budget[] {
  const q = query.trim().toLowerCase()
  return budgets.filter((b) => {
    if (scope !== 'all' && b.scope !== scope) return false
    if (!q) return true
    return `${b.name} ${SCOPE_META[b.scope].label}`.toLowerCase().includes(q)
  })
}

/** Format a USD amount for display ($1,234; cents only for small non-round sums). Pure. */
export function formatUsd(n: number): string {
  const abs = Math.abs(n)
  const digits = abs < 100 && !Number.isInteger(n) ? 2 : 0
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`
}

/**
 * Build a new budget from the composer: a fresh cap with 0 spent, an 80% alert threshold, and both
 * the name + cap BOUNDED (per the bound-keys lesson — a composer can't persist an unbounded string
 * or a runaway cap). Pure — the composer calls this; the test proves the clamps + the derived id.
 */
export function makeBudget(name: string, scope: BudgetScope, cap: number, period: string): Budget {
  const clean = name.trim().slice(0, MAX_NAME_LENGTH) || 'Untitled budget'
  const safeCap = Math.max(0, Math.min(MAX_CAP, Math.round(Number.isFinite(cap) ? cap : 0)))
  const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'budget'
  return {
    id: `b_${scope}_${slug}_${safeCap}`,
    name: clean,
    scope,
    cap: safeCap,
    spent: 0,
    alertAt: 0.8,
    period,
  }
}

// ─── Forward-looking governance (fire-275): the sparkline trajectory + the run-rate cap projection ───
// The utilization bar shows where a budget IS; these show where it's HEADED — the proactive guardrail
// (a budget at 46% today can still be on a trajectory to blow its cap mid-month). Both are pure +
// deterministic (seeded, no Math.random) so the sample sparkline never jitters and is unit-testable.

/** Points in a budget's MTD spend sparkline (≈ two weeks of a month). */
export const TRAJECTORY_POINTS = 12

/**
 * A tiny deterministic 0..1 sequence seeded by a string (FNV-1a hash → mulberry32). Stable across
 * renders, non-cryptographic — just enough to shape a believable, non-straight burn curve. Pure.
 */
function seededFloats(seed: string, n: number): number[] {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  let a = h >>> 0
  const out: number[] = []
  for (let i = 0; i < n; i++) {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    out.push(((t ^ (t >>> 14)) >>> 0) / 4294967296)
  }
  return out
}

/**
 * A deterministic daily CUMULATIVE spend trajectory of `points` values for a budget's sparkline — a
 * monotonic non-decreasing month-to-date burn curve that ENDS exactly at budget.spent, seeded by the
 * budget id (stable + unit-testable). Per-day increments vary (a believable curve, not a straight
 * line); a zero-spend budget is a flat zero line. Pure.
 */
export function spendTrajectory(b: Budget, points = TRAJECTORY_POINTS): number[] {
  if (points <= 0) return []
  if (b.spent <= 0) return new Array(points).fill(0)
  const weights = seededFloats(b.id, points).map((f) => 0.3 + f) // every day burns something positive
  const sum = weights.reduce((s, w) => s + w, 0)
  const out: number[] = []
  let cum = 0
  for (let i = 0; i < points; i++) {
    cum += (weights[i] / sum) * b.spent
    out.push(i === points - 1 ? b.spent : cum) // pin the final point to exactly spent
  }
  return out
}

export type CapProjectionStatus = 'idle' | 'over' | 'within' | 'beyond'
export type CapProjection = {
  status: CapProjectionStatus
  /** Day-of-month the run rate hits the cap, set only when status === 'within'. */
  projectedDay: number | null
  /** Neutral-text readout for the row (AA-safe — urgency lives on a graphical dot, never the words). */
  label: string
}

/** "Oct 2026" + 18 → "Oct 18"; falls back to "day N" when the period has no leading month token. */
function monthDayLabel(period: string, day: number): string {
  const month = period.trim().split(/\s+/)[0]
  return month ? `${month} ${day}` : `day ${day}`
}

/**
 * A RUN-RATE projection of when a budget hits its cap given the current day of the month — the
 * forward-looking guardrail the utilization bar can't show. Model: dailyRate = spent / dayOfMonth,
 * projectedDay = dayOfMonth + ceil(remaining / dailyRate). Statuses: 'over' (already at/over cap),
 * 'idle' (no cap set or no spend yet — nothing to project), 'within' (run rate hits the cap on/before
 * the last day → projectedDay set), 'beyond' (run rate stays under the cap all period). `dayOfMonth`/
 * `daysInMonth` are passed in (the route supplies the real date) so this stays pure + unit-testable.
 */
export function projectedCapHit(b: Budget, dayOfMonth: number, daysInMonth: number): CapProjection {
  if (b.cap <= 0) return { status: 'idle', projectedDay: null, label: 'No cap set' }
  if (b.spent >= b.cap) return { status: 'over', projectedDay: null, label: 'Over cap' }
  if (b.spent <= 0 || dayOfMonth <= 0) return { status: 'idle', projectedDay: null, label: 'No spend yet' }
  const dailyRate = b.spent / dayOfMonth
  const daysToCap = Math.ceil(remaining(b) / dailyRate)
  const projectedDay = dayOfMonth + daysToCap
  if (projectedDay <= daysInMonth) {
    return { status: 'within', projectedDay, label: `Projected cap · ${monthDayLabel(b.period, projectedDay)}` }
  }
  return { status: 'beyond', projectedDay: null, label: 'On track · under cap' }
}

// A representative set across every scope + all three statuses (1 over, 2 near, 4 under) so the stat
// strip, the status filter, and the row accents all have something to show. MTD spend chosen to land
// each budget in its band given its alertAt (see budgets.test.ts for the exact boundary assertions).
export const SAMPLE_BUDGETS: Budget[] = [
  { id: 'b_lead_scorer', name: 'Lead-scorer agent', scope: 'agent', cap: 200, spent: 173, alertAt: 0.8, period: 'Oct 2026' },
  { id: 'b_inbox_agent', name: 'Inbox triage agent', scope: 'agent', cap: 150, spent: 61, alertAt: 0.8, period: 'Oct 2026' },
  { id: 'b_growth_ws', name: 'Growth workspace', scope: 'workspace', cap: 1000, spent: 1042, alertAt: 0.8, period: 'Oct 2026' },
  { id: 'b_eng_ws', name: 'Engineering workspace', scope: 'workspace', cap: 1500, spent: 690, alertAt: 0.75, period: 'Oct 2026' },
  { id: 'b_click_counter', name: 'Click-counter gadget', scope: 'gadget', cap: 50, spent: 12, alertAt: 0.8, period: 'Oct 2026' },
  { id: 'b_booking', name: 'Booking agent gadget', scope: 'gadget', cap: 80, spent: 71, alertAt: 0.85, period: 'Oct 2026' },
  { id: 'b_account', name: 'Account total (all gadgets)', scope: 'account', cap: 5000, spent: 3120, alertAt: 0.9, period: 'Oct 2026' },
]
