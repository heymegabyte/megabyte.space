/**
 * Sandboxes data model + pure helpers (a NEW Resources panel). Cloudflare Sandboxes are the execution
 * ladder's T3 — isolated, ephemeral containers where the OS runs AI-GENERATED or untrusted code safely
 * (ULTIMATE-REQUIREMENTS §7 "Execution ladder: … T3 Sandbox …", §12 "Open Full IDE boots Sandbox —
 * code-server + xterm + Claude Code", §46 Sandbox cost metering, §50 sandboxed gadget instances). DISTINCT
 * from /compute (the T1 stateless Workers runtime OVERVIEW), /environments (persistent gadget-workspace
 * governance) and /browser-runs (T4 headless browser): this is the per-execution code-sandbox view —
 * language, status, resource usage, exit code. The route is a thin view; the derived logic (counts,
 * filtering, averages, the kill action) is pure + unit-proven in sandboxes.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE runs ("Preview · sample data"); the live binding (the account's real Sandbox
 * executions) is a later slice.
 */

export type SandboxLanguage = 'python' | 'node' | 'typescript' | 'bash'
export const LANGUAGE_META: Record<SandboxLanguage, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  python: { label: 'Python', dot: 'bg-kumo-brand' },
  node: { label: 'Node', dot: 'bg-kumo-success' },
  typescript: { label: 'TypeScript', dot: 'bg-kumo-warning' },
  bash: { label: 'Bash', dot: 'bg-kumo-inactive' },
}
export const LANGUAGES: SandboxLanguage[] = ['python', 'node', 'typescript', 'bash']

export type SandboxStatus = 'running' | 'succeeded' | 'failed' | 'timeout'
export const STATUS_META: Record<SandboxStatus, { label: string; dot: string }> = {
  running: { label: 'Running', dot: 'bg-kumo-brand' },
  succeeded: { label: 'Succeeded', dot: 'bg-kumo-success' },
  failed: { label: 'Failed', dot: 'bg-kumo-danger' },
  timeout: { label: 'Timeout', dot: 'bg-kumo-warning' },
}

export type SandboxRun = {
  id: string
  label: string // the entrypoint / script name
  language: SandboxLanguage
  status: SandboxStatus
  durationMs: number
  cpuMs: number
  memMb: number
  exitCode: number | null // null while running
  trigger: string // the agent / automation that spawned it
  output: string // captured stdout/stderr (console tail) — shown in the per-run expand
}

/** Count runs by language (per-language filter counts). Pure. */
export function languageCounts(runs: SandboxRun[]): Record<SandboxLanguage, number> {
  const c: Record<SandboxLanguage, number> = { python: 0, node: 0, typescript: 0, bash: 0 }
  for (const r of runs) c[r.language]++
  return c
}

/** Count runs by status (stat strip: running / failed). Pure. */
export function statusCounts(runs: SandboxRun[]): Record<SandboxStatus, number> {
  const c: Record<SandboxStatus, number> = { running: 0, succeeded: 0, failed: 0, timeout: 0 }
  for (const r of runs) c[r.status]++
  return c
}

/**
 * Filter by language ('all' = no language filter) + a free-text query (case-insensitive over label +
 * trigger). Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterRuns(runs: SandboxRun[], language: SandboxLanguage | 'all', query: string): SandboxRun[] {
  const q = query.trim().toLowerCase()
  return runs.filter((r) => {
    if (language !== 'all' && r.language !== language) return false
    if (!q) return true
    return `${r.label} ${r.trigger}`.toLowerCase().includes(q)
  })
}

/** Mean run duration (ms), rounded (0 for an empty list). Pure. */
export function avgDurationMs(runs: SandboxRun[]): number {
  if (runs.length === 0) return 0
  return Math.round(runs.reduce((sum, r) => sum + r.durationMs, 0) / runs.length)
}

/**
 * Apply a kill: any RUNNING run whose id is in `ids` transitions to 'failed' with exit code 137 (SIGKILL).
 * Non-running runs are untouched. Pure — the per-run Kill button runs through this.
 */
export function applyKill(runs: SandboxRun[], ids: string[]): SandboxRun[] {
  const kill = new Set(ids)
  return runs.map((r) =>
    kill.has(r.id) && r.status === 'running' ? { ...r, status: 'failed' as SandboxStatus, exitCode: 137 } : r,
  )
}

/** Format a duration (ms): 1_240 → "1.2s" · 890 → "890ms" · 30_000 → "30.0s". Pure. */
export function fmtDuration(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`
}

/** Line count of a run's captured console output (0 for empty/whitespace) — the expand toggle's "N lines". Pure. */
export function outputLineCount(output: string): number {
  const t = output.trim()
  return t === '' ? 0 : t.split('\n').length
}

export const SAMPLE_RUNS: SandboxRun[] = [
  { id: 'sb1', label: 'parse-invoice.py', language: 'python', status: 'succeeded', durationMs: 1240, cpuMs: 980, memMb: 64, exitCode: 0, trigger: 'Data Agent', output: 'Parsed 3 line items\nSubtotal: $3,900.00  tax: $310.00\nTotal: $4,210.00\nWrote invoice.json (1.2 KB)\nDone in 1.24s' },
  { id: 'sb2', label: 'scrape-transform.ts', language: 'typescript', status: 'running', durationMs: 4200, cpuMs: 3100, memMb: 128, exitCode: null, trigger: 'Browser Agent', output: 'Fetching 24 pages…\n[12/24] transformed\n[13/24] transformed\n[14/24] transformed' },
  { id: 'sb3', label: 'resize-images.sh', language: 'bash', status: 'succeeded', durationMs: 890, cpuMs: 720, memMb: 48, exitCode: 0, trigger: 'Media Agent', output: '+ find ./in -name "*.png"\nResizing 18 images → webp @ 1600w\n18/18 done\nSaved 2.4 MB (−61%)' },
  { id: 'sb4', label: 'train-classifier.py', language: 'python', status: 'failed', durationMs: 2100, cpuMs: 1900, memMb: 512, exitCode: 1, trigger: 'ML Agent', output: 'Loading dataset (12,840 rows)…\nTraceback (most recent call last):\n  File "train.py", line 42, in <module>\n    model.fit(X, y)\nValueError: Input X contains NaN' },
  { id: 'sb5', label: 'webhook-handler.js', language: 'node', status: 'timeout', durationMs: 30000, cpuMs: 29000, memMb: 96, exitCode: 124, trigger: 'Automation', output: 'Listening on :8787\nProcessing webhook batch (500 events)…\n[sandbox] killed: wall-clock limit 30s exceeded' },
  { id: 'sb6', label: 'gen-report.py', language: 'python', status: 'succeeded', durationMs: 650, cpuMs: 540, memMb: 72, exitCode: 0, trigger: 'Research Agent', output: 'Querying metrics (7-day window)…\nRendered report.pdf (3 pages)\nDone in 0.65s' },
  { id: 'sb7', label: 'render-chart.py', language: 'python', status: 'running', durationMs: 800, cpuMs: 600, memMb: 80, exitCode: null, trigger: 'Analytics Agent', output: 'Loading matplotlib…\nRendering chart 2/5' },
]
