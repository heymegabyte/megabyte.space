import type { DataTableColumn } from './components/DataTable'

/**
 * Database Studio — the pure data + derivation layer behind the /database demo surface.
 *
 * DEMO-LEVEL + HONEST: the tables/rows here are clearly-labeled SAMPLE data (the "Preview · sample
 * data" chip on the route), shaped like a real Cloudflare D1 (SQLite) schema so the surface shows
 * the Notion-like grid + schema-browser + query shape today. The live bridge (real D1 introspection
 * + read-only query execution) lands in a later slice; keeping this logic pure lets the derivation
 * (column building, cell formatting, SQL shape, stats) be unit-proven without a browser or a live DB
 * (per the "pure-logic unit test beats mutable-account verify" lesson).
 */

export type DbColumn = {
  name: string
  type: string
  pk?: boolean
  notNull?: boolean
  fk?: string
}

export type DbRow = Record<string, string | number>

export type DbTable = {
  name: string
  label: string
  rows: number
  columns: DbColumn[]
  sample: DbRow[]
}

/** Sample D1 schema — three tables that mirror the OS's real data model (gadgets, actions, traffic). */
export const SAMPLE_TABLES: DbTable[] = [
  {
    name: 'gadgets',
    label: 'Gadgets',
    rows: 1284,
    columns: [
      { name: 'id', type: 'TEXT', pk: true, notNull: true },
      { name: 'name', type: 'TEXT', notNull: true },
      { name: 'model', type: 'TEXT' },
      { name: 'status', type: 'TEXT', notNull: true },
      { name: 'runs', type: 'INTEGER', notNull: true },
      { name: 'created_at', type: 'INTEGER', notNull: true },
    ],
    sample: [
      { id: 'gdg_8f2a', name: 'Invoice triage', model: 'deepseek-v4', status: 'active', runs: 3120, created_at: 1727884800 },
      { id: 'gdg_1c7e', name: 'Lead qualifier', model: 'claude-opus-4-8', status: 'active', runs: 1894, created_at: 1727798400 },
      { id: 'gdg_44b1', name: 'Docs summarizer', model: 'deepseek-v4', status: 'paused', runs: 742, created_at: 1727625600 },
      { id: 'gdg_9ad0', name: 'Support router', model: 'gpt-4o', status: 'active', runs: 5230, created_at: 1727452800 },
      { id: 'gdg_2f55', name: 'SEO auditor', model: 'deepseek-v4', status: 'draft', runs: 18, created_at: 1727366400 },
      { id: 'gdg_7e30', name: 'Changelog writer', model: 'claude-haiku-4-5', status: 'active', runs: 961, created_at: 1727193600 },
    ],
  },
  {
    name: 'action_log',
    label: 'Action Log',
    rows: 48213,
    columns: [
      { name: 'id', type: 'TEXT', pk: true, notNull: true },
      { name: 'gadget_id', type: 'TEXT', fk: 'gadgets.id', notNull: true },
      { name: 'action', type: 'TEXT', notNull: true },
      { name: 'actor', type: 'TEXT' },
      { name: 'status', type: 'TEXT', notNull: true },
      { name: 'at', type: 'INTEGER', notNull: true },
    ],
    sample: [
      { id: 'act_6d12', gadget_id: 'gdg_9ad0', action: 'run.completed', actor: 'system', status: 'ok', at: 1727913600 },
      { id: 'act_6d11', gadget_id: 'gdg_8f2a', action: 'run.completed', actor: 'system', status: 'ok', at: 1727913000 },
      { id: 'act_6d0f', gadget_id: 'gdg_1c7e', action: 'deploy.published', actor: 'hey@megabyte.space', status: 'ok', at: 1727910200 },
      { id: 'act_6d0a', gadget_id: 'gdg_44b1', action: 'run.failed', actor: 'system', status: 'error', at: 1727908800 },
      { id: 'act_6d02', gadget_id: 'gdg_9ad0', action: 'approval.granted', actor: 'hey@megabyte.space', status: 'ok', at: 1727905100 },
      { id: 'act_6cf8', gadget_id: 'gdg_7e30', action: 'run.completed', actor: 'system', status: 'ok', at: 1727901600 },
    ],
  },
  {
    name: 'visitor_events',
    label: 'Visitor Events',
    rows: 192847,
    columns: [
      { name: 'id', type: 'INTEGER', pk: true, notNull: true },
      { name: 'path', type: 'TEXT', notNull: true },
      { name: 'referrer', type: 'TEXT' },
      { name: 'device', type: 'TEXT' },
      { name: 'country', type: 'TEXT' },
      { name: 'at', type: 'INTEGER', notNull: true },
    ],
    sample: [
      { id: 192847, path: '/', referrer: 'google.com', device: 'desktop', country: 'US', at: 1727914100 },
      { id: 192846, path: '/pricing', referrer: 'direct', device: 'mobile', country: 'GB', at: 1727913950 },
      { id: 192845, path: '/signup', referrer: 'twitter.com', device: 'desktop', country: 'CA', at: 1727913700 },
      { id: 192844, path: '/blog/launch', referrer: 'news.ycombinator.com', device: 'tablet', country: 'DE', at: 1727913400 },
      { id: 192843, path: '/', referrer: 'direct', device: 'mobile', country: 'US', at: 1727913100 },
      { id: 192842, path: '/docs', referrer: 'google.com', device: 'desktop', country: 'AU', at: 1727912800 },
    ],
  },
]

const NUMERIC_AFFINITY = /^(INTEGER|INT|REAL|NUMERIC|DECIMAL|FLOAT|DOUBLE|BIGINT)$/i

/** True for SQLite column types that sort + align as numbers. */
export function isNumericType(type: string): boolean {
  return NUMERIC_AFFINITY.test(type.trim())
}

/** Format one cell for display: numbers localized, `*_at`/`at` epoch-seconds → ISO date, strings as-is. */
export function formatCell(value: string | number | undefined | null, col: DbColumn): string {
  if (value === undefined || value === null) return '—'
  const isTimestamp = col.name === 'at' || col.name.endsWith('_at')
  if (isTimestamp && typeof value === 'number') {
    return new Date(value * 1000).toISOString().slice(0, 10)
  }
  if (typeof value === 'number') return value.toLocaleString('en-US')
  return String(value)
}

/** Derive DataTable columns from a table schema — numeric columns right-aligned + value-sorted. */
export function buildColumns(table: DbTable): DataTableColumn<DbRow>[] {
  return table.columns.map((col) => ({
    key: col.name,
    header: col.name,
    cell: (row: DbRow) => formatCell(row[col.name], col),
    align: isNumericType(col.type) ? ('right' as const) : ('left' as const),
    sortLabel: col.name,
    sort: (a: DbRow, b: DbRow) => {
      const av = a[col.name]
      const bv = b[col.name]
      if (typeof av === 'number' && typeof bv === 'number') return av - bv
      return String(av).localeCompare(String(bv))
    },
  }))
}

/** The sample read-only query shown in the query panel for a table. */
export function sampleSql(table: DbTable): string {
  return `SELECT * FROM ${table.name} LIMIT 10;`
}

/** Join all cell values so DataTable's row search spans the whole row. */
export function searchText(row: DbRow): string {
  return Object.values(row).join(' ')
}

/** Aggregate stats for the header strip. */
export function tableStats(tables: DbTable[]): { tableCount: number; totalRows: number } {
  return {
    tableCount: tables.length,
    totalRows: tables.reduce((sum, t) => sum + t.rows, 0),
  }
}

// ── Row detail + foreign-key drill-through ──────────────────────────────────────────────────────
// The /database row-click detail view: click a row → a Dialog shows every field, and a foreign-key
// value (e.g. `action_log.gadget_id → gadgets.id`) becomes a drill-through chip that jumps to the
// referenced row in its table — the relational "linked records" UX from Notion/Airtable. All of the
// resolution is pure (no DOM/DB) so the demo's correctness is unit-proven, per the
// "pure-logic unit test beats mutable-account verify" lesson.

/** A parsed foreign-key target — `"gadgets.id"` → `{ table: 'gadgets', column: 'id' }`. */
export type FkTarget = { table: string; column: string }

/** Parse a column's `fk` descriptor (`"<table>.<column>"`). Returns null for an absent/malformed value. */
export function parseFk(fk: string | undefined | null): FkTarget | null {
  if (!fk) return null
  const dot = fk.indexOf('.')
  // Require a non-empty table AND column on either side of exactly one separating dot.
  if (dot <= 0 || dot >= fk.length - 1) return null
  return { table: fk.slice(0, dot), column: fk.slice(dot + 1) }
}

/**
 * Resolve a foreign-key value to the row it references, within the SAMPLE rows of the target table.
 * Returns the target table + matching row, or null when the target table/row isn't in the sample —
 * the preview only carries a handful of rows, so a real FK can legitimately miss. The caller keeps
 * the relation VISIBLE but non-drillable in that case rather than lying that it resolves.
 */
export function findRelatedRow(
  tables: DbTable[],
  target: FkTarget,
  value: string | number,
): { table: DbTable; row: DbRow } | null {
  const table = tables.find((t) => t.name === target.table)
  if (!table) return null
  const row = table.sample.find((r) => String(r[target.column]) === String(value))
  return row ? { table, row } : null
}

/** A human-readable title for a row — the `name` column if present + non-empty, else the primary-key value, else the first cell. */
export function rowTitle(table: DbTable, row: DbRow): string {
  const name = row.name
  if (name !== undefined && name !== null && String(name).length > 0) return String(name)
  const pk = table.columns.find((c) => c.pk)
  if (pk && row[pk.name] !== undefined && row[pk.name] !== null) return String(row[pk.name])
  const first = table.columns[0]
  return first ? String(row[first.name] ?? '—') : '—'
}

/** The primary-key value of a row as a string (row identity for keys + focus restore). */
export function rowPkValue(table: DbTable, row: DbRow): string {
  const pk = table.columns.find((c) => c.pk) ?? table.columns[0]
  return pk ? String(row[pk.name] ?? '') : ''
}

/** A resolved FK field — the target plus the referenced row (null when it isn't in the sample). */
export type ResolvedFk = {
  target: FkTarget
  relatedTable: DbTable | null
  relatedRow: DbRow | null
  relatedTitle: string | null
}

/** Resolve one FK value against the sample tables, bundling the related row + its human title (or nulls). */
export function resolveFk(tables: DbTable[], target: FkTarget, value: string | number): ResolvedFk {
  const found = findRelatedRow(tables, target, value)
  return {
    target,
    relatedTable: found?.table ?? null,
    relatedRow: found?.row ?? null,
    relatedTitle: found ? rowTitle(found.table, found.row) : null,
  }
}

/** One field in the row-detail view: the column meta, the raw + display value, and its FK target (if any). */
export type RowField = {
  column: DbColumn
  raw: string | number | undefined
  display: string
  fk: FkTarget | null
}

/** Build the ordered detail-field list for a row — every column in schema order, formatted + FK-annotated. */
export function rowDetailFields(table: DbTable, row: DbRow): RowField[] {
  return table.columns.map((column) => ({
    column,
    raw: row[column.name],
    display: formatCell(row[column.name], column),
    fk: parseFk(column.fk),
  }))
}

// ── Schema graph (the relational / ER map) ───────────────────────────────────────────────────────
// The /database "Schema map" view: the whole database drawn as a graph — each table a node, each
// foreign key a directed edge to the table it references. Referenced "root" tables (nothing they
// point at) sit in column 0; a table is laid one column deeper than the deepest table it references
// (longest-FK-chain depth, cycle-safe) so the diagram reads left→right from roots to dependents.
// Pure + deterministic (no Date/DOM/random) so the layout is unit-proven; the route maps the
// col/row grid to SVG pixels.

/** A table node in the schema graph + its grid position (col = FK depth, row = stable lane within the column). */
export type SchemaGraphNode = {
  table: string
  label: string
  rows: number
  columnCount: number
  pkColumns: string[]
  /** Outgoing foreign keys (columns on THIS table that reference another). */
  fkCount: number
  /** Incoming references (foreign keys on OTHER tables that point AT this table). */
  refCount: number
  col: number
  row: number
}

/** A directed foreign-key edge: the referencing table.column → the referenced table.column. */
export type SchemaGraphEdge = {
  id: string
  from: string
  to: string
  fromColumn: string
  toColumn: string
  label: string
}

/** The schema graph + the grid dimensions the renderer needs to size its viewBox. */
export type SchemaGraph = {
  nodes: SchemaGraphNode[]
  edges: SchemaGraphEdge[]
  colCount: number
  rowCount: number
}

/**
 * Derive the relational graph (tables as nodes, foreign keys as directed edges) from a schema.
 * Column = the longest outgoing-FK chain from a table (roots at 0, dependents deeper); cycle-safe
 * (a re-entered table counts as a root) and tolerant of FKs pointing outside the schema (the edge
 * is kept for honesty but doesn't deepen the layout — the renderer skips edges with a missing end).
 */
export function buildSchemaGraph(tables: DbTable[]): SchemaGraph {
  const byName = new Map(tables.map((t) => [t.name, t]))

  // One edge per parseable FK column.
  const edges: SchemaGraphEdge[] = []
  for (const t of tables) {
    for (const col of t.columns) {
      const fk = parseFk(col.fk)
      if (!fk) continue
      edges.push({
        id: `${t.name}.${col.name}->${fk.table}.${fk.column}`,
        from: t.name,
        to: fk.table,
        fromColumn: col.name,
        toColumn: fk.column,
        label: `${col.name} → ${fk.column}`,
      })
    }
  }

  // Outgoing targets (for depth) + incoming reference counts.
  const outTargets = new Map<string, string[]>()
  const refCount = new Map<string, number>()
  for (const t of tables) {
    outTargets.set(t.name, [])
    refCount.set(t.name, 0)
  }
  for (const e of edges) {
    outTargets.get(e.from)?.push(e.to)
    if (byName.has(e.to)) refCount.set(e.to, (refCount.get(e.to) ?? 0) + 1)
  }

  // Column = longest chain of in-schema outgoing FKs (memoized, cycle-guarded).
  const depthMemo = new Map<string, number>()
  const depthOf = (name: string, stack: Set<string>): number => {
    const cached = depthMemo.get(name)
    if (cached !== undefined) return cached
    if (stack.has(name)) return 0 // cycle → treat the re-entered table as a root
    const targets = (outTargets.get(name) ?? []).filter((tgt) => byName.has(tgt))
    if (targets.length === 0) {
      depthMemo.set(name, 0)
      return 0
    }
    stack.add(name)
    let best = 0
    for (const tgt of targets) best = Math.max(best, 1 + depthOf(tgt, stack))
    stack.delete(name)
    depthMemo.set(name, best)
    return best
  }

  // Assign col; stack rows within each col in input order (deterministic lanes).
  const laneCursor = new Map<number, number>()
  const nodes: SchemaGraphNode[] = tables.map((t) => {
    const col = depthOf(t.name, new Set())
    const row = laneCursor.get(col) ?? 0
    laneCursor.set(col, row + 1)
    return {
      table: t.name,
      label: t.label,
      rows: t.rows,
      columnCount: t.columns.length,
      pkColumns: t.columns.filter((c) => c.pk).map((c) => c.name),
      fkCount: t.columns.filter((c) => parseFk(c.fk)).length,
      refCount: refCount.get(t.name) ?? 0,
      col,
      row,
    }
  })

  const colCount = nodes.reduce((m, n) => Math.max(m, n.col + 1), 1)
  const rowCount = Array.from(laneCursor.values()).reduce((m, v) => Math.max(m, v), 1)
  return { nodes, edges, colCount, rowCount }
}
