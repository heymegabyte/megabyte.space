/**
 * Per-status ROW accent — the left-border that lifts attention-worthy rows (errors, warnings, a
 * paused consumer) out of a dense Operate list (Logs / Domains / Queues) at a glance. Shared across
 * those surfaces so the mapping can't drift apart (fire-243 Beautify-10x).
 *
 * GRAPHICAL only — a left border, NEVER colored text — so it stays AA in BOTH themes (small colored
 * text fails light-mode contrast; see memory kumo-accent-text-not-aa-in-light). Every row carries
 * `border-l-2`, so the 2px gutter is constant and there is NO layout shift between an accented row and
 * a quiet one: quiet/healthy rows get a transparent border, attention rows a status color.
 */
export type RowAccent = 'none' | 'muted' | 'warning' | 'danger'

/**
 * Map a row's accent level to its Tailwind left-border color class (pair with `border-l-2`).
 * Pure + total — exhaustively unit-tested in surfaceAccent.test.ts.
 */
export function accentBorder(accent: RowAccent): string {
  switch (accent) {
    case 'danger':
      return 'border-l-kumo-danger'
    case 'warning':
      return 'border-l-kumo-warning'
    case 'muted':
      return 'border-l-kumo-inactive'
    case 'none':
    default:
      return 'border-l-transparent'
  }
}
