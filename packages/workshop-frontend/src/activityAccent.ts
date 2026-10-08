import type { RowAccent } from './surfaceAccent'

/** The lifecycle state of an Activity/Approvals entry — mirrors the per-gadget ActionLogEntry vocab. */
export type EntryState = 'pending' | 'approved' | 'rejected' | 'observed' | 'enabled'

/**
 * Per-state ROW accent for the Activity feed + approval gate — the surfaceAccent left-border shared
 * with Logs / Domains / Queues, so the attention mapping can't drift apart across the Operate
 * surfaces. `pending` = the needs-your-sign-off row (warning); `rejected` = the attention-worthy
 * negative outcome (danger); `observed` = a low-salience auto-observation (muted); `approved` /
 * `enabled` = resolved + quiet (none). GRAPHICAL only — a left border, never colored text — so it
 * stays AA in BOTH themes (see memory kumo-accent-text-not-aa-in-light). Pure + total — exhaustively
 * unit-tested in activityAccent.test.ts.
 *
 * Named `activityAccent` (not `activity`) because `Activity.tsx` already occupies that
 * case-insensitive module slot — a lowercase `activity.ts` makes every `./Activity` import ambiguous.
 */
export function activityAccent(state: EntryState): RowAccent {
  switch (state) {
    case 'rejected':
      return 'danger'
    case 'pending':
      return 'warning'
    case 'observed':
      return 'muted'
    case 'approved':
    case 'enabled':
    default:
      return 'none'
  }
}
