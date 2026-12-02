/**
 * Automations data model + pure helpers — recurring + event-triggered work that runs unattended (the
 * autonomous-OS backbone: schedule a gadget, trigger it on an event, let Megabyte run it). The route is
 * a thin view; the derived logic (the live-integrations band + building a new automation) is pure +
 * unit-proven in automations.test.ts, per the "pure-logic unit test beats mutable-account verify" lesson.
 *
 * DEMO-LEVEL + HONEST: SAMPLE automations + schedules; the live scheduling/trigger bridge is a later
 * slice. DEPTH (fire-220): a LIVE band reads the REAL connectable integrations (listGatekeeperVendors —
 * the third-party services this account can act through) above the sample schedules; the honest hybrid
 * chip "Live integrations · sample schedules". listGatekeeperVendors is a NEW RPC family for the DEPTH
 * bands (spreads live coverage past whoami/listWorkspaces/getCloudflareUsage/listConnectedAccounts).
 */

export type Automation = { name: string; trigger: string; next: string; status: 'Active' | 'Paused' }

export const EXAMPLE_AUTOMATIONS: Automation[] = [
  { name: 'Daily digest email', trigger: 'Every day · 9:00 AM', next: 'in 3h', status: 'Active' },
  { name: 'Reconcile resources', trigger: 'Every 15 minutes', next: 'in 7m', status: 'Active' },
  { name: 'Weekly metrics report', trigger: 'Mondays · 8:00 AM', next: 'in 2d', status: 'Paused' },
]

export const SCHEDULES = ['Every day', 'Every hour', 'On a webhook', 'When a goal needs it']

/** Build a new automation from the composer (a trimmed name + the chosen schedule). Pure — the composer runs through it. */
export function buildAutomation(name: string, schedule: string): Automation {
  return { name: name.trim(), trigger: schedule, next: 'in 1h', status: 'Active' }
}

/** A minimal connectable-integration shape — only what the live band reads (from listGatekeeperVendors). */
export type AutomationVendorLike = { displayName: string; unavailable?: boolean }

export type AutomationsLiveSummary = {
  headline: string
  sub: string
  state: 'loading' | 'unavailable' | 'empty' | 'ready'
  names: string[]
}

/**
 * Summarize the REAL connectable integrations (from AuthenticatedApi.listGatekeeperVendors) into the live
 * band: how many third-party services this account can wire into automations, plus up to 4 names. Fail-soft:
 * loading (not resolved) / unavailable (null — the RPC failed) / empty (none connectable) / ready. Vendors
 * flagged `unavailable` (a bound gatekeeper that couldn't be queried) are excluded — they can't be used.
 * Pure — the DEPTH band runs entirely through this (same shape as presence's summarizePresence).
 */
export function summarizeAutomationVendors(
  vendors: AutomationVendorLike[] | null,
  loaded: boolean,
): AutomationsLiveSummary {
  if (!loaded) return { headline: 'Loading…', sub: 'Checking available integrations', state: 'loading', names: [] }
  if (!vendors) return { headline: 'Unavailable', sub: "Couldn't load integrations right now", state: 'unavailable', names: [] }
  const usable = vendors.filter((v) => !v.unavailable)
  if (usable.length === 0) {
    return { headline: 'No integrations yet', sub: 'Connect a service to trigger automations', state: 'empty', names: [] }
  }
  const names = usable.map((v) => v.displayName.trim()).filter(Boolean)
  const shown = names.slice(0, 4)
  const more = names.length - shown.length
  const n = usable.length
  const sub =
    shown.length === 0
      ? 'Ready to wire into your automations'
      : more > 0
        ? `${shown.join(' · ')} · +${more} more`
        : shown.join(' · ')
  return { headline: `${n} integration${n === 1 ? '' : 's'} available`, sub, state: 'ready', names: shown }
}
