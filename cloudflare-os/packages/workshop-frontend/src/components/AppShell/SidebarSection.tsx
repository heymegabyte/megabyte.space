import { useEffect, useState, type ReactNode } from 'react'
import { CaretRight } from '@phosphor-icons/react'

/**
 * A collapsible section (dropdown) in the sidebar. The header is a disclosure button that
 * expands/collapses its rows; the open/closed state persists per-section in localStorage so the
 * user's choice survives reloads.
 *
 * Defaults OPEN — nothing is hidden on first run (no surprise, and the native-mode / scroll
 * verifiers still see every row); the value is the ability to COLLAPSE a group you aren't using so
 * the long rail stays scannable (per embarrassingly-easy-to-use).
 *
 * Two pass-throughs render the children FLAT with no disclosure (a collapsed group with no visible
 * header would strand its rows unreachably):
 *   • `collapsed` (icon-only sidebar) — there are no section headers in icon-only mode.
 *   • `showHeader={false}` — the Operate group in "Native OS only" mode, where every row nulls out
 *     and a lone header would orphan.
 */
const STORAGE_KEY = 'kumo.sidebar.sections.v1'

function readState(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {}
  } catch {
    return {}
  }
}

function writeOpen(id: string, open: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readState(), [id]: open }))
  } catch {
    /* storage disabled / over quota — in-memory state still drives the UI this session */
  }
}

export default function SidebarSection({
  id,
  title,
  collapsed,
  showHeader = true,
  defaultOpen = true,
  children,
}: {
  id: string
  title: string
  /** Sidebar icon-only mode (NOT the section's open state). */
  collapsed: boolean
  showHeader?: boolean
  defaultOpen?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState<boolean>(() => {
    const saved = readState()[id]
    return typeof saved === 'boolean' ? saved : defaultOpen
  })

  useEffect(() => {
    writeOpen(id, open)
  }, [id, open])

  // Icon-only sidebar OR a suppressed header → render rows flat, no disclosure (never strand rows
  // behind an invisible header).
  if (collapsed || !showHeader) return <>{children}</>

  const regionId = `sidebar-section-${id}`
  return (
    <div className="flex flex-col">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={regionId}
        onClick={() => setOpen((v) => !v)}
        className="group press flex w-full cursor-pointer items-center gap-1.5 rounded-md px-3 pb-1 pt-3 text-left transition-colors hover:bg-kumo-tint"
      >
        <CaretRight
          size={10}
          weight="bold"
          aria-hidden
          className={[
            'shrink-0 text-kumo-inactive transition-transform duration-200 ease-out group-hover:text-kumo-default motion-reduce:transition-none',
            open ? 'rotate-90' : '',
          ].join(' ')}
        />
        <span className="text-[10px] font-semibold uppercase tracking-wider text-kumo-inactive transition-colors group-hover:text-kumo-default">
          {title}
        </span>
      </button>
      {/* grid-rows 0fr→1fr is a CSS-only smooth collapse of variable-height content; the inner
          overflow-hidden clips during collapse, and `inert` pulls the hidden rows out of the tab
          order + a11y tree when closed. `-ml-2 pl-2` extends the clip box to the rail's left so the
          active row's cyan glow isn't shaved. */}
      <div
        id={regionId}
        role="group"
        aria-label={title}
        inert={!open}
        className={[
          'grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none',
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
        ].join(' ')}
      >
        <div className="-ml-2 flex min-h-0 flex-col gap-0.5 overflow-hidden pl-2">{children}</div>
      </div>
    </div>
  )
}
