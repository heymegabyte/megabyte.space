import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

/**
 * "Native Cloudflare OS only" mode — a client-side VIEW preference (like sidebar-collapsed + theme,
 * persisted in localStorage, not a server feature flag). When on, the sidebar + ⌘K hide every custom
 * surface we added so the operator sees + fully uses ONLY stock Cloudflare OS. See `nativeRoutes.ts`
 * for the native/custom classification.
 *
 * Mounted high (in `__root.tsx`, around the authed shell) so BOTH the sidebar toggle and the
 * CommandPalette — which live in different subtrees — share one state. The hook is FAIL-SOFT
 * (returns the safe default "show everything" when no provider is present) so a consumer rendered
 * outside the provider during an auth transition never throws (per the fire-90 fail-soft lesson).
 */

const STORAGE_KEY = 'gadgets:native-os-only'

function readNativeOsOnly(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

/** True once the operator has explicitly toggled, so the Flagship server-side default never
 *  overrides a deliberate choice. Distinguishes "unset" from an explicit "0". */
function hasExplicitPref(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null
  } catch {
    return false
  }
}

interface NativeOsModeValue {
  /** When true, hide every custom surface — show only native Cloudflare OS. */
  nativeOsOnly: boolean
  toggleNativeOsOnly: () => void
}

const NativeOsModeContext = createContext<NativeOsModeValue | null>(null)

export function NativeOsModeProvider({ children }: { children: ReactNode }) {
  // Read synchronously for the initial state so the rail doesn't flash all-surfaces then filter.
  const [nativeOsOnly, setNativeOsOnly] = useState<boolean>(readNativeOsOnly)

  // Server-side DEFAULT via Cloudflare Flagship (flag `native_os_only`), evaluated at the edge by the
  // router's /api/flags (estate idea #5). Applies ONLY when the operator has NOT explicitly toggled
  // (localStorage unset) — so an admin can dark-launch / estate-wide-default native mode from Flagship
  // without a redeploy, while a deliberate local choice always wins. Fail-soft: any fetch miss leaves
  // the local default untouched. The user's explicit toggle still persists to localStorage as before.
  useEffect(() => {
    if (hasExplicitPref()) return
    let cancelled = false
    fetch('/api/flags', { headers: { accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d && typeof d.native_os_only === 'boolean' && !hasExplicitPref()) {
          setNativeOsOnly(d.native_os_only)
        }
      })
      .catch(() => {
        /* fail-soft: Flagship/network miss ⇒ keep the local default */
      })
    return () => {
      cancelled = true
    }
  }, [])

  const value = useMemo<NativeOsModeValue>(
    () => ({
      nativeOsOnly,
      toggleNativeOsOnly: () =>
        setNativeOsOnly((prev) => {
          const next = !prev
          try {
            localStorage.setItem(STORAGE_KEY, next ? '1' : '0')
          } catch {
            /* storage blocked — in-memory toggle still works for the session */
          }
          return next
        }),
    }),
    [nativeOsOnly],
  )

  return <NativeOsModeContext.Provider value={value}>{children}</NativeOsModeContext.Provider>
}

/**
 * Fail-soft: outside a provider, default to native mode OFF (show everything) instead of throwing —
 * so SidebarItem / CommandPalette never crash when rendered during an anonymous→signin transition.
 */
export function useNativeOsMode(): NativeOsModeValue {
  return useContext(NativeOsModeContext) ?? { nativeOsOnly: false, toggleNativeOsOnly: () => {} }
}
