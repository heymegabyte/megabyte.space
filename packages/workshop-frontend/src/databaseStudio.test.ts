import { describe, expect, it } from 'vitest'
import {
  SAMPLE_TABLES,
  buildColumns,
  formatCell,
  isNumericType,
  sampleSql,
  searchText,
  tableStats,
} from './databaseStudio'

/**
 * Database Studio pure helpers — the derived/formatting logic behind the /database demo surface.
 * Extracted + unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: the
 * route's correctness (column derivation, cell formatting, SQL shape, stats) is deterministic and
 * provable here, while the live surface is covered by verify-demo-surfaces against prod.
 */
describe('databaseStudio pure helpers', () => {
  it('ships ≥3 sample tables; each has columns, ≥1 row, a primary key, and complete rows', () => {
    expect(SAMPLE_TABLES.length).toBeGreaterThanOrEqual(3)
    for (const t of SAMPLE_TABLES) {
      expect(t.columns.length).toBeGreaterThan(0)
      expect(t.sample.length).toBeGreaterThan(0)
      expect(t.columns.some((c) => c.pk)).toBe(true)
      for (const row of t.sample) {
        for (const c of t.columns) expect(row[c.name]).toBeDefined()
      }
    }
  })

  it('every foreign key references a real table.column in the schema', () => {
    const names = new Set(SAMPLE_TABLES.map((t) => t.name))
    for (const t of SAMPLE_TABLES) {
      for (const c of t.columns) {
        if (!c.fk) continue
        const [tbl, col] = c.fk.split('.')
        expect(names.has(tbl)).toBe(true)
        const target = SAMPLE_TABLES.find((x) => x.name === tbl)!
        expect(target.columns.some((x) => x.name === col)).toBe(true)
      }
    }
  })

  it('buildColumns yields one column per schema column; numeric cols right-aligned with sorters', () => {
    const t = SAMPLE_TABLES[0]
    const cols = buildColumns(t)
    expect(cols).toHaveLength(t.columns.length)
    const runs = cols.find((c) => c.key === 'runs')
    expect(runs?.align).toBe('right')
    expect(typeof runs?.sort).toBe('function')
    const name = cols.find((c) => c.key === 'name')
    expect(name?.align).toBe('left')
  })

  it('numeric sorter orders by value, not lexicographically (10 after 9)', () => {
    const t = SAMPLE_TABLES.find((x) => x.columns.some((c) => c.name === 'runs'))!
    const runs = buildColumns(t).find((c) => c.key === 'runs')!
    const sorted = [...t.sample].sort(runs.sort!)
    for (let i = 1; i < sorted.length; i += 1) {
      expect(Number(sorted[i].runs)).toBeGreaterThanOrEqual(Number(sorted[i - 1].runs))
    }
  })

  it('formatCell: numbers localized, *_at timestamps → ISO date, strings untouched', () => {
    expect(formatCell(1284, { name: 'runs', type: 'INTEGER' })).toBe('1,284')
    expect(formatCell(1727900000, { name: 'created_at', type: 'INTEGER' })).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(formatCell(1727900000, { name: 'at', type: 'INTEGER' })).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(formatCell('active', { name: 'status', type: 'TEXT' })).toBe('active')
  })

  it('isNumericType matches SQLite numeric affinities only', () => {
    expect(isNumericType('INTEGER')).toBe(true)
    expect(isNumericType('REAL')).toBe(true)
    expect(isNumericType('int')).toBe(true)
    expect(isNumericType('TEXT')).toBe(false)
  })

  it('sampleSql references the table name and a LIMIT clause', () => {
    const sql = sampleSql(SAMPLE_TABLES[0])
    expect(sql).toContain(SAMPLE_TABLES[0].name)
    expect(sql).toMatch(/LIMIT \d+/)
  })

  it('searchText joins all row values so DataTable search spans the whole row', () => {
    const row = SAMPLE_TABLES[0].sample[0]
    const txt = searchText(row)
    for (const v of Object.values(row)) expect(txt).toContain(String(v))
  })

  it('tableStats aggregates table count and total rows', () => {
    const s = tableStats(SAMPLE_TABLES)
    expect(s.tableCount).toBe(SAMPLE_TABLES.length)
    expect(s.totalRows).toBe(SAMPLE_TABLES.reduce((a, t) => a + t.rows, 0))
  })
})
