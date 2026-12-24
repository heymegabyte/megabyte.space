/**
 * Compute data model + pure helpers (the edge-runtime surface — the ResourcesPanel "Compute" card:
 * "The edge runtime that runs the gadget · Cloudflare Workers · global"). Each gadget runs as a
 * Worker; this surface shows per-Worker invocations, CPU time (p50/p95), error rate, regions and a
 * request trend. The route (routes/compute.tsx) is a thin view over this; the derived logic (error
 * rate, averages, totals, filtering) is pure + unit-proven in compute.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE workers (clearly labeled "Preview · sample data"); the live bridge
 * (Workers Analytics Engine / GraphQL for real invocations + CPU + errors) is a later slice.
 */

import type { RowAccent } from './surfaceAccent'

export type ComputeStatus = 'healthy' | 'throttled' | 'erroring'

// Accent on the DOT (graphical); labels render in neutral text (AA both themes — small colored text
// fails light-mode contrast, see memory kumo-accent-text-not-aa-in-light). `accent` is the shared
// per-row LEFT-BORDER vocabulary (surfaceAccent.ts) — identical to Logs/Domains/Queues so attention
// rows (erroring/throttled workers) read the same across every Operate list. healthy = quiet.
export const STATUS_META: Record<ComputeStatus, { label: string; dot: string; rank: number; accent: RowAccent }> = {
  healthy: { label: 'Healthy', dot: 'bg-kumo-success', rank: 0, accent: 'none' },
  throttled: { label: 'Throttled', dot: 'bg-kumo-warning', rank: 1, accent: 'warning' },
  erroring: { label: 'Erroring', dot: 'bg-kumo-danger', rank: 2, accent: 'danger' },
}

export const STATUSES: ComputeStatus[] = ['healthy', 'throttled', 'erroring']

export type WorkerCompute = {
  id: string
  name: string // the gadget / worker name
  invocations24h: number
  cpuP50ms: number
  cpuP95ms: number
  errors24h: number
  regions: number
  status: ComputeStatus
  trend: number[] // last-N request volume (for a sparkline)
}

/** Error rate as a percentage (0 when no invocations). Pure + div-by-zero safe. */
export function errorRate(w: WorkerCompute): number {
  if (w.invocations24h <= 0) return 0
  return Math.round((w.errors24h / w.invocations24h) * 1000) / 10 // 1 decimal
}

/** Count workers by status (for the stat strip + per-status filter counts). Pure. */
export function statusCounts(workers: WorkerCompute[]): Record<ComputeStatus, number> {
  const counts: Record<ComputeStatus, number> = { healthy: 0, throttled: 0, erroring: 0 }
  for (const w of workers) counts[w.status]++
  return counts
}

/** Total invocations across all workers (24h). Pure. */
export function totalInvocations(workers: WorkerCompute[]): number {
  return workers.reduce((n, w) => n + w.invocations24h, 0)
}

/** Total errors across all workers (24h). Pure. */
export function totalErrors(workers: WorkerCompute[]): number {
  return workers.reduce((n, w) => n + w.errors24h, 0)
}

/** Mean p95 CPU time across workers, rounded (0 for an empty list). Pure. */
export function avgP95(workers: WorkerCompute[]): number {
  if (workers.length === 0) return 0
  return Math.round(workers.reduce((n, w) => n + w.cpuP95ms, 0) / workers.length)
}

/**
 * Filter by status ('all' = no status filter) + a free-text query (case-insensitive substring over
 * the worker name). Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterCompute(workers: WorkerCompute[], status: ComputeStatus | 'all', query: string): WorkerCompute[] {
  const q = query.trim().toLowerCase()
  return workers.filter((w) => {
    if (status !== 'all' && w.status !== status) return false
    if (!q) return true
    return w.name.toLowerCase().includes(q)
  })
}

/** A minimal gadget shape — only what the live DEPTH band reads (from listWorkspaces). */
export type GadgetLike = { title: string }

export type ComputeWorkersSummary = {
  headline: string
  sub: string
  state: 'loading' | 'unavailable' | 'empty' | 'running'
}

/**
 * Summarize the user's REAL gadgets (AuthenticatedApi.listWorkspaces) into the live DEPTH band that deepens
 * this surface's own "Workers" stat: each gadget is deployed as a Cloudflare Worker, so these are the
 * workers that ACTUALLY run (vs the sample per-worker runtime metrics below). This is the RUNTIME lens on
 * the user's workspaces — DISTINCT from /environments' GOVERNANCE lens on the same gadgets. Fail-soft:
 * loading (not yet resolved) / unavailable (null after load — the RPC failed, never a misleading "0
 * workers") / empty (no gadgets yet) / running (N + up-to-4 names + "+N more"). Pure (same band shape as
 * /knowledge summarizeKnowledgeSources + /sources summarizeConnectedSources); the sample runtime detail
 * stays sample (augment-not-replace).
 */
export function summarizeComputeWorkers(gadgets: GadgetLike[] | null, loaded: boolean): ComputeWorkersSummary {
  if (!loaded) return { headline: 'Checking your workers…', sub: 'Reading the workspaces deployed as Workers', state: 'loading' }
  if (!gadgets) return { headline: 'Workers unavailable', sub: 'Could not read your deployed workers right now', state: 'unavailable' }
  if (gadgets.length === 0) return { headline: 'No workers deployed yet', sub: 'Build a gadget — it deploys as a Cloudflare Worker', state: 'empty' }
  const names = gadgets.map((g) => g.title).filter(Boolean)
  const shown = names.slice(0, 4).join(' · ')
  const extra = names.length > 4 ? ` +${names.length - 4} more` : ''
  const noun = gadgets.length === 1 ? 'worker' : 'workers'
  return { headline: `${gadgets.length} ${noun} running`, sub: `${shown}${extra}` || 'Your workspaces, deployed to the edge', state: 'running' }
}

export const SAMPLE_WORKERS: WorkerCompute[] = [
  { id: 'w1', name: 'click-counter', invocations24h: 128_400, cpuP50ms: 3, cpuP95ms: 9, errors24h: 12, regions: 310, status: 'healthy', trend: [52, 61, 48, 73, 67, 85, 92] },
  { id: 'w2', name: 'lead-scorer', invocations24h: 42_900, cpuP50ms: 41, cpuP95ms: 180, errors24h: 540, regions: 210, status: 'erroring', trend: [40, 42, 38, 45, 60, 58, 44] },
  { id: 'w3', name: 'inbox-agent', invocations24h: 88_100, cpuP50ms: 12, cpuP95ms: 48, errors24h: 44, regions: 280, status: 'healthy', trend: [70, 72, 68, 80, 78, 90, 88] },
  { id: 'w4', name: 'media-orchestrator', invocations24h: 15_200, cpuP50ms: 88, cpuP95ms: 240, errors24h: 20, regions: 120, status: 'throttled', trend: [30, 35, 48, 52, 50, 46, 40] },
  { id: 'w5', name: 'booking-agent', invocations24h: 23_700, cpuP50ms: 9, cpuP95ms: 32, errors24h: 6, regions: 190, status: 'healthy', trend: [20, 22, 25, 28, 30, 27, 24] },
  { id: 'w6', name: 'scheduler', invocations24h: 6_040, cpuP50ms: 5, cpuP95ms: 14, errors24h: 0, regions: 1, status: 'healthy', trend: [8, 8, 9, 10, 9, 8, 9] },
]
