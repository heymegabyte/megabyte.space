import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

/**
 * A generic, read-only Notion/Airtable-style data table for the OS. Typed columns + rows so later
 * absorption fires can reuse it (workspaces, gadgets, outputs, …) — a route just supplies
 * `columns` + `rows`. Semantic `<table>` markup, click-to-sort headers with `aria-sort`, hover row
 * highlight, compact density, and OPTIONAL Notion-style search. On-brand on the OS dark surfaces:
 * cyan (#00E5FF via the `kumo-brand` token) accents on the sorted header, focus ring, and search box;
 * hairline `kumo-line` dividers.
 *
 * FRONTEND-ONLY: no data fetching here — rows are passed in already-resolved. Searching + sorting are
 * purely client-side over the provided rows. Search filters FIRST, then sort applies to the result.
 *
 * OPTIONAL row interactivity: pass `onRowClick` to make rows activatable (open a detail, drill in, …).
 * When provided, every row becomes a keyboard-operable `role="button"` (Enter/Space activate) with a
 * cursor + cyan hover affordance and an accessible hint. When absent, rows render exactly as a plain
 * read-only table — no `role`, no `tabIndex`, no pointer cursor — so existing callers are unaffected.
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

function SearchGlyph() {
  // Magnifier affordance inside the search box. Inline SVG — no icon dependency.
  return (
    <svg
      aria-hidden
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive"
    >
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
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
  /**
   * Render a Notion-style search box above the table. Requires `getSearchText` to have any effect —
   * without it there's nothing to match against, so the box is not rendered.
   */
  searchable?: boolean
  /**
   * Return the searchable text for a row (e.g. `${provider} ${name} ${id}`). Matching is
   * case-insensitive substring. When absent, search is disabled even if `searchable` is true.
   */
  getSearchText?: (row: Row) => string
  /** Placeholder for the search input. */
  searchPlaceholder?: string
  /** Accessible label for the search input (defaults to the placeholder or "Search table"). */
  searchLabel?: string
  /**
   * OPTIONAL. When supplied, each row becomes activatable — clicking it (or pressing Enter/Space while
   * focused) calls this with the row. Rows gain `cursor-pointer`, a cyan hover affordance,
   * `role="button"`, `tabIndex={0}`, and an accessible activation hint. Omit for a plain read-only
   * table (rows render with no role/tabindex/cursor — fully backward-compatible).
   */
  onRowClick?: (row: Row) => void
  /**
   * Optional per-row accessible label for the activation affordance (e.g. `(row) => `Open ${row.name}``).
   * Only used when `onRowClick` is set. Defaults to a generic "Open row" hint.
   */
  rowActionLabel?: (row: Row) => string
}

export default function DataTable<Row>({
  columns,
  rows,
  rowKey,
  caption,
  emptyState,
  initialSort,
  searchable,
  getSearchText,
  searchPlaceholder = 'Search…',
  searchLabel,
  onRowClick,
  rowActionLabel,
}: DataTableProps<Row>) {
  const interactive = Boolean(onRowClick)
  const [sort, setSort] = useState<SortState>(initialSort ?? null)
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  // Search is only live when the caller both opts in AND supplies a text extractor.
  const searchEnabled = Boolean(searchable && getSearchText)

  const filteredRows = useMemo(() => {
    if (!searchEnabled) return rows
    const q = query.trim().toLowerCase()
    if (!q) return rows
    const getText = getSearchText! // guarded by searchEnabled
    return rows.filter((row) => getText(row).toLowerCase().includes(q))
  }, [rows, query, searchEnabled, getSearchText])

  const sortedRows = useMemo(() => {
    if (!sort) return filteredRows
    const col = columns.find((c) => c.key === sort.key)
    if (!col?.sort) return filteredRows
    const cmp = col.sort
    const next = filteredRows.slice().sort(cmp)
    if (sort.dir === 'desc') next.reverse()
    return next
  }, [filteredRows, sort, columns])

  function toggleSort(key: string) {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: 'asc' }
      if (prev.dir === 'asc') return { key, dir: 'desc' }
      return null // asc → desc → unsorted
    })
  }

  // Keep focus available for Escape-to-clear; no imperative focus steal on mount.
  useEffect(() => {
    if (!searchEnabled) setQuery('')
  }, [searchEnabled])

  const accessibleSearchLabel = searchLabel ?? searchPlaceholder ?? 'Search table'
  const trimmedQuery = query.trim()

  const searchBox = searchEnabled ? (
    <div className="relative mb-3">
      <SearchGlyph />
      <input
        ref={inputRef}
        type="text"
        role="searchbox"
        inputMode="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && query) {
            e.preventDefault()
            setQuery('')
          }
        }}
        placeholder={searchPlaceholder}
        aria-label={accessibleSearchLabel}
        className="h-9 w-full rounded-lg border border-kumo-line bg-kumo-base pl-9 pr-9 text-[13px] tracking-[-0.25px] text-kumo-default placeholder:text-kumo-inactive transition-[border-color,box-shadow] duration-150 ease-out focus:border-kumo-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand/50 sm:max-w-xs"
      />
      {query ? (
        <button
          type="button"
          onClick={() => {
            setQuery('')
            inputRef.current?.focus()
          }}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-kumo-inactive transition-colors hover:bg-kumo-tint hover:text-kumo-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand"
        >
          <svg aria-hidden width="13" height="13" viewBox="0 0 14 14" fill="none">
            <path d="M3.5 3.5l7 7M10.5 3.5l-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      ) : null}
    </div>
  ) : null

  // Honest-empty (no rows at all) → the caller's empty state, no search box (nothing to search).
  if (rows.length === 0 && emptyState) {
    return <div className="py-16 text-center text-[13px] text-kumo-subtle">{emptyState}</div>
  }

  // Lying-empty would be wrong here: rows exist but the filter matched none → a tailored message
  // that names the query, with the search box kept so the user can refine/clear.
  const noMatches = searchEnabled && trimmedQuery.length > 0 && sortedRows.length === 0

  return (
    <div>
      {searchBox}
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
            {noMatches ? (
              <tr>
                <td colSpan={columns.length} className="px-3.5 py-16 text-center text-[13px] text-kumo-subtle">
                  No matches for &ldquo;{trimmedQuery}&rdquo;
                </td>
              </tr>
            ) : (
              sortedRows.map((row, i) => (
                <tr
                  key={rowKey(row, i)}
                  {...(interactive
                    ? {
                        role: 'button',
                        tabIndex: 0,
                        'aria-label': rowActionLabel?.(row) ?? 'Open row',
                        onClick: () => onRowClick!(row),
                        onKeyDown: (e: KeyboardEvent<HTMLTableRowElement>) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            onRowClick!(row)
                          }
                        },
                      }
                    : {})}
                  className={[
                    'border-b border-kumo-line/60 transition-colors last:border-0',
                    interactive
                      ? 'cursor-pointer hover:bg-kumo-brand/10 focus:outline-none focus-visible:bg-kumo-brand/10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-kumo-brand'
                      : 'hover:bg-kumo-tint',
                  ].join(' ')}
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
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
