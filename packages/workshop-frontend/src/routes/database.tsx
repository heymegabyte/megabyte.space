import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Dialog } from '@cloudflare/kumo'
import {
  ArrowRight,
  Database,
  HardDrives,
  Key,
  Rows,
  Table as TableIcon,
  Terminal,
  TreeStructure,
  type Icon,
} from '@phosphor-icons/react'
import DataTable, { type DataTableColumn } from '../components/DataTable'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  SAMPLE_TABLES,
  buildColumns,
  buildSchemaGraph,
  resolveFk,
  rowDetailFields,
  rowPkValue,
  rowTitle,
  sampleSql,
  searchText,
  tableStats,
  type DbRow,
  type DbTable,
  type FkTarget,
  type SchemaGraph,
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
  const graph = useMemo(() => buildSchemaGraph(SAMPLE_TABLES), [])

  // Row-click detail: the row the user activated + which table it belongs to (drill-through can
  // cross tables, so we carry the table name, not just the row). `null` = closed. We stash the
  // triggering element so focus returns there on close (the Dialog is controlled — no trigger node).
  const [selected, setSelected] = useState<{ tableName: string; row: DbRow } | null>(null)
  const lastTriggerRef = useRef<HTMLElement | null>(null)

  const openDetail = useCallback(
    (row: DbRow) => {
      lastTriggerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      setSelected({ tableName: activeName, row })
    },
    [activeName],
  )

  const closeDetail = useCallback(() => {
    setSelected(null)
    // a11y: focus never falls to <body> — return it to the row that opened the detail.
    lastTriggerRef.current?.focus()
  }, [])

  // Drill through a foreign key → switch the active table to the target AND open the related row's
  // detail, keeping the Dialog open and swapping its contents (the Notion "linked-record peek").
  const drillTo = useCallback((target: FkTarget, value: string | number) => {
    const resolved = resolveFk(SAMPLE_TABLES, target, value)
    if (!resolved.relatedTable || !resolved.relatedRow) return
    setActiveName(resolved.relatedTable.name)
    setSelected({ tableName: resolved.relatedTable.name, row: resolved.relatedRow })
  }, [])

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

      {/* Schema map — the relational graph (tables + their foreign keys), the "big picture" above the per-table detail */}
      <SchemaMap graph={graph} activeName={activeName} onSelect={setActiveName} />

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
            <p className="px-1 pb-2 text-[11px] leading-[15px] text-kumo-inactive">
              Click a row to inspect every field — foreign keys drill through to the related record.
            </p>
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
              onRowClick={openDetail}
              rowActionLabel={(row) => `Inspect ${rowTitle(table, row)} in ${table.name}`}
            />
          </section>
        </div>
      </div>

      <RowDetailDialog selected={selected} onClose={closeDetail} onDrill={drillTo} />
    </div>
  )
}

// Schema-map SVG layout constants (grid col/row from buildSchemaGraph → pixels).
const GRAPH_NODE_W = 184
const GRAPH_NODE_H = 78
const GRAPH_COL_GAP = 112
const GRAPH_ROW_GAP = 30
const GRAPH_PAD = 20

/**
 * Schema map — the whole database as a relational graph: each table a node, each foreign key a
 * cyan directed edge to the table it references (`action_log.gadget_id → gadgets.id`). It turns the
 * schema into the Notion/Airtable "linked tables" overview — a glance shows which tables connect and
 * which stand alone. Clicking a node selects that table (driving the schema + rows panels below), so
 * the map doubles as a visual table picker. Layout (col = FK depth, row = lane) comes from the pure,
 * unit-proven `buildSchemaGraph`; this component only maps that grid to SVG pixels + draws the curves.
 * Keyboard-operable (each node is a role=button, Enter/Space selects) + AA-contrast on both themes.
 */
function SchemaMap({
  graph,
  activeName,
  onSelect,
}: {
  graph: SchemaGraph
  activeName: string
  onSelect: (table: string) => void
}) {
  const width = graph.colCount * GRAPH_NODE_W + (graph.colCount - 1) * GRAPH_COL_GAP + GRAPH_PAD * 2
  const height = graph.rowCount * GRAPH_NODE_H + (graph.rowCount - 1) * GRAPH_ROW_GAP + GRAPH_PAD * 2
  const nodeX = (col: number) => GRAPH_PAD + col * (GRAPH_NODE_W + GRAPH_COL_GAP)
  const nodeY = (row: number) => GRAPH_PAD + row * (GRAPH_NODE_H + GRAPH_ROW_GAP)
  const byName = new Map(graph.nodes.map((n) => [n.table, n]))

  return (
    <section aria-label="Schema map" className="mt-5 rounded-2xl border border-kumo-line bg-kumo-base p-4">
      <h2 className="flex items-center gap-1.5 text-[13px] font-semibold tracking-[-0.1px] text-kumo-default">
        <TreeStructure size={14} weight="regular" className="text-kumo-brand" />
        Schema map
        <span className="font-normal text-kumo-subtle">
          · {graph.nodes.length} tables · {graph.edges.length} relationship{graph.edges.length === 1 ? '' : 's'}
        </span>
      </h2>
      <p className="mt-1 px-0.5 text-[11px] leading-[15px] text-kumo-inactive">
        Every table and the foreign keys that connect them — click a table to inspect its schema + rows below.
      </p>
      <div className="mt-3 overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          // role="group" (not "img"): the diagram CONTAINS interactive table nodes (<g role="button"
          // tabIndex=0>), and a role="img" is an atomic leaf — nesting interactive controls inside it
          // is the axe "nested-interactive" violation. A labelled group legitimately contains focusable
          // controls, so this keeps the keyboard-accessible table nodes AND clears the a11y gate.
          role="group"
          aria-label={`Relationship diagram of ${graph.nodes.length} tables and ${graph.edges.length} foreign keys`}
          className="mx-auto h-auto max-w-full"
        >
          <defs>
            <marker
              id="db-fk-arrow"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M1 1 L9 5 L1 9" fill="none" stroke="#00E5FF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </marker>
          </defs>

          {/* Foreign-key edges (behind the nodes) */}
          {graph.edges.map((e) => {
            const from = byName.get(e.from)
            const to = byName.get(e.to)
            if (!from || !to) return null // dangling FK — kept in the data for honesty, not drawn
            const fromCx = nodeX(from.col) + GRAPH_NODE_W / 2
            const toCx = nodeX(to.col) + GRAPH_NODE_W / 2
            const fromIsRight = fromCx >= toCx
            const sx = fromIsRight ? nodeX(from.col) : nodeX(from.col) + GRAPH_NODE_W
            const sy = nodeY(from.row) + GRAPH_NODE_H / 2
            const ex = fromIsRight ? nodeX(to.col) + GRAPH_NODE_W : nodeX(to.col)
            const ey = nodeY(to.row) + GRAPH_NODE_H / 2
            const dx = Math.max(36, Math.abs(sx - ex) / 2)
            const c1x = fromIsRight ? sx - dx : sx + dx
            const c2x = fromIsRight ? ex + dx : ex - dx
            const mx = (sx + ex) / 2
            const my = (sy + ey) / 2
            const chipW = e.label.length * 6.1 + 16
            return (
              <g key={e.id}>
                <path
                  d={`M ${sx} ${sy} C ${c1x} ${sy}, ${c2x} ${ey}, ${ex} ${ey}`}
                  fill="none"
                  stroke="#00E5FF"
                  strokeWidth="1.5"
                  strokeOpacity="0.55"
                  markerEnd="url(#db-fk-arrow)"
                />
                <g transform={`translate(${mx}, ${my})`}>
                  <rect
                    x={-chipW / 2}
                    y={-9}
                    width={chipW}
                    height={18}
                    rx={9}
                    className="fill-kumo-base stroke-kumo-line"
                    strokeWidth={1}
                  />
                  <text x={0} y={0} dominantBaseline="central" textAnchor="middle" className="fill-kumo-subtle font-mono text-[10px]">
                    {e.label}
                  </text>
                </g>
              </g>
            )
          })}

          {/* Table nodes */}
          {graph.nodes.map((n) => {
            const x = nodeX(n.col)
            const y = nodeY(n.row)
            const active = n.table === activeName
            return (
              <g
                key={n.table}
                role="button"
                tabIndex={0}
                aria-pressed={active}
                aria-label={`Inspect ${n.table} — ${n.rows.toLocaleString('en-US')} rows, ${n.columnCount} columns${n.refCount > 0 ? `, referenced by ${n.refCount}` : ''}`}
                onClick={() => onSelect(n.table)}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter' || ev.key === ' ') {
                    ev.preventDefault()
                    onSelect(n.table)
                  }
                }}
                className="group cursor-pointer outline-none"
              >
                <rect
                  x={x}
                  y={y}
                  width={GRAPH_NODE_W}
                  height={GRAPH_NODE_H}
                  rx={14}
                  strokeWidth={active ? 2 : 1}
                  className={
                    active
                      ? 'fill-kumo-brand/10 stroke-kumo-brand'
                      : 'fill-kumo-fill/40 stroke-kumo-line transition-colors group-hover:fill-kumo-fill group-focus-visible:stroke-kumo-brand'
                  }
                />
                <text x={x + 16} y={y + 27} className={`font-mono text-[13px] font-semibold ${active ? 'fill-kumo-brand' : 'fill-kumo-strong'}`}>
                  {n.table}
                </text>
                <text x={x + 16} y={y + 46} className="fill-kumo-subtle text-[11px]">
                  {n.rows.toLocaleString('en-US')} rows · {n.columnCount} cols
                </text>
                <text x={x + 16} y={y + 64} className="fill-kumo-inactive font-mono text-[10px]">
                  PK {n.pkColumns.join(', ') || '—'}
                </text>
                {n.refCount > 0 && (
                  <g aria-hidden>
                    <circle cx={x + GRAPH_NODE_W - 17} cy={y + 18} r={9} className="fill-kumo-brand/15" />
                    <text
                      x={x + GRAPH_NODE_W - 17}
                      y={y + 18}
                      dominantBaseline="central"
                      textAnchor="middle"
                      className="fill-kumo-brand text-[10px] font-semibold"
                    >
                      {n.refCount}
                    </text>
                  </g>
                )}
              </g>
            )
          })}
        </svg>
      </div>
    </section>
  )
}

/**
 * The row-detail overlay — a Kumo `Dialog` (portal-based, focus-trapped, Esc/backdrop-closable by the
 * primitive) showing every field of the clicked row in schema order: column name + type + PK/FK badge,
 * and the display-formatted value. A FOREIGN-KEY value renders as a cyan drill-through chip that, when
 * the referenced row is present in the sample, shows the related record's title (`gdg_9ad0 → Support
 * router`) and jumps to it via `onDrill` — the relational "linked records" UX from Notion/Airtable.
 * When an FK can't be resolved in the preview sample, the relation stays VISIBLE (the `→ table.col`
 * hint) but non-drillable — honest, never a doomed control. A "Copy row as JSON" button exports the
 * raw record with a transient cyan confirmation.
 *
 * Driven by `selected` ({tableName,row}) — `null` keeps it closed. `onClose` fires on backdrop/Esc/Done.
 */
function RowDetailDialog({
  selected,
  onClose,
  onDrill,
}: {
  selected: { tableName: string; row: DbRow } | null
  onClose: () => void
  onDrill: (target: FkTarget, value: string | number) => void
}) {
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Reset the "Copied!" flash whenever a different row opens; clear any pending timer on unmount.
  useEffect(() => {
    setCopied(false)
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
    }
  }, [selected])

  const table: DbTable | undefined = selected
    ? SAMPLE_TABLES.find((t) => t.name === selected.tableName)
    : undefined
  const fields = useMemo(
    () => (table && selected ? rowDetailFields(table, selected.row) : []),
    [table, selected],
  )

  const copyJson = useCallback(async () => {
    if (!selected) return
    try {
      await navigator.clipboard.writeText(JSON.stringify(selected.row, null, 2))
      setCopied(true)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard can be unavailable (insecure context / denied) — fail quietly; values stay visible.
    }
  }, [selected])

  return (
    <Dialog.Root
      open={selected !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <Dialog className="p-6" size="lg">
        {table && selected ? (
          <div className="flex min-w-0 flex-col gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-kumo-tint px-2 py-0.5 text-[12px] font-medium text-kumo-default">
                <TableIcon size={12} weight="fill" className="text-kumo-brand" />
                {table.name}
              </span>
              <Dialog.Title className="mt-2 break-words text-lg font-semibold tracking-tight text-kumo-strong">
                {rowTitle(table, selected.row)}
              </Dialog.Title>
              <Dialog.Description className="mt-0.5 font-mono text-[11px] text-kumo-inactive">
                {table.name} · {rowPkValue(table, selected.row)}
              </Dialog.Description>
            </div>

            <dl className="flex max-h-[52vh] flex-col gap-2.5 overflow-y-auto pr-1">
              {fields.map((f) => {
                const resolved = f.fk ? resolveFk(SAMPLE_TABLES, f.fk, f.raw ?? '') : null
                const drillable = Boolean(resolved?.relatedRow)
                return (
                  <div
                    key={f.column.name}
                    className="grid grid-cols-[minmax(96px,34%)_minmax(0,1fr)] items-start gap-3 border-b border-kumo-line/60 pb-2.5 last:border-0"
                  >
                    <dt className="flex min-w-0 flex-wrap items-center gap-1.5 pt-0.5">
                      <code className="font-mono text-[12px] text-kumo-default">{f.column.name}</code>
                      <span className="text-[9px] font-medium uppercase tracking-wide text-kumo-inactive">
                        {f.column.type}
                      </span>
                      {f.column.pk && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-kumo-brand/10 px-1 text-[9px] font-semibold uppercase tracking-wide text-kumo-default">
                          <Key size={9} weight="fill" className="text-kumo-brand" />
                          PK
                        </span>
                      )}
                      {f.fk && (
                        <span className="rounded bg-kumo-fill px-1 text-[9px] font-medium text-kumo-subtle">
                          FK
                        </span>
                      )}
                    </dt>
                    <dd className="min-w-0 text-right">
                      {f.fk && resolved ? (
                        drillable ? (
                          <button
                            type="button"
                            onClick={() => onDrill(f.fk!, f.raw ?? '')}
                            className="group inline-flex max-w-full items-center gap-1.5 rounded-lg border border-kumo-brand/40 bg-kumo-brand/10 px-2 py-1 text-[12px] font-medium text-kumo-brand transition-colors hover:bg-kumo-brand/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand"
                            aria-label={`Open related ${resolved.target.table} record ${resolved.relatedTitle}`}
                          >
                            <span className="truncate font-mono">{f.display}</span>
                            <ArrowRight size={12} weight="bold" className="shrink-0" />
                            <span className="truncate font-sans text-kumo-default">{resolved.relatedTitle}</span>
                          </button>
                        ) : (
                          <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-kumo-line bg-kumo-fill/50 px-2 py-1 text-[12px] text-kumo-subtle">
                            <span className="truncate font-mono text-kumo-default">{f.display}</span>
                            <span className="shrink-0 text-[10px] text-kumo-inactive">
                              → {resolved.target.table}.{resolved.target.column}
                            </span>
                          </span>
                        )
                      ) : (
                        <span className="break-words font-mono text-[13px] text-kumo-default">{f.display}</span>
                      )}
                    </dd>
                  </div>
                )
              })}
            </dl>

            <div className="mt-1 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={copyJson}
                aria-live="polite"
                className={[
                  'inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg px-4 text-[13px] font-semibold tracking-[-0.1px] transition-colors',
                  'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-kumo-elevated focus-visible:ring-kumo-brand',
                  copied ? 'bg-kumo-brand/15 text-kumo-brand' : 'bg-kumo-tint text-kumo-default hover:bg-kumo-line',
                ].join(' ')}
              >
                {copied ? (
                  <>
                    <svg aria-hidden width="15" height="15" viewBox="0 0 16 16" fill="none">
                      <path d="M3 8.5l3.2 3.2L13 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="min-w-[10ch] text-left">Copied!</span>
                  </>
                ) : (
                  <>
                    <svg aria-hidden width="15" height="15" viewBox="0 0 16 16" fill="none">
                      <rect x="5.25" y="5.25" width="7.5" height="7.5" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                      <path
                        d="M3.25 10.75H2.75A1.5 1.5 0 011.25 9.25V2.75A1.5 1.5 0 012.75 1.25H9.25a1.5 1.5 0 011.5 1.5v.5"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="min-w-[10ch] text-left">Copy row as JSON</span>
                  </>
                )}
              </button>

              <Dialog.Close
                render={(props) => (
                  <button
                    {...props}
                    type="button"
                    className="inline-flex min-h-[40px] cursor-pointer items-center rounded-lg border border-kumo-line bg-kumo-base px-4 text-[13px] font-medium text-kumo-subtle transition-colors hover:bg-kumo-tint hover:text-kumo-default focus:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand"
                  >
                    Done
                  </button>
                )}
              />
            </div>
          </div>
        ) : null}
      </Dialog>
    </Dialog.Root>
  )
}
