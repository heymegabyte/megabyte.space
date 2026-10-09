import { describe, expect, it } from 'vitest'
import {
  SAMPLE_RUNS,
  LANGUAGES,
  type SandboxRun,
  applyKill,
  avgDurationMs,
  filterRuns,
  fmtDuration,
  languageCounts,
  outputLineCount,
  statusCounts,
} from './sandboxes'

/**
 * Sandboxes pure helpers — the derived logic behind the code-execution demo. Extracted + unit-tested per
 * the "pure-logic unit test beats mutable-account verify" lesson: counts, filtering, the average duration
 * and the kill action are deterministic + provable here; the live surface is covered by verify-sandboxes.
 */

const mk = (over: Partial<SandboxRun>): SandboxRun => ({
  id: 'x',
  label: 'run.py',
  language: 'python',
  status: 'running',
  durationMs: 1000,
  cpuMs: 800,
  memMb: 64,
  exitCode: null,
  trigger: 'Agent',
  output: '',
  ...over,
})

describe('languageCounts', () => {
  it('counts every run by language', () => {
    expect(languageCounts(SAMPLE_RUNS)).toEqual({ python: 4, node: 1, typescript: 1, bash: 1 })
  })
  it('zero-fills every language for an empty list', () => {
    const c = languageCounts([])
    for (const l of LANGUAGES) expect(c[l]).toBe(0)
  })
})

describe('statusCounts', () => {
  it('counts running / succeeded / failed / timeout', () => {
    expect(statusCounts(SAMPLE_RUNS)).toEqual({ running: 2, succeeded: 3, failed: 1, timeout: 1 })
  })
})

describe('filterRuns', () => {
  it("returns everything for 'all' + empty query", () => {
    expect(filterRuns(SAMPLE_RUNS, 'all', '')).toHaveLength(SAMPLE_RUNS.length)
  })
  it('narrows to a single language', () => {
    const py = filterRuns(SAMPLE_RUNS, 'python', '')
    expect(py).toHaveLength(4)
    expect(py.every((r) => r.language === 'python')).toBe(true)
  })
  it('matches label / trigger, case-insensitively', () => {
    expect(filterRuns(SAMPLE_RUNS, 'all', 'WEBHOOK').map((r) => r.id)).toEqual(['sb5'])
    expect(filterRuns(SAMPLE_RUNS, 'all', 'ml agent').map((r) => r.id)).toEqual(['sb4'])
  })
  it('intersects language + query', () => {
    expect(filterRuns(SAMPLE_RUNS, 'python', 'webhook')).toHaveLength(0)
    expect(filterRuns(SAMPLE_RUNS, 'node', 'webhook').map((r) => r.id)).toEqual(['sb5'])
  })
  it('preserves order', () => {
    expect(filterRuns(SAMPLE_RUNS, 'all', '').map((r) => r.id)).toEqual(SAMPLE_RUNS.map((r) => r.id))
  })
})

describe('avgDurationMs', () => {
  it('averages run duration, rounded', () => {
    // (1240+4200+890+2100+30000+650+800)/7 = 5697.1 → 5697
    expect(avgDurationMs(SAMPLE_RUNS)).toBe(5697)
  })
  it('is div-0-safe for an empty list', () => {
    expect(avgDurationMs([])).toBe(0)
  })
})

describe('applyKill', () => {
  it('kills a running run → failed with exit 137', () => {
    const next = applyKill(SAMPLE_RUNS, ['sb2'])
    const sb2 = next.find((r) => r.id === 'sb2')!
    expect(sb2.status).toBe('failed')
    expect(sb2.exitCode).toBe(137)
    expect(statusCounts(next).running).toBe(1)
  })
  it('never touches a non-running run', () => {
    const next = applyKill(SAMPLE_RUNS, ['sb1']) // sb1 succeeded
    expect(next.find((r) => r.id === 'sb1')!.status).toBe('succeeded')
  })
  it('is a no-op for an empty id list', () => {
    expect(applyKill(SAMPLE_RUNS, [])).toEqual(SAMPLE_RUNS)
  })
  it('kills only the running one when both are targeted', () => {
    const runs = [mk({ id: 'r', status: 'running' }), mk({ id: 's', status: 'succeeded', exitCode: 0 })]
    const next = applyKill(runs, ['r', 's'])
    expect(next.find((x) => x.id === 'r')!.status).toBe('failed')
    expect(next.find((x) => x.id === 's')!.status).toBe('succeeded')
  })
})

describe('outputLineCount', () => {
  it('counts non-empty lines of captured output', () => {
    expect(outputLineCount('a\nb\nc')).toBe(3)
    expect(outputLineCount('one line')).toBe(1)
  })
  it('is 0 for empty/whitespace (so no expand shows)', () => {
    expect(outputLineCount('')).toBe(0)
    expect(outputLineCount('   \n  ')).toBe(0)
  })
  it('every sample run captured some output', () => {
    for (const r of SAMPLE_RUNS) expect(outputLineCount(r.output)).toBeGreaterThan(0)
  })
})

describe('fmtDuration', () => {
  it('formats seconds vs milliseconds', () => {
    expect(fmtDuration(1240)).toBe('1.2s')
    expect(fmtDuration(890)).toBe('890ms')
    expect(fmtDuration(30000)).toBe('30.0s')
  })
})
