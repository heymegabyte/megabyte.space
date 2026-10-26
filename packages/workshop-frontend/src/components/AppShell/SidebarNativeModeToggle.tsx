import { Eye, EyeSlash } from '@phosphor-icons/react'
import { Tooltip } from '@cloudflare/kumo'
import { useNativeOsMode } from '../../NativeOsModeContext'

/**
 * Sidebar footer toggle for "Native Cloudflare OS only" mode. On → the sidebar + ⌘K hide every
 * custom surface we added, leaving just the stock Cloudflare OS surfaces (so they can be seen + used
 * without dead rows leading to half-built pages). Pinned above the utility strip. `role="switch"`
 * for correct a11y semantics; icon-only + tooltip when the rail is collapsed.
 */
export default function SidebarNativeModeToggle({ collapsed = false }: { collapsed?: boolean }) {
  const { nativeOsOnly, toggleNativeOsOnly } = useNativeOsMode()
  const tooltip = nativeOsOnly
    ? 'Native Cloudflare OS only — click to show all features'
    : 'Hide custom pages — show only native Cloudflare OS'

  if (collapsed) {
    return (
      <div className="flex shrink-0 justify-center border-t border-kumo-line bg-kumo-elevated px-1.5 py-2">
        <Tooltip
          content={tooltip}
          render={(
            <button
              type="button"
              role="switch"
              aria-checked={nativeOsOnly}
              aria-label={tooltip}
              onClick={toggleNativeOsOnly}
              className={[
                'flex h-8 w-8 cursor-pointer items-center justify-center rounded-md transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring focus-visible:ring-offset-2 focus-visible:ring-offset-kumo-elevated',
                nativeOsOnly
                  ? 'bg-kumo-fill text-kumo-brand'
                  : 'text-kumo-inactive hover:bg-kumo-tint hover:text-kumo-default',
              ].join(' ')}
            >
              {nativeOsOnly ? <EyeSlash size={15} /> : <Eye size={15} />}
            </button>
          )}
        />
      </div>
    )
  }

  return (
    <div className="shrink-0 border-t border-kumo-line bg-kumo-elevated px-2 py-2">
      <button
        type="button"
        role="switch"
        aria-checked={nativeOsOnly}
        onClick={toggleNativeOsOnly}
        title={tooltip}
        className="group flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-default transition-colors hover:bg-kumo-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring focus-visible:ring-offset-2 focus-visible:ring-offset-kumo-elevated"
      >
        <span className="flex h-5 w-5 shrink-0 items-center justify-center text-kumo-subtle transition-colors group-hover:text-kumo-default">
          {nativeOsOnly ? <EyeSlash size={14} /> : <Eye size={14} />}
        </span>
        <span className="min-w-0 flex-1 truncate text-left">Native OS only</span>
        {/* Decorative switch track — the button itself carries the switch role + aria-checked. */}
        <span
          aria-hidden="true"
          className={[
            'relative h-[18px] w-8 shrink-0 rounded-full transition-colors',
            nativeOsOnly ? 'bg-kumo-brand' : 'bg-kumo-line',
          ].join(' ')}
        >
          <span
            className={[
              'absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white shadow-sm transition-transform',
              nativeOsOnly ? 'translate-x-[16px]' : 'translate-x-[2px]',
            ].join(' ')}
          />
        </span>
      </button>
    </div>
  )
}
