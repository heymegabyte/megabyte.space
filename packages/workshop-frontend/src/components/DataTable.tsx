import { useMemo, useState, type ReactNode } from 'react'

/**
 * A generic, read-only Notion/Airtable-style data table for the OS. Typed columns + rows so later
 * absorption fires can reuse it (workspaces, gadgets, outputs, …) — a route just supplies
 * `columns` + `rows`. Semantic `<table>` markup, click-to-sort headers with `aria-sort`, hover row
 * highlight, compact density. On-brand on the OS dark surfaces: cyan (#00E5FF via the `kumo-brand`
 * token) accents on the sorted header + focus ring, hairline `kumo-line` dividers.
 *
 * FRONTEND-ONLY: no data fetching here — rows are passed in already-resolved. Sorting is purely
 * client-side over the provided rows.
 */

export type DataTableColumn<Row> = {
  /** Stable key — also the default `aria`/`key` identity for the column. */
  key: string
  /** Header label shown to the user. */
  header: string
  /** Cell renderer. Return a string/number for text, or any node for richer cells. */
  cell: (row: Row) => ReactNode
  /**
   * Sort comparator. When present the header becomes a sort button. Omit for an unsortable column.
   * Return <0 if `a` precedes `b`, >0 if it follows (ascending order).
   */
  sort?: (a: Row, b: Row) => number
  /** Right-align the cell (numeric columns). */
  align?: 'left' | 'right'
  /** Optional accessible label for the header's sort button when `header` isn't descriptive alone. */
  sortLabel?: string
}

type SortState = { key: string; dir: 'asc' | 'desc' } | null

function SortGlyph({ dir }: { dir: 'asc' | 'desc' | null }) {
  // Inline SVG (zero icon-package dependency) so the component is self-contained + CSP-safe.
  // Neutral chevrons when unsorted; the active direction glows cyan via `text-kumo-brand`.
  return (
    <span
      aria-hidden
      className={[
        'ml-1 inline-flex flex-col leading-none transition-colors',
        dir ? 'text-kumo-brand' : 'text-kumo-inactive group-hover:text-kumo-subtle',
      ].join(' ')}
    >
      <svg width="8" height="5" viewBox="0 0 8 5" fill="none" className={dir === 'asc' ? 'opacity-100' : 'opacity-40'}>
        <path d="M4 0L8 5H0L4 0Z" fill="currentColor" />
      </svg>
      <svg width="8" height="5" viewBox="0 0 8 5" fill="none" className={dir === 'desc' ? 'opacity-100' : 'opacity-40'}>
        <path d="M4 5L0 0H8L4 5Z" fill="currentColor" />
      </svg>
    </span>
  )
}

export type DataTableProps<Row> = {
  columns: ReadonlyArray<DataTableColumn<Row>>
  rows: ReadonlyArray<Row>
  /** Stable per-row key for React. */
  rowKey: (row: Row, index: number) => string
  /** Optional caption for screen readers (visually hidden). */
  caption?: string
  /** Shown when `rows` is empty. */
  emptyState?: ReactNode
  /** Initial sort — defaults to unsorted (rows render in supplied order). */
  initialSort?: { key: string; dir: 'asc' | 'desc' }
}

export default function DataTable<Row>({
  columns,
  rows,
  rowKey,
  caption,
  emptyState,
  initialSort,
}: DataTableProps<Row>) {
  const [sort, setSort] = useState<SortState>(initialSort ?? null)

  const sortedRows = useMemo(() => {
    if (!sort) return rows
    const col = columns.find((c) => c.key === sort.key)
    if (!col?.sort) return rows
    const cmp = col.sort
    const next = rows.slice().sort(cmp)
    if (sort.dir === 'desc') next.reverse()
    return next
  }, [rows, sort, columns])

  function toggleSort(key: string) {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: 'asc' }
      if (prev.dir === 'asc') return { key, dir: 'desc' }
      return null // asc → desc → unsorted
    })
  }

  if (rows.length === 0 && emptyState) {
    return <div className="py-16 text-center text-[13px] text-kumo-subtle">{emptyState}</div>
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-kumo-line bg-kumo-elevated">
      <table className="w-full border-collapse text-left text-[13px] leading-[18px] tracking-[-0.25px]">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-kumo-line">
            {columns.map((col) => {
              const active = sort?.key === col.key
              const ariaSort: 'ascending' | 'descending' | 'none' = active
                ? sort!.dir === 'asc'
                  ? 'ascending'
                  : 'descending'
                : 'none'
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={col.sort ? ariaSort : undefined}
                  className={[
                    'px-3.5 py-2.5 font-medium text-kumo-subtle',
                    col.align === 'right' ? 'text-right' : 'text-left',
                  ].join(' ')}
                >
                  {col.sort ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      aria-label={
                        col.sortLabel ??
                        `Sort by ${col.header}${active ? (sort!.dir === 'asc' ? ', ascending' : ', descending') : ''}`
                      }
                      className={[
                        'group inline-flex cursor-pointer items-center rounded-md px-1 py-0.5 transition-colors',
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand',
                        active ? 'text-kumo-strong' : 'hover:text-kumo-default',
                        col.align === 'right' ? 'flex-row-reverse' : '',
                      ].join(' ')}
                    >
                      <span className="uppercase tracking-wider text-[11px]">{col.header}</span>
                      <SortGlyph dir={active ? sort!.dir : null} />
                    </button>
                  ) : (
                    <span className="inline-block px-1 py-0.5 text-[11px] uppercase tracking-wider">
                      {col.header}
                    </span>
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row, i) => (
            <tr
              key={rowKey(row, i)}
              className="border-b border-kumo-line/60 transition-colors last:border-0 hover:bg-kumo-tint"
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={[
                    'px-3.5 py-2.5 text-kumo-default',
                    col.align === 'right' ? 'text-right tabular-nums' : 'text-left',
                  ].join(' ')}
                >
                  {col.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
