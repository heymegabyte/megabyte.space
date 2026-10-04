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
