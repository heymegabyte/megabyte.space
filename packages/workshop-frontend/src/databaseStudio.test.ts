import { describe, expect, it } from 'vitest'
import {
  SAMPLE_TABLES,
  buildColumns,
  findRelatedRow,
  formatCell,
  isNumericType,
  parseFk,
  resolveFk,
  rowDetailFields,
  rowPkValue,
  rowTitle,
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

describe('databaseStudio row-detail + foreign-key drill-through', () => {
  const actionLog = SAMPLE_TABLES.find((t) => t.name === 'action_log')!
  const gadgets = SAMPLE_TABLES.find((t) => t.name === 'gadgets')!

  it('parseFk splits a well-formed "table.column", rejecting malformed input', () => {
    expect(parseFk('gadgets.id')).toEqual({ table: 'gadgets', column: 'id' })
    expect(parseFk(undefined)).toBeNull()
    expect(parseFk('')).toBeNull()
    expect(parseFk('nodot')).toBeNull()
    expect(parseFk('.leading')).toBeNull()
    expect(parseFk('trailing.')).toBeNull()
    // Only the FIRST dot separates table from column (column names never contain dots here).
    expect(parseFk('t.a.b')).toEqual({ table: 't', column: 'a.b' })
  })

  it('findRelatedRow resolves an FK value to the referenced sample row, or null on a miss', () => {
    const hit = findRelatedRow(SAMPLE_TABLES, { table: 'gadgets', column: 'id' }, 'gdg_9ad0')
    expect(hit?.table.name).toBe('gadgets')
    expect(hit?.row.name).toBe('Support router')
    // Number/string coercion: match is by stringified value.
    expect(findRelatedRow(SAMPLE_TABLES, { table: 'gadgets', column: 'id' }, 'gdg_does_not_exist')).toBeNull()
    expect(findRelatedRow(SAMPLE_TABLES, { table: 'no_such_table', column: 'id' }, 'x')).toBeNull()
  })

  it('rowTitle prefers name, falls back to the primary key', () => {
    expect(rowTitle(gadgets, gadgets.sample[0])).toBe('Invoice triage') // has `name`
    const act = actionLog.sample[0]
    expect(rowTitle(actionLog, act)).toBe(String(act.id)) // no `name` → PK `id`
  })

  it('rowPkValue returns the primary-key cell as a string', () => {
    expect(rowPkValue(gadgets, gadgets.sample[0])).toBe('gdg_8f2a')
    const visitors = SAMPLE_TABLES.find((t) => t.name === 'visitor_events')!
    expect(rowPkValue(visitors, visitors.sample[0])).toBe('192847') // numeric PK → string
  })

  it('resolveFk bundles the related row + its human title, nulls on a miss', () => {
    const r = resolveFk(SAMPLE_TABLES, { table: 'gadgets', column: 'id' }, 'gdg_9ad0')
    expect(r.relatedTable?.name).toBe('gadgets')
    expect(r.relatedTitle).toBe('Support router')
    const miss = resolveFk(SAMPLE_TABLES, { table: 'gadgets', column: 'id' }, 'gdg_ghost')
    expect(miss.relatedRow).toBeNull()
    expect(miss.relatedTitle).toBeNull()
  })

  it('rowDetailFields returns every column in schema order, formatted + FK-annotated', () => {
    const fields = rowDetailFields(actionLog, actionLog.sample[0])
    expect(fields).toHaveLength(actionLog.columns.length)
    expect(fields.map((f) => f.column.name)).toEqual(actionLog.columns.map((c) => c.name))
    const gadgetId = fields.find((f) => f.column.name === 'gadget_id')!
    expect(gadgetId.fk).toEqual({ table: 'gadgets', column: 'id' })
    const at = fields.find((f) => f.column.name === 'at')!
    expect(at.display).toMatch(/^\d{4}-\d{2}-\d{2}$/) // timestamp → ISO date
    const action = fields.find((f) => f.column.name === 'action')!
    expect(action.fk).toBeNull()
  })

  it('DEMO HONESTY: every FK in every sample row resolves within the sample, so drill-through always works', () => {
    for (const t of SAMPLE_TABLES) {
      const fkCols = t.columns.filter((c) => c.fk)
      for (const row of t.sample) {
        for (const col of fkCols) {
          const target = parseFk(col.fk)!
          const resolved = resolveFk(SAMPLE_TABLES, target, row[col.name])
          expect(
            resolved.relatedRow,
            `${t.name}.${col.name}=${row[col.name]} must resolve to a ${col.fk} sample row`,
          ).not.toBeNull()
        }
      }
    }
  })
})
