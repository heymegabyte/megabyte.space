import { describe, expect, it } from 'vitest'
import {
  LEVELS,
  LEVEL_META,
  SAMPLE_LOGS,
  type LogEntry,
  filterLogs,
  levelCounts,
  uniqueSources,
} from './logs'

/**
 * Logs pure helpers — the derived logic behind the /logs demo surface. Extracted + unit-tested per
 * the "pure-logic unit test beats mutable-account verify" lesson: level counts, filtering, and the
 * source count are deterministic + provable here; the live surface is covered by verify-logs.
 */

const mk = (level: LogEntry['level'], source: string, message: string, requestId?: string): LogEntry => ({
  id: Math.random().toString(36).slice(2),
  ts: '00:00:00.000',
  level,
  source,
  message,
  requestId,
})

describe('levelCounts', () => {
  it('counts lines by level', () => {
    const logs = [mk('info', 'a', 'x'), mk('info', 'b', 'y'), mk('error', 'c', 'z'), mk('warn', 'd', 'w')]
    expect(levelCounts(logs)).toEqual({ debug: 0, info: 2, warn: 1, error: 1 })
  })
  it('is all-zero for an empty stream', () => {
    expect(levelCounts([])).toEqual({ debug: 0, info: 0, warn: 0, error: 0 })
  })
})

describe('uniqueSources', () => {
  it('counts distinct emitting sources', () => {
    const logs = [mk('info', 'router', 'x'), mk('info', 'router', 'y'), mk('warn', 'scheduler', 'z')]
    expect(uniqueSources(logs)).toBe(2)
  })
})

describe('filterLogs', () => {
  const logs = [
    mk('info', 'router', 'GET /gadgets 200', 'req_1'),
    mk('error', 'lead-scorer', 'Anthropic 529 overloaded', 'req_1'),
    mk('warn', 'inbox-agent', 'rate limit 80%'),
    mk('debug', 'scheduler', 'cron tick'),
  ]
  it("level 'all' + empty query returns everything, order preserved", () => {
    expect(filterLogs(logs, 'all', '')).toHaveLength(4)
    expect(filterLogs(logs, 'all', '')[0].source).toBe('router')
  })
  it('filters by exact level', () => {
    expect(filterLogs(logs, 'error', '').map((l) => l.source)).toEqual(['lead-scorer'])
    expect(filterLogs(logs, 'debug', '')).toHaveLength(1)
  })
  it('query matches source + message case-insensitively', () => {
    expect(filterLogs(logs, 'all', 'ANTHROPIC')).toHaveLength(1)
    expect(filterLogs(logs, 'all', 'agent').map((l) => l.source)).toEqual(['inbox-agent'])
  })
  it('query matches requestId (groups one run)', () => {
    expect(filterLogs(logs, 'all', 'req_1')).toHaveLength(2)
  })
  it('combines level + query (AND)', () => {
    expect(filterLogs(logs, 'error', 'req_1')).toHaveLength(1)
    expect(filterLogs(logs, 'info', 'overloaded')).toHaveLength(0)
  })
  it('trims whitespace-only queries to no-op', () => {
    expect(filterLogs(logs, 'all', '   ')).toHaveLength(4)
  })
})

describe('metadata', () => {
  it('has a bg-kumo dot + label for every level, ranked ascending', () => {
    for (const lv of LEVELS) {
      expect(LEVEL_META[lv].dot).toMatch(/^bg-kumo-/)
      expect(LEVEL_META[lv].label.length).toBeGreaterThan(0)
      expect(['none', 'muted', 'warning', 'danger']).toContain(LEVEL_META[lv].accent)
    }
    expect(LEVELS.map((l) => LEVEL_META[l].rank)).toEqual([0, 1, 2, 3])
    // warn/error are the attention rows (colored left-border); debug/info stay quiet (fire-243)
    expect(LEVEL_META.error.accent).toBe('danger')
    expect(LEVEL_META.warn.accent).toBe('warning')
    expect(LEVEL_META.info.accent).toBe('none')
  })
  it('SAMPLE_LOGS is a realistic multi-source stream with every level present', () => {
    expect(uniqueSources(SAMPLE_LOGS)).toBeGreaterThanOrEqual(5)
    const c = levelCounts(SAMPLE_LOGS)
    for (const lv of LEVELS) expect(c[lv]).toBeGreaterThan(0)
  })
})
