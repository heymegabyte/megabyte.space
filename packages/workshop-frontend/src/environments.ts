/**
 * Environments data model + pure helpers — the Coder-inspired workspace-GOVERNANCE surface (a NEW
 * Resources panel). Brian (2026-10-06) asked to source inspiration from Coder: templated, ephemeral,
 * GOVERNED cloud workspaces with an explicit lifecycle (provision → run → autostop-when-idle → delete),
 * per-workspace resource QUOTAS, and COST governance (budget caps). Each OS gadget-workspace runs in such
 * an environment; this is the ops/governance VIEW of them — DISTINCT from /workspaces (the gadget list you
 * open), /compute (stateless runtime overview), and /billing (account-wide spend). The route is a thin
 * view; the derived logic (lifecycle counts, quota status, autostop ETA, budget math, at-risk, stop-idle)
 * is pure + unit-proven in environments.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE environments (clearly labeled "Preview · sample data"); the live bridge
 * (real per-workspace provisioning + idle timers + quota metering) is a later slice.
 */

// The Coder lifecycle: provision → run → autostop-when-idle (the cost-saving terminal state here).
export type EnvLifecycle = 'provisioning' | 'running' | 'idle' | 'autostopped'

// Accent on the DOT (graphical); labels render in neutral text (AA both themes).
export const LIFECYCLE_META: Record<EnvLifecycle, { label: string; dot: string }> = {
  provisioning: { label: 'Provisioning', dot: 'bg-kumo-brand' },
  running: { label: 'Running', dot: 'bg-kumo-success' },
  idle: { label: 'Idle', dot: 'bg-kumo-warning' },
  autostopped: { label: 'Autostopped', dot: 'bg-kumo-inactive' },
}

// Display order for the filter pills (the lifecycle left→right).
export const LIFECYCLES: EnvLifecycle[] = ['provisioning', 'running', 'idle', 'autostopped']

export type EnvironmentItem = {
  id: string
  name: string // the workspace / gadget this environment runs
  template: string // Coder "environment-as-code" template the env provisioned from
  lifecycle: EnvLifecycle
  cpuPct: number // CPU quota usage, 0-100
  memPct: number // memory quota usage, 0-100
  storageGb: number // storage used
  storageCapGb: number // storage quota (GB)
  idleMin: number // minutes idle (0 when running / provisioning)
  autostopMin: number // the autostop-idle threshold in minutes (0 = autostop disabled)
  costMtd: number // cost month-to-date (USD)
  budgetCap: number // monthly budget cap (USD); 0 = no cap
  lastActive: string // relative time
}

/** Count environments by lifecycle (stat strip + per-lifecycle filter counts). Pure. */
export function lifecycleCounts(envs: EnvironmentItem[]): Record<EnvLifecycle, number> {
  const c: Record<EnvLifecycle, number> = { provisioning: 0, running: 0, idle: 0, autostopped: 0 }
  for (const e of envs) c[e.lifecycle]++
  return c
}

/**
 * Filter by lifecycle ('all' = no lifecycle filter) + a free-text query (case-insensitive substring over
 * name + template). Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterEnvironments(envs: EnvironmentItem[], lifecycle: EnvLifecycle | 'all', query: string): EnvironmentItem[] {
  const q = query.trim().toLowerCase()
  return envs.filter((e) => {
    if (lifecycle !== 'all' && e.lifecycle !== lifecycle) return false
    if (!q) return true
    return `${e.name} ${e.template}`.toLowerCase().includes(q)
  })
}

/** Storage used as a % of the storage quota. Div-0-safe (no cap → 0). Pure. */
export function storagePct(env: EnvironmentItem): number {
  if (env.storageCapGb <= 0) return 0
  return Math.min(100, Math.round((env.storageGb / env.storageCapGb) * 100))
}

/** The env's headline quota pressure = the highest of CPU / memory / storage %. Pure. */
export function peakQuotaPct(env: EnvironmentItem): number {
  return Math.max(env.cpuPct, env.memPct, storagePct(env))
}

export type QuotaStatus = 'ok' | 'warn' | 'over'
/** Quota pressure band: <75 ok · 75-89 warn · ≥90 over (drives the quota-bar color + at-risk). Pure. */
export function quotaStatus(pct: number): QuotaStatus {
  if (pct >= 90) return 'over'
  if (pct >= 75) return 'warn'
  return 'ok'
}

/** Spend as a % of the budget cap. Div-0-safe (no cap → 0). Pure. */
export function budgetPct(env: EnvironmentItem): number {
  if (env.budgetCap <= 0) return 0
  return Math.round((env.costMtd / env.budgetCap) * 100)
}

/** Over its monthly budget cap? (Only meaningful when a cap is set.) Pure. */
export function isOverBudget(env: EnvironmentItem): boolean {
  return env.budgetCap > 0 && env.costMtd >= env.budgetCap
}

/**
 * Minutes until this env autostops for being idle — the Coder autostop-idle governance signal. Only idle
 * envs with autostop enabled have a countdown; everything else returns null. Pure.
 */
export function autostopEtaMin(env: EnvironmentItem): number | null {
  if (env.lifecycle !== 'idle' || env.autostopMin <= 0) return null
  return Math.max(0, env.autostopMin - env.idleMin)
}

/** Total month-to-date spend across all environments (USD). Pure. */
export function totalCostMtd(envs: EnvironmentItem[]): number {
  return Math.round(envs.reduce((sum, e) => sum + e.costMtd, 0) * 100) / 100
}

/** Governance alert count: environments over their quota OR over their budget cap. Pure. */
export function atRiskCount(envs: EnvironmentItem[]): number {
  return envs.filter((e) => isOverBudget(e) || quotaStatus(peakQuotaPct(e)) === 'over').length
}

/**
 * Apply a "stop idle" governance action: any env whose id is in `stoppedIds` and is currently `idle`
 * transitions to `autostopped` (idle timer pushed past its threshold, quotas drop to 0 — it's no longer
 * running). Non-idle envs are untouched. Pure — the interactive Stop-idle button runs through this.
 */
export function applyStops(envs: EnvironmentItem[], stoppedIds: string[]): EnvironmentItem[] {
  const stop = new Set(stoppedIds)
  return envs.map((e) =>
    stop.has(e.id) && e.lifecycle === 'idle'
      ? { ...e, lifecycle: 'autostopped' as EnvLifecycle, cpuPct: 0, memPct: 0, idleMin: Math.max(e.idleMin, e.autostopMin) }
      : e,
  )
}

/** Format a USD amount for display ($1,234.50). Pure. */
export function fmtUsd(n: number): string {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/**
 * Summarize the user's REAL workspaces (gadgets from listWorkspaces) into the live band: count + total AI
 * spend-to-date + titles. Each real gadget runs in a governed environment; this is the DEPTH data point
 * (real) above the sample governance list. Div-0/undefined-safe. Pure — unit-proven in the test.
 */
export type WorkspaceSummary = { count: number; totalCost: number; titles: string[] }
export function summarizeWorkspaces(gadgets: { title: string; totalCost?: number }[]): WorkspaceSummary {
  return {
    count: gadgets.length,
    totalCost: Math.round(gadgets.reduce((sum, g) => sum + (g.totalCost ?? 0), 0) * 100) / 100,
    titles: gadgets.map((g) => g.title),
  }
}

export const SAMPLE_ENVIRONMENTS: EnvironmentItem[] = [
  { id: 'e1', name: 'lead-scorer', template: 'node-edge', lifecycle: 'running', cpuPct: 42, memPct: 55, storageGb: 1.2, storageCapGb: 5, idleMin: 0, autostopMin: 30, costMtd: 38.4, budgetCap: 100, lastActive: 'just now' },
  { id: 'e2', name: 'churn-winback', template: 'python-ml', lifecycle: 'running', cpuPct: 88, memPct: 91, storageGb: 8.1, storageCapGb: 10, idleMin: 0, autostopMin: 30, costMtd: 142.1, budgetCap: 150, lastActive: '2m ago' },
  { id: 'e3', name: 'invoice-parser', template: 'node-edge', lifecycle: 'idle', cpuPct: 4, memPct: 12, storageGb: 0.4, storageCapGb: 5, idleMin: 18, autostopMin: 30, costMtd: 21.75, budgetCap: 50, lastActive: '18m ago' },
  { id: 'e4', name: 'docs-rag', template: 'python-ml', lifecycle: 'idle', cpuPct: 2, memPct: 8, storageGb: 3.3, storageCapGb: 10, idleMin: 27, autostopMin: 30, costMtd: 61.2, budgetCap: 60, lastActive: '27m ago' },
  { id: 'e5', name: 'image-gen', template: 'gpu-worker', lifecycle: 'autostopped', cpuPct: 0, memPct: 0, storageGb: 2.0, storageCapGb: 20, idleMin: 240, autostopMin: 60, costMtd: 88.0, budgetCap: 200, lastActive: '4h ago' },
  { id: 'e6', name: 'booking-agent', template: 'node-edge', lifecycle: 'autostopped', cpuPct: 0, memPct: 0, storageGb: 0.9, storageCapGb: 5, idleMin: 180, autostopMin: 60, costMtd: 12.3, budgetCap: 50, lastActive: '3h ago' },
  { id: 'e7', name: 'analytics-etl', template: 'python-ml', lifecycle: 'provisioning', cpuPct: 0, memPct: 0, storageGb: 0, storageCapGb: 10, idleMin: 0, autostopMin: 30, costMtd: 0, budgetCap: 80, lastActive: 'just now' },
]
