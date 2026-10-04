import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import {
  Database,
  HardDrives,
  Key,
  Rows,
  Table as TableIcon,
  Terminal,
  type Icon,
} from '@phosphor-icons/react'
import DataTable, { type DataTableColumn } from '../components/DataTable'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  SAMPLE_TABLES,
  buildColumns,
  sampleSql,
  searchText,
  tableStats,
  type DbRow,
} from '../databaseStudio'

/**
 * Database Studio — the OS's data layer made visible (the Notion-like grid + Airtable-level
 * schema browsing from PROJECTSITES-ABSORPTION, and ULTIMATE-REQUIREMENTS §15 Database Studio: a
 * D1 schema browser + data grid + query box). The flagship absorbed surface: browse tables, read
 * the schema, see the query shape, scan + sort + search the rows.
 *
 * DEMO-LEVEL + HONEST: the schema + rows are clearly-labeled SAMPLE data (the "Preview · sample
 * data" chip) shaped like a real Cloudflare D1 (SQLite) database — so this never lies-empty. The
 * live bridge (real D1 introspection + read-only query execution) is a later, prod-mutating slice;
 * the surface + shape are visible + on-brand today. Derivation logic is unit-proven in
 * databaseStudio.test.ts.
 */
export const Route = createFileRoute('/database')({
  component: DatabaseStudioPage,
})

// SQL keyword set for the lightweight query highlighter (brand-cyan on the always-dark code panel).
const SQL_KEYWORDS = new Set(['SELECT', 'FROM', 'WHERE', 'LIMIT', 'ORDER', 'BY', 'GROUP', 'JOIN', 'ON', 'AS', 'AND', 'OR', 'DESC', 'ASC'])

function HighlightedSql({ sql }: { sql: string }) {
  return (
    <>
      {sql.split(/(\s+|;)/).map((tok, i) =>
        SQL_KEYWORDS.has(tok.toUpperCase()) ? (
          <span key={i} className="font-semibold text-[#00E5FF]">
            {tok}
          </span>
        ) : (
          <span key={i}>{tok}</span>
        ),
      )}
    </>
  )
}

function DatabaseStudioPage() {
  useDocumentTitle('Database Studio')
  const [activeName, setActiveName] = useState(SAMPLE_TABLES[0].name)
  const table = useMemo(
    () => SAMPLE_TABLES.find((t) => t.name === activeName) ?? SAMPLE_TABLES[0],
    [activeName],
  )
  const columns = useMemo<DataTableColumn<DbRow>[]>(() => buildColumns(table), [table])
  const stats = useMemo(() => tableStats(SAMPLE_TABLES), [])

  const headline: { label: string; value: string; icon: Icon }[] = [
    { label: 'Tables', value: String(stats.tableCount), icon: TableIcon },
    { label: 'Rows', value: stats.totalRows.toLocaleString('en-US'), icon: Rows },
    { label: 'Engine', value: 'Cloudflare D1', icon: HardDrives },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Database Studio"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Database Studio</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Browse the D1 schema, scan the grids, and read the query shape — the data layer behind
            every gadget, right here in the OS.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Database size={13} weight="bold" className="text-kumo-brand" />
          Preview · sample data
        </span>
      </header>

      {/* Header stat strip */}
      <ul className="grid grid-cols-3 gap-3">
        {headline.map((s) => {
          const StatIcon = s.icon
          return (
            <li key={s.label} className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
              <div className="flex items-center gap-2 text-kumo-subtle">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-kumo-brand/10 text-kumo-brand">
                  <StatIcon size={16} weight="regular" />
                </span>
                <span className="text-[12px] font-medium tracking-[-0.1px]">{s.label}</span>
              </div>
              <p className="mt-3 truncate text-[22px] font-semibold leading-none tracking-[-0.6px] text-kumo-strong">
                {s.value}
              </p>
            </li>
          )
        })}
      </ul>

      <div className="mt-5 grid gap-4 lg:grid-cols-[232px_minmax(0,1fr)]">
        {/* Schema browser — table list */}
        <nav aria-label="Tables" className="flex flex-col gap-1.5 rounded-2xl border border-kumo-line bg-kumo-base p-2">
          <p className="px-2 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-wider text-kumo-inactive">
            Tables
          </p>
          {SAMPLE_TABLES.map((t) => {
            const selected = t.name === activeName
            return (
              <button
                key={t.name}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveName(t.name)}
                className={`flex flex-col gap-0.5 rounded-xl px-2.5 py-2 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                  selected ? 'bg-kumo-fill' : 'hover:bg-kumo-fill/60'
                }`}
              >
                <span className="flex items-center gap-1.5 text-[13px] font-medium text-kumo-default">
                  <TableIcon
                    size={13}
                    weight={selected ? 'fill' : 'regular'}
                    className={selected ? 'text-kumo-brand' : 'text-kumo-subtle'}
                  />
                  {t.name}
                </span>
                <span className="pl-[19px] text-[11px] tracking-[-0.1px] text-kumo-subtle">
                  {t.rows.toLocaleString('en-US')} rows · {t.columns.length} cols
                </span>
              </button>
            )
          })}
        </nav>

        {/* Selected table: schema + query + grid */}
        <div className="flex min-w-0 flex-col gap-4">
          {/* Schema panel */}
          <section className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <h2 className="flex items-center gap-1.5 text-[13px] font-semibold tracking-[-0.1px] text-kumo-default">
              <Key size={14} weight="regular" className="text-kumo-brand" />
              Schema · {table.name}
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {table.columns.map((c) => (
                <li
                  key={c.name}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-kumo-line bg-kumo-fill/50 px-2 py-1"
                >
                  <code className="font-mono text-[12px] text-kumo-default">{c.name}</code>
                  <span className="text-[10px] font-medium uppercase tracking-wide text-kumo-subtle">
                    {c.type}
                  </span>
                  {c.pk && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-kumo-brand/10 px-1 text-[9px] font-semibold uppercase tracking-wide text-kumo-default">
                      <Key size={9} weight="fill" className="text-kumo-brand" />
                      PK
                    </span>
                  )}
                  {c.fk && (
                    <span className="rounded bg-kumo-fill px-1 text-[9px] font-medium text-kumo-subtle">
                      → {c.fk}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {/* Query panel — always-dark, brand black + cyan (AA on dark), read-only preview */}
          <section
            aria-label={`Query for ${table.name}`}
            className="overflow-hidden rounded-2xl border border-[#00E5FF]/20 bg-[#060610]"
          >
            <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5">
              <Terminal size={13} weight="bold" className="text-[#00E5FF]" />
              <span className="text-[11px] font-medium tracking-[-0.1px] text-[#c7d2e0]">
                Query · read-only preview
              </span>
            </div>
            <pre className="overflow-x-auto px-4 py-3 font-mono text-[12.5px] leading-relaxed text-[#c7d2e0]">
              <HighlightedSql sql={sampleSql(table)} />
            </pre>
            <p className="border-t border-white/10 px-4 py-2 text-[11px] leading-[16px] text-[#8b93a7]">
              Live SQL execution runs against your D1 with the data bridge — this preview shows the
              query + its result grid below.
            </p>
          </section>

          {/* Result grid — reuses the Notion-like DataTable primitive */}
          <section className="min-w-0">
            <h2 className="flex items-center gap-1.5 px-1 pb-2 text-[13px] font-semibold tracking-[-0.1px] text-kumo-default">
              <Rows size={14} weight="regular" className="text-kumo-brand" />
              Rows
              <span className="font-normal text-kumo-subtle">· showing {table.sample.length} of {table.rows.toLocaleString('en-US')}</span>
            </h2>
            <DataTable<DbRow>
              columns={columns}
              rows={table.sample}
              rowKey={(row) => String(row[table.columns[0].name])}
              caption={`Sample rows from ${table.name}`}
              searchable
              getSearchText={searchText}
              searchPlaceholder={`Search ${table.name}…`}
              searchLabel={`Search ${table.name}`}
              initialSort={{ key: table.columns.find((c) => c.name === 'at' || c.name.endsWith('_at'))?.name ?? table.columns[0].name, dir: 'desc' }}
            />
          </section>
        </div>
      </div>
    </div>
  )
}
