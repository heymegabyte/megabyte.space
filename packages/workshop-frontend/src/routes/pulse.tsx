import { useCallback, useEffect, useMemo, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  CaretDown,
  ChartLineUp,
  Clock,
  Cpu,
  Gauge,
  Lightning,
  PlugsConnected,
  Pulse,
  PushPin,
  ShieldCheck,
  Sparkle,
  TrendUp,
  WarningCircle,
  type Icon,
} from '@phosphor-icons/react'
import { DropdownMenu } from '@cloudflare/kumo'
import {
  SUGGESTED_MODELS,
  type AiChatAuthorInfo,
  type AiModelProvider,
  type CloudflareUsageInfo,
  type WorkspaceMetadataWithTimestamps,
  type NewApprovalInput,
} from '@gadgets/workshop-shared/api'
import { useAuthenticatedApi } from '../AuthContext'
import { useUiFeatureFlag } from '../FeatureFlagsContext'
import { useDocumentTitle } from '../useDocumentTitle'

// Pulse — the Opportunity Engine, first slice (North Star WS-N1). The North Star's defining
// principle is that Megabyte operates around OPPORTUNITIES + OUTCOMES, not commands: instead of a
// blank prompt waiting for an instruction, Pulse proactively surfaces the next worthwhile move.
//
// HONEST + REAL (frontend-only, existing RPCs — no new backend): on mount we fetch the user's
// available models (`listModels()`) and gadgets (`listWorkspaces()`), then COMPUTE the opportunities.
// `SUGGESTED_MODELS` is the full known catalog (9); `listModels()` is what's actually usable
// (currently ~2 Cloudflare). We only ever render an opportunity that is GENUINELY TRUE for this
// workspace — never fabricated, never padded. Fails SOFT: an RPC error leaves a calm empty state,
// never a crash. Gated behind the `pulse` UI flag (dev:true → visible locally; default:true, flag
// kept as a killswitch). Authed routes render inside AppShell; this just supplies the page body.
//
// Each opportunity is a calm card: a cyan icon + bold title + one-line + an expandable "Why"
// (the evidence, a real disclosure toggle with aria-expanded) + an actions row — a primary cyan
// "Implement" that navigates to where the move happens, a "Snooze" that hides it for 3 days (it
// re-surfaces on its own after), and a "Dismiss" that hides it for good. Both the dismissed ids and
// the snooze-until times persist server-side per-user, so they sync across devices + survive a
// storage clear; each action offers a calm inline Undo.

export const Route = createFileRoute('/pulse')({
  component: PulseRoute,
})

/** A single computed opportunity. `id` is stable so a dismissal persists across reloads. */
type Opportunity = {
  id: string
  icon: Icon
  title: string
  summary: string
  /** The evidence behind the opportunity — shown in the expandable "Why". */
  why: string
  /** Label for the primary action button. */
  actionLabel: string
  /** Where "Implement" navigates to. */
  to: string
}

/** Snooze-duration choices. "Snooze" (one click) uses the sensible default; a caret opens the full
 *  picker. The snooze-until persists server-side (`snoozeOpportunity` takes the chosen durationMs),
 *  so the choice syncs across devices + survives a storage clear. */
const DAY_MS = 24 * 60 * 60 * 1000
const SNOOZE_OPTIONS: { label: string; ms: number }[] = [
  { label: '1 day', ms: DAY_MS },
  { label: '3 days', ms: 3 * DAY_MS },
  { label: '1 week', ms: 7 * DAY_MS },
]
const DEFAULT_SNOOZE_MS = 3 * DAY_MS // the one-click Snooze default (the middle, sensible option)
/** Human label for a snooze duration (for the undo banner); falls back to the default's label. */
function snoozeLabel(ms: number | undefined): string {
  return SNOOZE_OPTIONS.find((o) => o.ms === ms)?.label ?? '3 days'
}

/** Count every model in the known catalog (`SUGGESTED_MODELS`), across all providers. */
function countKnownModels(): number {
  let total = 0
  for (const provider of Object.keys(SUGGESTED_MODELS) as AiModelProvider[]) {
    total += Object.keys(SUGGESTED_MODELS[provider]).length
  }
  return total
}

/** USD formatter for the per-workspace AI inference cost (4dp — costs are small). */
function formatCost(totalCost: number): string {
  return `$${totalCost.toFixed(4)}`
}

/**
 * Render a human list of names, BOUNDED so a long expired-credential set can't produce a wall of text:
 * 1→"A", 2→"A and B", 3→"A, B and C", ≥4→"A, B and N more". Pure, so the reconnect copy is unit-tested.
 */
function formatNameList(names: readonly string[]): string {
  if (names.length === 0) return ''
  if (names.length === 1) return names[0]
  if (names.length === 2) return `${names[0]} and ${names[1]}`
  if (names.length === 3) return `${names[0]}, ${names[1]} and ${names[2]}`
  return `${names[0]}, ${names[1]} and ${names.length - 2} more`
}

/**
 * Compute the TRUE opportunities for this workspace. Only genuinely-true ones are returned — an
 * opportunity that doesn't apply is simply absent (never a fabricated or padded card).
 *
 *  1. Unlock more models — when the usable model count is below the known catalog.
 *  1b. Choose a default model — when models ARE usable but none is set as the default.
 *  1c. Default model unavailable — when a default IS set but its model left the usable set.
 *  1d. Approaching your AI request limit — when the account is METERED and today's AI-request use is
 *      ≥80% of the daily limit (threads getCloudflareUsage, the first signal off a NEW input beyond the
 *      saturated 6-input space). Absent on an unlimited account (the live prod state), so it never lies.
 *  2. Build your first gadget (0 gadgets) OR a calm activity insight (≥1 gadget).
 *  2b. Cost spike — when one gadget dominates (≥60% of) a non-trivial AI spend across ≥2 gadgets.
 *  3. Pin a favorite — when there are gadgets but none are pinned to the sidebar.
 *  3b. Revisit a stale workspace — when a gadget hasn't been opened in ≥2 weeks (re-engagement).
 *  4. Reconnect an integration — when ≥1 connected integration's credentials have expired (urgent:
 *     gadgets using it will fail until reconnected). NAMES the specific integration(s) so it's directly
 *     actionable (parity with the model/gadget/cost detectors), not a bare count to hunt down.
 *  5. Connect an integration — ONLY when you have a gadget that could use one AND haven't connected
 *     any integration yet (never a standing nudge; disappears once you've connected one).
 *
 * Exported so the honesty contract above is locked by a pure-function unit test (pulseOpportunities.test.ts).
 */
export function computeOpportunities(
  availableModels: readonly AiChatAuthorInfo[],
  gadgets: readonly WorkspaceMetadataWithTimestamps[],
  preferredModel: string | null,
  connectedAccountCount: number,
  expiredConnections: readonly string[],
  now: number,
  usage: CloudflareUsageInfo | null = null,
): Opportunity[] {
  const opportunities: Opportunity[] = []

  // 1. Unlock more AI models — TRUE only when fewer models are usable than the catalog knows about.
  const totalKnown = countKnownModels()
  const available = availableModels.length
  if (available < totalKnown) {
    const locked = totalKnown - available
    opportunities.push({
      id: 'unlock-models',
      icon: Lightning,
      title: `Unlock ${locked} more AI model${locked === 1 ? '' : 's'}`,
      summary: `Only ${available} of ${totalKnown} models are usable right now.`,
      why: `Only ${available} of ${totalKnown} models are usable. Enabling more providers (Anthropic, OpenAI, Google, DeepSeek) unlocks Claude, GPT & Gemini for your gadgets.`,
      actionLabel: 'Enable providers',
      to: '/models',
    })
  }

  // 1b. Choose a default model — TRUE only when models ARE usable but none is set as the DEFAULT
  //     model for chats & gadgets (getPreferredModel() === null). Links to /models, where setting a
  //     default lives (the DefaultBadge row). NOTE: this is `preferredModel` (the default a new chat
  //     uses) — NOT the "quick model" (lightweight title-gen) on /providers, which is hardcoded in
  //     AI Gateway mode anyway. The copy names the DEFAULT model so it matches what clicking it sets.
  if (preferredModel === null && available > 0) {
    opportunities.push({
      id: 'set-default-model',
      icon: Cpu,
      title: 'Choose your default model',
      summary: 'Pick the model your chats and gadgets use by default.',
      why: 'No default model is set, so new chats and gadgets fall back to whichever model happens to be first available. Choosing one in the model catalog makes your preferred model — and provider — the default everywhere.',
      actionLabel: 'Choose a model',
      to: '/models',
    })
  }

  // 1c. Default model unavailable — TRUE when a default IS set but that model is no longer usable (its
  //     provider was disabled / it left the catalog). `preferredModel` and `availableModels[].id` share
  //     the catalog model-id space (models.tsx only lets you set the default from an available row and
  //     badges availability by the same id via `availableIds.has(r.modelId)`), so a non-match is a REAL
  //     orphaned default — new chats & gadgets then silently fall back to whatever's first available,
  //     quietly ignoring the user's deliberate choice. Mutually exclusive with set-default-model (null
  //     vs set); absent when nothing is usable (unlock-models leads — no replacement to recommend).
  if (preferredModel !== null && available > 0 && !availableModels.some((m) => m.id === preferredModel)) {
    opportunities.push({
      id: 'default-model-unavailable',
      icon: WarningCircle,
      title: 'Your default model is unavailable',
      summary: `“${preferredModel}” is your default but isn’t usable right now.`,
      why: `Your default model “${preferredModel}” is no longer in your usable set — its provider may have been disabled. New chats and gadgets silently fall back to whatever model is first available, ignoring your choice. Pick a new default in the model catalog to stay in control.`,
      actionLabel: 'Choose a model',
      to: '/models',
    })
  }

  // 1d. Approaching your AI request limit — TRUE only when the account is METERED (limits enabled, not
  //     unlimited) and today's AI-request use is ≥80% of the daily limit. Threads a NEW input,
  //     `getCloudflareUsage` (the same RPC /billing + /metrics + /ai-gateway read) — the first detector
  //     off a signal beyond the 6-input space declared saturated at fire-227. Genuinely-true by
  //     construction: absent on an unlimited account (nothing to approach — the live prod state), on a
  //     disabled or zero limit (no divide-by-zero + no false card), and below the threshold. When usage
  //     is unavailable (`null` — a fail-soft RPC miss) there's simply no card. Surfaces the warning
  //     BEFORE requests get refused so you can spread load across providers or review usage on Billing
  //     (where the live usage card lives). Ranks with the model opportunities — an AI-capacity, time-
  //     sensitive warning. Pure (reads only the usage fields), so the thresholds are unit-tested.
  const USAGE_LIMIT_WARN = 0.8
  if (
    usage &&
    !usage.unlimited &&
    usage.cloudflareLimitsEnabled &&
    usage.dailyLimit > 0 &&
    usage.dailyUsed / usage.dailyLimit >= USAGE_LIMIT_WARN
  ) {
    const reached = usage.dailyUsed >= usage.dailyLimit
    const pct = Math.min(99, Math.round((usage.dailyUsed / usage.dailyLimit) * 100))
    const limit = usage.dailyLimit.toLocaleString('en-US')
    const left = Math.max(0, usage.remaining).toLocaleString('en-US')
    opportunities.push({
      id: 'usage-approaching-limit',
      icon: Gauge,
      title: reached ? "You’ve reached today’s AI request limit" : `You’re at ${pct}% of today’s AI request limit`,
      summary: reached
        ? `${left} of ${limit} AI requests left today — new AI calls may be refused until the daily reset.`
        : `${left} of ${limit} AI requests left today — act before you run out.`,
      why: reached
        ? `You’ve used your full daily Cloudflare AI request budget (${limit}). New chats and gadget runs on Cloudflare models may be refused until it resets. Enable more providers (Anthropic, OpenAI, DeepSeek) in the model catalog to route around the limit, or review the full breakdown on Billing.`
        : `You’ve used ${pct}% of your daily Cloudflare AI request budget (${limit}), with ${left} left. Enabling more providers (Anthropic, OpenAI, DeepSeek) in the model catalog spreads load off Cloudflare’s metered pool; Billing shows the full usage breakdown.`,
      actionLabel: 'Review usage',
      to: '/billing',
    })
  }

  // 2. First gadget (0) → a clear launchpad. Otherwise → a calm activity insight.
  if (gadgets.length === 0) {
    opportunities.push({
      id: 'first-gadget',
      icon: Sparkle,
      title: 'Build your first gadget',
      summary: 'Your workspace is empty — start with one idea.',
      why: 'You haven’t built a gadget yet. The home composer turns a single sentence into a working tool — the fastest way to see what Megabyte can do.',
      actionLabel: 'Start building',
      to: '/',
    })
  } else {
    const n = gadgets.length
    // Sum known costs; treat unknown (undefined) as 0 so the insight stays honest.
    const spent = gadgets.reduce((sum, g) => sum + (g.totalCost ?? 0), 0)
    opportunities.push({
      id: 'activity-insight',
      icon: TrendUp,
      title: `You’ve built ${n} gadget${n === 1 ? '' : 's'} for ${formatCost(spent)}`,
      summary: 'A quiet look at what you’ve made so far.',
      why: `Across ${n} gadget${n === 1 ? '' : 's'} you’ve spent ${formatCost(spent)} on AI inference. Open your gadgets to revisit, refine, or build on what’s working.`,
      actionLabel: 'View gadgets',
      to: '/gadgets',
    })
  }

  // 2b. Cost spike — TRUE when ONE gadget dominates your AI spend (≥60% of a non-trivial total across
  //     ≥2 gadgets). Surfaces the priciest gadget + its share so runaway inference cost is visible
  //     BEFORE it surprises you — the Costs-primitive toe-hold (North Star). Honest by construction:
  //     never fires on sub-cent/noise totals, on a balanced spread, or on a single gadget (which can't
  //     "dominate"). Pure (reads only `gadgets[].totalCost`), so it's deterministically unit-tested.
  const COST_SPIKE_FLOOR = 0.01 // ignore sub-cent totals — noise, not a signal
  const COST_SPIKE_SHARE = 0.6 // one gadget must be ≥60% of total spend to count as dominating
  if (gadgets.length >= 2) {
    const costs = gadgets.map((g) => ({ title: g.title || 'a workspace', cost: g.totalCost ?? 0 }))
    const totalSpent = costs.reduce((sum, g) => sum + g.cost, 0)
    const top = costs.reduce((a, b) => (b.cost > a.cost ? b : a), costs[0])
    if (totalSpent >= COST_SPIKE_FLOOR && top.cost > 0 && top.cost / totalSpent >= COST_SPIKE_SHARE) {
      const share = Math.round((top.cost / totalSpent) * 100)
      opportunities.push({
        id: 'cost-spike',
        icon: ChartLineUp,
        title: `“${top.title}” is ${share}% of your AI spend`,
        summary: `${formatCost(top.cost)} of ${formatCost(totalSpent)} — your priciest gadget by far.`,
        why: `“${top.title}” has cost ${formatCost(top.cost)} — ${share}% of your ${formatCost(totalSpent)} total across ${gadgets.length} gadgets. Open Gadgets and sort by cost to review whether its model choice or usage is worth the spend.`,
        actionLabel: 'Review costs',
        to: '/gadgets',
      })
    }
  }

  // 3. Pin a favorite — TRUE only when there are gadgets but none are pinned to the sidebar.
  //    Interconnects with the /gadgets star (pin → sidebar Favorites) for one-tap return access.
  if (gadgets.length > 0 && gadgets.every((g) => !g.pinned)) {
    opportunities.push({
      id: 'pin-favorite',
      icon: PushPin,
      title: 'Pin a gadget to Favorites',
      summary: 'Keep your most-used workspace one tap away.',
      why: 'None of your gadgets are pinned yet. Starring one adds it to the sidebar Favorites for instant access — handy once you have a gadget you keep returning to.',
      actionLabel: 'View gadgets',
      to: '/gadgets',
    })
  }

  // 3b. Revisit a stale workspace — TRUE when a gadget hasn't been opened in ≥2 weeks. Surfaces the
  //     STALEST one so neglected work resurfaces (revisit or archive). `now` is injected (not read
  //     inside) so the branch stays a pure, deterministically-testable function.
  const STALE_MS = 14 * 24 * 60 * 60 * 1000
  let stalest: { title: string; days: number } | null = null
  for (const g of gadgets) {
    const age = now - new Date(g.lastActive).getTime()
    if (age >= STALE_MS) {
      const days = Math.floor(age / (24 * 60 * 60 * 1000))
      if (!stalest || days > stalest.days) stalest = { title: g.title || 'a workspace', days }
    }
  }
  if (stalest) {
    opportunities.push({
      id: 'stale-gadget',
      icon: Clock,
      title: `Revisit “${stalest.title}”`,
      summary: `Untouched for ${stalest.days} days — reopen it or archive it.`,
      why: `“${stalest.title}” hasn’t been opened in ${stalest.days} days. Reopen it to pick up where you left off, or delete it from Gadgets to keep your workspace focused.`,
      actionLabel: 'View gadgets',
      to: '/gadgets',
    })
  }

  // 4. Reconnect an integration — TRUE when ≥1 connected integration's credentials have expired.
  //    This is the most actionable/urgent connection signal (gadgets bound to it will FAIL until the
  //    user reconnects), so it ranks above the first-connect nudge.
  const expiredCount = expiredConnections.length
  if (expiredCount > 0) {
    const one = expiredCount === 1
    const names = formatNameList(expiredConnections)
    opportunities.push({
      id: 'reconnect-integration',
      icon: PlugsConnected,
      // Name the integration when it's one; lead with the count (names in the body) when it's several.
      title: one ? `Reconnect ${expiredConnections[0]}` : `Reconnect ${expiredCount} expired integrations`,
      summary: one
        ? `${names} needs reconnecting — its credentials expired, so gadgets using it will fail.`
        : `${names} need reconnecting — their credentials expired, so gadgets using them will fail.`,
      why: `${names} ${one ? 'has' : 'have'} expired credentials. Any gadget bound to ${one ? 'it' : 'them'} will fail until you reconnect from Gatekeepers.`,
      actionLabel: 'Reconnect',
      to: '/gatekeepers',
    })
  }

  // 5. Connect an integration — TRUE only when there's a gadget that could USE one AND no
  //    integration is connected yet. A standing "always shown" nudge would be padding (the engine's
  //    contract forbids it): a brand-new user (0 gadgets) gets "Build your first gadget" instead,
  //    and the nudge disappears entirely once they've connected their first integration.
  if (gadgets.length > 0 && connectedAccountCount === 0) {
    opportunities.push({
      id: 'connect-integration',
      icon: PlugsConnected,
      title: 'Connect an integration',
      summary: 'Give your gadgets access to more of your world.',
      why: 'Gatekeepers let your gadgets reach the services you already use — connect one to unlock richer, more useful tools.',
      actionLabel: 'Browse integrations',
      to: '/gatekeepers',
    })
  }

  return opportunities
}

/** The currently-hidden opportunities, split by how they were hidden — the data behind the calm
 *  "N snoozed · M dismissed" audit footer + its "show hidden" reveal. */
export type HiddenOpportunities = { dismissed: Opportunity[]; snoozed: Opportunity[] }

/**
 * Derive, from the CURRENTLY-COMPUTED opportunities, the ones the user has hidden — so Pulse can show a
 * calm audit line + a per-row Restore (closing the hide→restore loop without waiting for a snooze to
 * lapse). Honesty contract (matches computeOpportunities): a hidden id for an opportunity that is NO
 * LONGER true is simply absent — the audit line never inflates with stale hides. Dismissed takes
 * precedence over snoozed so the two counts are mutually exclusive. Pure → unit-tested
 * (pulseOpportunities.test.ts).
 */
export function hiddenOpportunities(
  all: readonly Opportunity[],
  dismissed: ReadonlySet<string>,
  snoozed: ReadonlySet<string>,
): HiddenOpportunities {
  return {
    dismissed: all.filter((o) => dismissed.has(o.id)),
    snoozed: all.filter((o) => snoozed.has(o.id) && !dismissed.has(o.id)),
  }
}

/** The calm audit-line copy — "N snoozed · M dismissed", omitting a zero bucket; '' when nothing is
 *  hidden. Pure → unit-tested alongside hiddenOpportunities. */
export function hiddenSummary(hidden: HiddenOpportunities): string {
  const parts: string[] = []
  if (hidden.snoozed.length > 0) parts.push(`${hidden.snoozed.length} snoozed`)
  if (hidden.dismissed.length > 0) parts.push(`${hidden.dismissed.length} dismissed`)
  return parts.join(' · ')
}

function PulseRoute() {
  useDocumentTitle('Pulse')
  const { enabled, loading: flagLoading } = useUiFeatureFlag('pulse')
  const { authenticatedApi } = useAuthenticatedApi()
  const navigate = useNavigate()

  // The two signals Pulse computes from, fetched once on mount. Fails SOFT: an RPC error leaves a
  // calm empty state (handled below), never a crash.
  const [availableModels, setAvailableModels] = useState<AiChatAuthorInfo[]>([])
  const [gadgets, setGadgets] = useState<WorkspaceMetadataWithTimestamps[]>([])
  const [preferredModel, setPreferred] = useState<string | null>(null)
  const [connectedCount, setConnectedCount] = useState(0)
  const [expiredConnections, setExpiredConnections] = useState<string[]>([])
  const [usage, setUsage] = useState<CloudflareUsageInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError(false)
    ;(async () => {
      try {
        const [models, list, preferred, dismissedIds, snoozedMap, accounts, usageInfo] = await Promise.all([
          authenticatedApi.listModels(),
          authenticatedApi.listWorkspaces(),
          authenticatedApi.getPreferredModel(),
          authenticatedApi.getDismissedOpportunities(),
          authenticatedApi.getSnoozedOpportunities(),
          authenticatedApi.listConnectedAccounts(),
          // Fail-soft ON ITS OWN: a usage-RPC miss must NOT blank the whole Pulse surface (it would
          // reject the Promise.all and send every opportunity to the error state). Caught → null, which
          // just means the usage-approaching-limit detector can't fire — never a crash.
          authenticatedApi.getCloudflareUsage().catch(() => null),
        ])
        if (cancelled) return
        setAvailableModels(models)
        setGadgets(list)
        setPreferred(preferred)
        setUsage(usageInfo)
        // listConnectedAccounts gives both the count AND per-account credential validity, so Pulse
        // can nudge "connect an integration" (none yet) AND "reconnect" (one expired) from one read.
        setConnectedCount(accounts.length)
        // Capture the LABELS of expired accounts (not just the count) so Pulse can name which integration
        // to reconnect — the label is the account's display name / email / username, already in the summary.
        setExpiredConnections(accounts.filter((a) => !a.credentialsValid).map((a) => a.label))
        // Server is the source of truth for dismissals + snoozes — seeded here, before the list
        // renders (the `loading` gate below holds the cards back until this resolves), so nothing
        // flashes. getSnoozedOpportunities() already pruned expired snoozes, so every id here is live.
        setDismissed(new Set(dismissedIds))
        setSnoozed(new Set(Object.keys(snoozedMap)))
      } catch (err) {
        // Fail-soft: no opportunities computed, a calm "couldn’t load" note instead of a crash.
        console.error('Failed to load Pulse signals:', err)
        if (!cancelled) setLoadError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [authenticatedApi])

  // Dismissed + snoozed ids — empty until the server load (above) seeds them. Both server-backed
  // (not localStorage), so they sync across devices + survive a storage clear. Dismiss hides an
  // opportunity forever; Snooze hides it until its timer lapses (then it re-surfaces on next load).
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(() => new Set())
  const [snoozed, setSnoozed] = useState<ReadonlySet<string>>(() => new Set())
  // The most-recent dismiss/snooze THIS session, kept so we can offer a calm inline "Undo" that
  // reverses it server-side (undo on every action). Cleared when undone or superseded. Session-only.
  const [lastAction, setLastAction] = useState<{ opportunity: Opportunity; kind: 'dismissed' | 'snoozed'; snoozeMs?: number } | null>(null)
  // Whether the "hidden opportunities" reveal is expanded (the calm audit footer stays collapsed by default).
  const [showHidden, setShowHidden] = useState(false)

  const act = useCallback(
    (opportunity: Opportunity, kind: 'dismissed' | 'snoozed', snoozeMs: number = DEFAULT_SNOOZE_MS) => {
      const { id } = opportunity
      const setHidden = kind === 'dismissed' ? setDismissed : setSnoozed
      setLastAction({ opportunity, kind, snoozeMs })
      setHidden((prev) => {
        if (prev.has(id)) return prev
        const next = new Set(prev)
        next.add(id)
        return next
      })
      // Persist server-side (per-user). Optimistic: on failure, revert so the UI matches the store
      // — a hidden card would reappear on the next reload anyway (per sync-ui-async-backing).
      const persist =
        kind === 'dismissed'
          ? authenticatedApi.dismissOpportunity(id)
          : authenticatedApi.snoozeOpportunity(id, snoozeMs)
      persist.catch((err) => {
        console.error(`Failed to ${kind === 'dismissed' ? 'dismiss' : 'snooze'} Pulse opportunity:`, err)
        setLastAction((prev) => (prev?.opportunity.id === id ? null : prev))
        setHidden((prev) => {
          const next = new Set(prev)
          next.delete(id)
          return next
        })
      })
    },
    [authenticatedApi],
  )

  const undo = useCallback(
    (action: { opportunity: Opportunity; kind: 'dismissed' | 'snoozed' }) => {
      const { id } = action.opportunity
      const setHidden = action.kind === 'dismissed' ? setDismissed : setSnoozed
      setLastAction((prev) => (prev?.opportunity.id === id ? null : prev))
      setHidden((prev) => {
        if (!prev.has(id)) return prev
        const next = new Set(prev)
        next.delete(id)
        return next
      })
      // Reverse it server-side. Optimistic: on failure, re-hide so the UI matches the store.
      const reverse =
        action.kind === 'dismissed'
          ? authenticatedApi.restoreOpportunity(id)
          : authenticatedApi.unsnoozeOpportunity(id)
      reverse.catch((err) => {
        console.error('Failed to undo Pulse action:', err)
        setHidden((prev) => {
          const next = new Set(prev)
          next.add(id)
          return next
        })
      })
    },
    [authenticatedApi],
  )

  // Escalate an opportunity to the durable HITL APPROVAL BUS (addApproval), then take the user to
  // /approvals to decide — closing the opportunity → approval governance tie (North Star). Awaits the
  // write before navigating so the live queue shows it on first load (same-DO ordering). Fail-soft: a
  // failed write logs + still navigates (the queue shows whatever's there). The kind is derived from the
  // opportunity so a cost/usage nudge lands as a "spend" request, everything else as a "deploy".
  const requireApproval = useCallback(
    async (o: Opportunity) => {
      const kind: NewApprovalInput['kind'] = /cost|usage|spend|budget|bill/i.test(o.id) ? 'spend' : 'deploy'
      try {
        await authenticatedApi.addApproval({ title: o.title, detail: o.summary, kind, risk: 'medium', requestedBy: 'Pulse' })
      } catch (err) {
        console.error('Failed to raise approval:', err)
      }
      navigate({ to: '/approvals' })
    },
    [authenticatedApi, navigate],
  )

  const allOpportunities = useMemo(
    () =>
      computeOpportunities(availableModels, gadgets, preferredModel, connectedCount, expiredConnections, Date.now(), usage),
    [availableModels, gadgets, preferredModel, connectedCount, expiredConnections, usage],
  )
  const visible = useMemo(
    () => allOpportunities.filter((o) => !dismissed.has(o.id) && !snoozed.has(o.id)),
    [allOpportunities, dismissed, snoozed],
  )
  // The currently-hidden opportunities (snoozed/dismissed but still genuinely true) — the data behind
  // the calm audit footer. Lets you un-hide one without waiting for a snooze to lapse (reuses `undo`).
  const hidden = useMemo(
    () => hiddenOpportunities(allOpportunities, dismissed, snoozed),
    [allOpportunities, dismissed, snoozed],
  )
  const hiddenCount = hidden.dismissed.length + hidden.snoozed.length

  // Flag off (or still resolving) → minimal "not available" state, never the surface. Matches
  // models.tsx + the server-guard doctrine: a disabled feature reveals nothing, it isn't a 403.
  if (flagLoading || !enabled) {
    return (
      <div className="mx-auto flex h-full w-full max-w-3xl flex-col px-6 sm:px-10">
        <div className="flex flex-1 items-center justify-center py-24 text-center">
          <p className="text-[13px] text-kumo-subtle">
            {flagLoading ? 'Loading…' : 'This area is not available.'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex h-full w-full max-w-3xl flex-col px-6 sm:px-10">
      <header className="px-1 pb-5 pt-10">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-kumo-default">
          <Pulse size={22} weight="regular" className="text-kumo-brand" />
          Pulse
        </h1>
        <p className="mt-1 text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
          Opportunities Megabyte found for you.
        </p>
      </header>

      <div className="min-h-0 flex-1 pb-10">
        {loading ? (
          // Calm skeleton while the two signals load — mirrors the opportunity card height.
          <div className="flex flex-col gap-3" aria-busy="true" aria-live="polite">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-[108px] animate-pulse rounded-2xl border border-kumo-line bg-kumo-elevated"
              />
            ))}
          </div>
        ) : loadError ? (
          <EmptyState message="Couldn’t load your opportunities just now — check your connection and refresh." />
        ) : visible.length === 0 ? (
          <EmptyState message="All clear — nothing needs your attention right now." />
        ) : (
          <ul className="flex flex-col gap-3" aria-label="Opportunities">
            {visible.map((o) => (
              <OpportunityCard
                key={o.id}
                opportunity={o}
                onImplement={() => navigate({ to: o.to })}
                onRequireApproval={() => requireApproval(o)}
                onDismiss={() => act(o, 'dismissed')}
                onSnooze={(ms) => act(o, 'snoozed', ms)}
              />
            ))}
          </ul>
        )}

        {/* Calm inline undo for the most recent dismiss/snooze — session-scoped, reverses server-side. */}
        {lastAction && (lastAction.kind === 'dismissed' ? dismissed : snoozed).has(lastAction.opportunity.id) && (
          <div className="mt-4 flex items-center justify-center" aria-live="polite">
            <p className="text-[12px] leading-[16px] text-kumo-subtle">
              {lastAction.kind === 'dismissed' ? 'Dismissed' : `Snoozed for ${snoozeLabel(lastAction.snoozeMs)}`} “{lastAction.opportunity.title}”.{' '}
              <button
                type="button"
                onClick={() => undo(lastAction)}
                className="rounded font-medium text-kumo-brand underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand/40"
                data-testid="pulse-undo-dismiss"
              >
                Undo
              </button>
            </p>
          </div>
        )}

        {/* Calm audit footer — what you've hidden, with a reveal + per-row Restore. Closes the
            hide→restore loop: you can un-hide a snoozed/dismissed opportunity right away instead of
            waiting for the snooze to lapse. Only the opportunities still genuinely TRUE are listed. */}
        {!loading && !loadError && hiddenCount > 0 && (
          <div className="mt-8 border-t border-kumo-line/60 pt-4" data-testid="pulse-hidden-audit">
            <button
              type="button"
              onClick={() => setShowHidden((v) => !v)}
              aria-expanded={showHidden}
              aria-controls="pulse-hidden-list"
              data-testid="pulse-hidden-toggle"
              className="group flex w-full items-center gap-2 rounded-lg px-1 py-1.5 text-left text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle transition-colors hover:text-kumo-default focus:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand"
            >
              <CaretDown
                size={13}
                weight="bold"
                aria-hidden
                className={['shrink-0 transition-transform', showHidden ? 'rotate-180' : ''].join(' ')}
              />
              <span>{hiddenSummary(hidden)}</span>
              <span className="ml-auto text-[11px] text-kumo-inactive transition-colors group-hover:text-kumo-subtle">
                {showHidden ? 'Hide' : 'Show'}
              </span>
            </button>
            {showHidden && (
              <ul id="pulse-hidden-list" className="mt-2 flex flex-col gap-1.5" aria-label="Hidden opportunities">
                {[
                  ...hidden.snoozed.map((o) => ({ o, kind: 'snoozed' as const })),
                  ...hidden.dismissed.map((o) => ({ o, kind: 'dismissed' as const })),
                ].map(({ o, kind }) => {
                  const HiddenIcon = o.icon
                  return (
                    <li
                      key={o.id}
                      className="flex items-center gap-2.5 rounded-xl border border-kumo-line/70 bg-kumo-base px-3 py-2"
                    >
                      <span
                        aria-hidden
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-kumo-tint text-kumo-inactive"
                      >
                        <HiddenIcon size={15} weight="regular" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[12.5px] leading-4 tracking-[-0.1px] text-kumo-default">
                        {o.title}
                      </span>
                      <span className="shrink-0 text-[11px] font-medium text-kumo-inactive">
                        {kind === 'dismissed' ? 'Dismissed' : 'Snoozed'}
                      </span>
                      <button
                        type="button"
                        onClick={() => undo({ opportunity: o, kind })}
                        aria-label={`Restore: ${o.title}`}
                        data-testid={`pulse-restore-${o.id}`}
                        className="shrink-0 rounded-md px-2 py-1 text-[12px] font-medium text-kumo-brand underline-offset-2 transition-colors hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand"
                      >
                        Restore
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/** The calm empty / all-dismissed / error state — a soft centered line, never a jarring block. */
function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
      <span className="grid h-11 w-11 place-items-center rounded-full bg-kumo-brand/10 text-kumo-brand">
        <Pulse size={20} weight="regular" />
      </span>
      <p className="max-w-sm text-[13px] leading-[18px] tracking-[-0.1px] text-kumo-subtle">
        {message}
      </p>
    </div>
  )
}

/**
 * One opportunity card. Calm + on-brand: a cyan icon chip, a bold title, a one-line summary, an
 * expandable "Why" (a real disclosure button carrying aria-expanded, the evidence revealed below),
 * then the actions row — a prominent cyan "Implement" + a subtle "Dismiss". Every control is a real
 * button, ≥24px, keyboard-focusable with a visible cyan ring.
 */
function OpportunityCard({
  opportunity,
  onImplement,
  onRequireApproval,
  onDismiss,
  onSnooze,
}: {
  opportunity: Opportunity
  onImplement: () => void
  onRequireApproval: () => void
  onDismiss: () => void
  onSnooze: (ms: number) => void
}) {
  const [showWhy, setShowWhy] = useState(false)
  const whyId = `pulse-why-${opportunity.id}`
  const OppIcon = opportunity.icon

  return (
    <li className="rounded-2xl border border-kumo-line bg-kumo-elevated p-4 transition-colors hover:border-kumo-brand/40 sm:p-5">
      <div className="flex items-start gap-3.5">
        <span
          aria-hidden
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-kumo-brand/10 text-kumo-brand"
        >
          <OppIcon size={20} weight="regular" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold leading-[20px] tracking-[-0.2px] text-kumo-strong">
            {opportunity.title}
          </h2>
          <p className="mt-0.5 text-[13px] leading-[18px] tracking-[-0.1px] text-kumo-subtle">
            {opportunity.summary}
          </p>
        </div>
      </div>

      {/* Why disclosure — a real toggle, aria-expanded + aria-controls, cyan focus ring. */}
      <div className="mt-3">
        <button
          type="button"
          onClick={() => setShowWhy((v) => !v)}
          aria-expanded={showWhy}
          aria-controls={whyId}
          className="inline-flex min-h-[28px] cursor-pointer items-center gap-1 rounded-md px-1 text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle transition-colors hover:text-kumo-default focus:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand"
        >
          <CaretDown
            size={13}
            weight="bold"
            className={['transition-transform', showWhy ? 'rotate-180' : ''].join(' ')}
          />
          {showWhy ? 'Hide why' : 'Why'}
        </button>
        {showWhy && (
          <p
            id={whyId}
            className="mt-1.5 rounded-lg border border-kumo-line bg-kumo-base px-3 py-2 text-[12px] leading-[17px] tracking-[-0.1px] text-kumo-default"
          >
            {opportunity.why}
          </p>
        )}
      </div>

      {/* Actions — primary cyan Implement + a "Require approval" escalation (routes the opportunity to the
          HITL approval queue) + subtle Snooze + Dismiss. All ≥40px, keyboard-focusable; row wraps on narrow. */}
      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onImplement}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-kumo-brand px-4 text-[13px] font-semibold tracking-[-0.1px] text-kumo-inverse transition-colors hover:bg-kumo-brand/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-kumo-elevated focus-visible:ring-kumo-brand"
        >
          {opportunity.actionLabel}
        </button>
        <button
          type="button"
          onClick={onRequireApproval}
          aria-label={`Require approval: ${opportunity.title}`}
          data-testid="pulse-require-approval"
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-3 text-[13px] font-medium tracking-[-0.1px] text-kumo-default transition-colors hover:border-kumo-brand/40 hover:bg-kumo-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand"
        >
          <ShieldCheck size={15} weight="regular" aria-hidden />
          Require approval
        </button>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => onSnooze(DEFAULT_SNOOZE_MS)}
            aria-label={`Snooze for 3 days: ${opportunity.title}`}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium tracking-[-0.1px] text-kumo-inactive transition-colors hover:bg-kumo-tint hover:text-kumo-default focus:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand"
          >
            <Clock size={15} weight="regular" aria-hidden />
            Snooze
          </button>
          {/* Caret → the full duration picker (progressive disclosure; the button above stays a
              one-click 3-day default so the common case needs no decision). */}
          <DropdownMenu>
            <DropdownMenu.Trigger
              render={
                <button
                  type="button"
                  aria-label={`Choose snooze duration: ${opportunity.title}`}
                  className="inline-flex min-h-[40px] cursor-pointer items-center rounded-lg px-1.5 text-kumo-inactive transition-colors hover:bg-kumo-tint hover:text-kumo-default focus:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand data-[popup-open]:bg-kumo-tint data-[popup-open]:text-kumo-default"
                >
                  <CaretDown size={13} weight="bold" aria-hidden />
                </button>
              }
            />
            <DropdownMenu.Content
              collisionPadding={16}
              className="themed-floating-shadow-lg !z-[1100] !min-w-[150px] rounded-2xl border border-kumo-line/70 bg-kumo-base p-1"
            >
              {SNOOZE_OPTIONS.map((opt) => (
                <DropdownMenu.Item
                  key={opt.ms}
                  onClick={() => onSnooze(opt.ms)}
                  className="!h-auto cursor-pointer rounded-xl !px-2.5 !py-2 text-[13px] leading-4 font-normal tracking-[-0.1px] text-kumo-subtle transition-colors data-highlighted:bg-kumo-tint/70 data-highlighted:text-kumo-default"
                >
                  Snooze {opt.label}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu>
          <button
            type="button"
            onClick={onDismiss}
            aria-label={`Dismiss: ${opportunity.title}`}
            className="inline-flex min-h-[40px] cursor-pointer items-center rounded-lg px-3 text-[13px] font-medium tracking-[-0.1px] text-kumo-inactive transition-colors hover:bg-kumo-tint hover:text-kumo-default focus:outline-none focus-visible:ring-2 focus-visible:ring-kumo-brand"
          >
            Dismiss
          </button>
        </div>
      </div>
    </li>
  )
}
