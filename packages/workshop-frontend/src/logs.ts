/**
 * Logs data model + pure helpers (the live runtime-logs surface — PROJECTSITES-ABSORPTION § Admin
 * "what an admin can see live", and the ResourcesPanel "Logs" card). Every gadget run streams
 * console output + structured events; this surface tails them with level + search filters so you can
 * watch what the edge is doing in real time. The route (routes/logs.tsx) is a thin view over this;
 * the derived logic (level counts, filtering, source count) is pure + unit-proven in logs.test.ts.
 *
 * DEMO-LEVEL + HONEST: a SAMPLE stream (clearly labeled "Preview · sample stream"); the live bridge
 * (Workers Logs / tail Worker streamed over a WebSocket per run) is a later slice.
 */

import type { RowAccent } from './surfaceAccent'

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

// Accent lives on the DOT + a per-severity row LEFT-BORDER (both graphical) + the severity rank;
// labels + messages render in neutral text tokens (AA in BOTH themes — small colored text fails
// light-mode contrast, see memory kumo-accent-text-not-aa-in-light). debug = muted (inactive),
// info = brand (quiet — no row accent), warn/error = status (the attention rows get the border).
export const LEVEL_META: Record<LogLevel, { label: string; dot: string; rank: number; accent: RowAccent }> = {
  debug: { label: 'Debug', dot: 'bg-kumo-inactive', rank: 0, accent: 'none' },
  info: { label: 'Info', dot: 'bg-kumo-brand', rank: 1, accent: 'none' },
  warn: { label: 'Warn', dot: 'bg-kumo-warning', rank: 2, accent: 'warning' },
  error: { label: 'Error', dot: 'bg-kumo-danger', rank: 3, accent: 'danger' },
}

export const LEVELS: LogLevel[] = ['debug', 'info', 'warn', 'error']

export type LogEntry = {
  id: string
  ts: string // wall-clock HH:MM:SS.mmm (demo stream — a real tail would carry an epoch)
  level: LogLevel
  source: string // the gadget / worker that emitted the line
  message: string
  requestId?: string
}

/** Count lines by level (for the stat strip + per-level filter counts). Pure. */
export function levelCounts(logs: LogEntry[]): Record<LogLevel, number> {
  const counts: Record<LogLevel, number> = { debug: 0, info: 0, warn: 0, error: 0 }
  for (const l of logs) counts[l.level]++
  return counts
}

/** Distinct emitting sources (for the "Sources" stat). Pure. */
export function uniqueSources(logs: LogEntry[]): number {
  return new Set(logs.map((l) => l.source)).size
}

/**
 * Filter the stream by level ('all' = no level filter) + a free-text query (case-insensitive
 * substring over source + message + requestId). Order is preserved. Pure — the whole interactive
 * surface is this one function, so it's exhaustively unit-tested.
 */
export function filterLogs(logs: LogEntry[], level: LogLevel | 'all', query: string): LogEntry[] {
  const q = query.trim().toLowerCase()
  return logs.filter((l) => {
    if (level !== 'all' && l.level !== level) return false
    if (!q) return true
    return `${l.source} ${l.message} ${l.requestId ?? ''}`.toLowerCase().includes(q)
  })
}

// A representative tail: multiple gadgets/workers, levels distributed, request-correlated lines so a
// search by requestId groups a single run. Newest first (a tail renders top-down).
export const SAMPLE_LOGS: LogEntry[] = [
  { id: 'l1', ts: '14:02:51.203', level: 'info', source: 'router', message: 'GET /gadgets/click-counter 200 in 11ms', requestId: 'req_9f2a' },
  { id: 'l2', ts: '14:02:50.988', level: 'error', source: 'lead-scorer', message: 'Anthropic 529 overloaded — retrying in 400ms (attempt 1/3)', requestId: 'req_9f2a' },
  { id: 'l3', ts: '14:02:50.774', level: 'info', source: 'lead-scorer', message: 'scoring submission #4821 (model: deepseek-chat)', requestId: 'req_9f2a' },
  { id: 'l4', ts: '14:02:48.512', level: 'warn', source: 'inbox-agent', message: 'rate limit 80% on resend — throttling batch to 4/s' },
  { id: 'l5', ts: '14:02:47.339', level: 'info', source: 'inbox-agent', message: 'classified thread as "billing question" → routed to Agent', requestId: 'req_7c10' },
  { id: 'l6', ts: '14:02:46.001', level: 'debug', source: 'scheduler', message: 'cron tick: 2 automations due, 0 skipped' },
  { id: 'l7', ts: '14:02:44.870', level: 'info', source: 'booking-agent', message: 'held slot Tue 10:00 for lead "Acme Corp" (expires 15m)', requestId: 'req_5b31' },
  { id: 'l8', ts: '14:02:43.218', level: 'error', source: 'click-counter', message: 'D1_ERROR: no such column: visits_v2 — migration 0007 not applied', requestId: 'req_2d44' },
  { id: 'l9', ts: '14:02:41.655', level: 'warn', source: 'router', message: 'slow response 842ms on /api/inbox/threads (p95 budget 500ms)' },
  { id: 'l10', ts: '14:02:40.102', level: 'info', source: 'booking-agent', message: 'sent confirmation email via SES (id: 0100018f…)', requestId: 'req_5b31' },
  { id: 'l11', ts: '14:02:38.447', level: 'debug', source: 'lead-scorer', message: 'prompt tokens=1204 completion=86 cost=$0.0003' },
  { id: 'l12', ts: '14:02:37.009', level: 'info', source: 'scheduler', message: 'automation "weekly-digest" queued 312 recipients' },
  { id: 'l13', ts: '14:02:35.771', level: 'warn', source: 'click-counter', message: 'KV read miss for key "count:global" — falling back to D1' },
  { id: 'l14', ts: '14:02:34.330', level: 'info', source: 'inbox-agent', message: 'drafted reply (awaiting approval) for thread #882', requestId: 'req_7c10' },
  { id: 'l15', ts: '14:02:32.918', level: 'debug', source: 'router', message: 'cache HIT /assets/index-8f3a.js (edge, age 41s)' },
  { id: 'l16', ts: '14:02:31.544', level: 'error', source: 'browser-agent', message: 'navigation timeout after 30s on checkout.example.com — run paused for HITL', requestId: 'req_1a90' },
  { id: 'l17', ts: '14:02:29.880', level: 'info', source: 'browser-agent', message: 'started browser run "verify-pricing" (session bb_4421)', requestId: 'req_1a90' },
  { id: 'l18', ts: '14:02:28.147', level: 'info', source: 'router', message: 'POST /api/auth/session 200 in 23ms' },
]
