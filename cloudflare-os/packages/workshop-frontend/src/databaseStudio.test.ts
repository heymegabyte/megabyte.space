import { describe, expect, it } from 'vitest'
import {
  SAMPLE_TABLES,
  buildColumns,
  buildSchemaGraph,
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
  type DbTable,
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

describe('databaseStudio schema graph (buildSchemaGraph)', () => {
  const g = buildSchemaGraph(SAMPLE_TABLES)

  it('builds one node per table, each carrying its label, row count, and column count', () => {
    expect(g.nodes).toHaveLength(SAMPLE_TABLES.length)
    const gadgets = g.nodes.find((n) => n.table === 'gadgets')!
    expect(gadgets.label).toBe('Gadgets')
    expect(gadgets.rows).toBe(1284)
    expect(gadgets.columnCount).toBe(6)
    expect(gadgets.pkColumns).toEqual(['id'])
  })

  it('derives exactly one directed edge for the single FK (action_log.gadget_id → gadgets.id)', () => {
    expect(g.edges).toHaveLength(1)
    const [e] = g.edges
    expect(e).toMatchObject({
      from: 'action_log',
      to: 'gadgets',
      fromColumn: 'gadget_id',
      toColumn: 'id',
      label: 'gadget_id → id',
    })
    // The edge id is stable + unique (safe as a React key).
    expect(e.id).toBe('action_log.gadget_id->gadgets.id')
  })

  it('lays referenced "root" tables (no outgoing FK) in column 0 and referencing tables one column deeper', () => {
    const col = (name: string) => g.nodes.find((n) => n.table === name)!.col
    expect(col('gadgets')).toBe(0) // referenced by action_log, references nothing → root
    expect(col('visitor_events')).toBe(0) // isolated → root column
    expect(col('action_log')).toBe(1) // references gadgets → one hop deeper
  })

  it('counts incoming references (refCount) and outgoing FKs (fkCount) per node', () => {
    const node = (name: string) => g.nodes.find((n) => n.table === name)!
    expect(node('gadgets').refCount).toBe(1) // action_log points here
    expect(node('gadgets').fkCount).toBe(0)
    expect(node('action_log').fkCount).toBe(1)
    expect(node('action_log').refCount).toBe(0)
    expect(node('visitor_events').refCount).toBe(0)
    expect(node('visitor_events').fkCount).toBe(0)
  })

  it('reports grid dimensions + assigns deterministic rows within a column (input order)', () => {
    expect(g.colCount).toBe(2)
    expect(g.rowCount).toBe(2) // column 0 holds gadgets + visitor_events
    expect(g.nodes.find((n) => n.table === 'gadgets')!.row).toBe(0)
    expect(g.nodes.find((n) => n.table === 'visitor_events')!.row).toBe(1)
    // Rebuilding yields the identical layout — no Date/random, fully deterministic.
    expect(buildSchemaGraph(SAMPLE_TABLES)).toEqual(g)
  })

  it('is cycle-safe: a mutually-referential schema places every node at a finite column without hanging', () => {
    const cyclic: DbTable[] = [
      { name: 'a', label: 'A', rows: 1, columns: [{ name: 'id', type: 'TEXT', pk: true }, { name: 'b_id', type: 'TEXT', fk: 'b.id' }], sample: [] },
      { name: 'b', label: 'B', rows: 1, columns: [{ name: 'id', type: 'TEXT', pk: true }, { name: 'a_id', type: 'TEXT', fk: 'a.id' }], sample: [] },
    ]
    const cg = buildSchemaGraph(cyclic)
    expect(cg.nodes).toHaveLength(2)
    expect(cg.edges).toHaveLength(2)
    for (const n of cg.nodes) expect(Number.isFinite(n.col)).toBe(true)
  })

  it('tolerates an FK to a table outside the schema: the edge is recorded but it does not deepen the layout', () => {
    const dangling: DbTable[] = [
      { name: 'x', label: 'X', rows: 1, columns: [{ name: 'id', type: 'TEXT', pk: true }, { name: 'ghost_id', type: 'TEXT', fk: 'ghost.id' }], sample: [] },
    ]
    const dg = buildSchemaGraph(dangling)
    expect(dg.nodes).toHaveLength(1)
    expect(dg.nodes[0].col).toBe(0) // unknown target ignored for depth → x stays a root
    expect(dg.nodes[0].fkCount).toBe(1) // the FK column still counts
    expect(dg.edges).toHaveLength(1) // edge preserved (honest); the renderer skips edges with a missing endpoint
    expect(dg.edges[0].to).toBe('ghost')
  })
})
