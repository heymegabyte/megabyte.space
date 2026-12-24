// Settings-hub preferences logic.
//
// Theme mode lives in theme.ts (the shared applicator that sets data-mode on <html>). This module
// owns the *density* preference — the other client-only appearance choice — plus the small pure
// helpers the Settings hub needs. Kept here (not inline in the route) to match the codebase pattern
// (notifications.ts / secrets.ts / theme.ts) and so the branches are deterministically unit-testable.

import type { ThemeMode } from './theme'

/** Re-exported so the Settings route imports one appearance vocabulary. */
export type ThemeChoice = ThemeMode

export type DensityMode = 'comfortable' | 'compact'

export const DENSITY_MODES: readonly DensityMode[] = ['comfortable', 'compact'] as const

const DENSITY_STORAGE_KEY = 'gadgets:density'
const DEFAULT_DENSITY: DensityMode = 'comfortable'

export function isDensityMode(value: string | null): value is DensityMode {
  return value === 'comfortable' || value === 'compact'
}

export function readDensity(): DensityMode {
  try {
    const stored = window.localStorage.getItem(DENSITY_STORAGE_KEY)
    return isDensityMode(stored) ? stored : DEFAULT_DENSITY
  } catch {
    return DEFAULT_DENSITY
  }
}

export function writeDensity(mode: DensityMode): void {
  try {
    window.localStorage.setItem(DENSITY_STORAGE_KEY, mode)
  } catch {
    // Ignore storage failures; the choice still applies for this session.
  }
  applyDensity(mode)
}

/** Reflect the density on <html data-density> so CSS/components can respond; returns what was set. */
export function applyDensity(mode: DensityMode): DensityMode {
  try {
    document.documentElement.setAttribute('data-density', mode)
  } catch {
    // Non-DOM environment (tests) — the stored value is still the source of truth.
  }
  return mode
}

export function applyStoredDensity(): DensityMode {
  return applyDensity(readDensity())
}

/**
 * Normalize a display-name draft before it reaches setOwnDisplayName: trim, collapse inner runs of
 * whitespace, cap length. Returns "" for an empty/whitespace-only draft so the caller can treat it as
 * "nothing to save" (and keep the previous name). Bounds a client-supplied value per the per-user
 * store hygiene lesson.
 */
export function clampDisplayName(raw: string): string {
  const collapsed = raw.replace(/\s+/g, ' ').trim()
  return collapsed.slice(0, 80)
}
