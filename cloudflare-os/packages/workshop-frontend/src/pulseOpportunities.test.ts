// fire-104: unit tests for computeOpportunities — the Pulse Opportunity Engine's core logic (the
// North Star's defining "operate around opportunities" surface). It's a PURE function, so its
// honesty contract ("only genuinely-true opportunities, never a fabricated or padded card") can be
// locked deterministically here — no live ba-e2e state needed. Regression-guards the fire-104 fix
// that made `connect-integration` conditional (it was shown unconditionally = padding).
import { describe, expect, it } from 'vitest'
import {
  SUGGESTED_MODELS,
  type AiChatAuthorInfo,
  type AiModelProvider,
  type CloudflareUsageInfo,
  type WorkspaceMetadataWithTimestamps,
} from '@gadgets/workshop-shared/api'
import { computeOpportunities, hiddenOpportunities, hiddenSummary } from './routes/pulse'

/** The known catalog size the engine compares against (every provider's models). */
function countKnown(): number {
  let total = 0
  for (const p of Object.keys(SUGGESTED_MODELS) as AiModelProvider[]) {
    total += Object.keys(SUGGESTED_MODELS[p]).length
  }
  return total
}
const TOTAL = countKnown()

// A fixed clock + day unit so the stale-gadget branch is deterministic (no real `Date.now()`).
const NOW = 1_700_000_000_000
const DAY = 24 * 60 * 60 * 1000

// computeOpportunities reads `.length`/`.pinned`/`.totalCost`/`.lastActive` of gadgets, so minimal
// cast stand-ins exercise every branch faithfully. (No `lastActive` ⇒ never stale.)
const models = (n: number): AiChatAuthorInfo[] =>
  Array.from({ length: n }, (_, i) => ({ type: 'ai', name: `m${i}`, id: `m${i}` }) as unknown as AiChatAuthorInfo)
const gadget = (over: { pinned?: boolean; totalCost?: number; lastActive?: Date | number } = {}): WorkspaceMetadataWithTimestamps =>
  ({ id: 'g', title: 'G', ...over }) as unknown as WorkspaceMetadataWithTimestamps
const ids = (
  osGadgets: WorkspaceMetadataWithTimestamps[],
  m = models(2),
  pref: string | null = null,
  connected = 0,
  expired: readonly string[] = [],
  now = NOW,
) => computeOpportunities(m, osGadgets, pref, connected, expired, now).map((o) => o.id)

describe('computeOpportunities — honesty contract (never padded)', () => {
  it('unlock-models appears only when fewer models are usable than the catalog knows', () => {
    expect(ids([], models(2))).toContain('unlock-models')
    expect(ids([], models(TOTAL))).not.toContain('unlock-models')
  })

  it('set-default-model appears only when models are usable AND no default is set', () => {
    expect(ids([], models(2), null)).toContain('set-default-model')
    expect(ids([], models(2), 'm0')).not.toContain('set-default-model') // default already set
    expect(ids([], models(0), null)).not.toContain('set-default-model') // no usable models to default to
  })

  it('set-default-model copy describes the DEFAULT chat/gadget model, not the (inert) quick model (fire-120)', () => {
    // The card fires on preferredModel===null and navigates to /models (where the DefaultBadge/default
    // is set) — so its copy must name the DEFAULT model, NOT "quick tasks" (that's the quickModel on
    // /providers, which is hardcoded + inert in AI Gateway mode). Guards the fire-120 lying-copy fix.
    const card = computeOpportunities(models(2), [], null, 0, [], NOW).find((o) => o.id === 'set-default-model')
    expect(card).toBeTruthy()
    const copy = `${card!.title} ${card!.summary} ${card!.why}`.toLowerCase()
    expect(copy).toContain('default')
    expect(copy).toContain('chats') // about chats & gadgets (the preferredModel surface)
    expect(copy).not.toContain('quick') // the quick model is a DIFFERENT, gateway-hardcoded setting
    expect(card!.to).toBe('/models') // navigates where preferredModel (DefaultBadge) is actually set
  })

  it('default-model-unavailable appears only when a SET default is no longer in the usable set (fire-226)', () => {
    // preferredModel and availableModels[].id share the catalog model-id space (models.tsx sets the
    // default from an available row + badges availability by the same id via `availableIds.has(r.modelId)`),
    // so a non-match is a REAL orphaned default (its provider was disabled), never a format mismatch.
    expect(ids([], models(2), 'm0')).not.toContain('default-model-unavailable') // default IS usable → healthy
    expect(ids([], models(2), 'm-gone')).toContain('default-model-unavailable') // set but left the usable set
    expect(ids([], models(2), null)).not.toContain('default-model-unavailable') // null is set-default-model's job
    expect(ids([], models(0), 'm-gone')).not.toContain('default-model-unavailable') // no usable models → unlock-models leads
    // NEVER both set-default-model and default-model-unavailable (null vs non-null are exclusive).
    const orphaned = computeOpportunities(models(2), [], 'm-gone', 0, [], NOW).map((o) => o.id)
    expect(orphaned).toContain('default-model-unavailable')
    expect(orphaned).not.toContain('set-default-model')
  })

  it('default-model-unavailable names the orphaned model and links to the catalog to fix it (fire-226)', () => {
    const card = computeOpportunities(models(2), [], 'claude-opus-4', 0, [], NOW).find(
      (o) => o.id === 'default-model-unavailable',
    )
    expect(card).toBeTruthy()
    expect(`${card!.summary} ${card!.why}`).toContain('claude-opus-4') // names the exact orphaned default
    expect(card!.to).toBe('/models') // where a new default is chosen
  })

  it('first-gadget and activity-insight are mutually exclusive on gadget count', () => {
    expect(ids([])).toContain('first-gadget')
    expect(ids([])).not.toContain('activity-insight')
    expect(ids([gadget()])).toContain('activity-insight')
    expect(ids([gadget()])).not.toContain('first-gadget')
  })

  it('pin-favorite appears only when gadgets exist and none are pinned', () => {
    expect(ids([gadget({ pinned: false })])).toContain('pin-favorite')
    expect(ids([gadget({ pinned: true })])).not.toContain('pin-favorite') // already pinned
    expect(ids([])).not.toContain('pin-favorite') // nothing to pin
  })

  it('connect-integration is NOT a standing nudge — needs a gadget AND no integration yet (fire-104/105)', () => {
    expect(ids([])).not.toContain('connect-integration') // 0 gadgets: was unconditionally shown = padding
    expect(ids([gadget()], models(2), null, 0)).toContain('connect-integration') // gadget + none connected
    expect(ids([gadget()], models(2), null, 1)).not.toContain('connect-integration') // already connected one (fire-105)
  })

  it('reconnect-integration appears only when ≥1 connected integration is expired (fire-113)', () => {
    expect(ids([gadget()], models(2), null, 1, [])).not.toContain('reconnect-integration') // connected, none expired
    expect(ids([gadget()], models(2), null, 1, ['Gmail'])).toContain('reconnect-integration') // one expired → reconnect
    // Ranks above the first-connect nudge; here connected>0 so connect-integration is absent anyway.
    expect(ids([], models(2), null, 2, ['Gmail', 'Slack'])).toContain('reconnect-integration') // fires even with 0 gadgets
  })

  it('reconnect-integration NAMES the specific expired integration(s), bounded (fire-227)', () => {
    // Parity with default-model-unavailable / stale-gadget / cost-spike — all name the specific thing.
    // A bare count ("Reconnect 1 expired integration") makes the user go hunt which one; the label does not.
    const one = computeOpportunities(models(2), [gadget()], null, 1, ['Gmail'], NOW).find((o) => o.id === 'reconnect-integration')
    expect(one).toBeTruthy()
    expect(one!.title).toContain('Gmail') // titled by the integration, not a count
    expect(`${one!.summary} ${one!.why}`).toContain('Gmail')
    expect(one!.to).toBe('/gatekeepers')
    // Several → the count leads the title; the names appear in the body.
    const many = computeOpportunities(models(2), [], null, 3, ['Gmail', 'Slack', 'Notion'], NOW).find((o) => o.id === 'reconnect-integration')
    expect(many!.title).toContain('3')
    const manyCopy = `${many!.summary} ${many!.why}`
    expect(manyCopy).toContain('Gmail')
    expect(manyCopy).toContain('Notion')
    // Bounded: >3 expired collapses the tail to "and N more" (never an unbounded wall of names).
    const lots = computeOpportunities(models(2), [], null, 5, ['A', 'B', 'C', 'D', 'E'], NOW).find((o) => o.id === 'reconnect-integration')
    expect(`${lots!.summary} ${lots!.why}`).toContain('more')
  })

  it('stale-gadget appears only for a gadget untouched ≥2 weeks, naming the stalest (fire-115)', () => {
    expect(ids([gadget({ lastActive: new Date(NOW - 1 * DAY) })])).not.toContain('stale-gadget') // fresh
    expect(ids([gadget()])).not.toContain('stale-gadget') // no lastActive ⇒ never stale
    expect(ids([gadget({ lastActive: new Date(NOW - 20 * DAY) })])).toContain('stale-gadget') // 20d → stale
    // Names the STALEST when several are stale.
    const o = computeOpportunities(
      models(2),
      [
        { id: 'a', title: 'Older', lastActive: new Date(NOW - 30 * DAY) },
        { id: 'b', title: 'Newer', lastActive: new Date(NOW - 16 * DAY) },
      ] as unknown as WorkspaceMetadataWithTimestamps[],
      'm0', 0, [], NOW,
    ).find((x) => x.id === 'stale-gadget')
    expect(o?.title).toContain('Older')
  })

  it('cost-spike appears only when one gadget dominates a non-trivial spend across ≥2 gadgets (fire-119)', () => {
    const mk = (title: string, cost: number): WorkspaceMetadataWithTimestamps =>
      ({ id: title, title, totalCost: cost, pinned: true }) as unknown as WorkspaceMetadataWithTimestamps
    // Dominant: $0.08 of $0.09 ≈ 89% ≥ 60% → fires and names the priciest gadget.
    const spike = computeOpportunities(models(2), [mk('Pricey', 0.08), mk('Cheap', 0.01)], 'm0', 0, [], NOW).find(
      (o) => o.id === 'cost-spike',
    )
    expect(spike).toBeTruthy()
    expect(spike?.title).toContain('Pricey')
    // Balanced split (50/50 < 60%) → absent (no single gadget dominates).
    expect(ids([mk('A', 0.05), mk('B', 0.05)], models(2), 'm0')).not.toContain('cost-spike')
    // Sub-cent total (below the floor) → absent even though the ratio is lopsided (noise, not a signal).
    expect(ids([mk('A', 0.0008), mk('B', 0.0001)], models(2), 'm0')).not.toContain('cost-spike')
    // A single gadget can't "dominate" a spread → absent (activity-insight covers the one-gadget case).
    expect(ids([mk('Solo', 5)], models(2), 'm0')).not.toContain('cost-spike')
  })

  it('a fully-set-up workspace yields ONLY the honest remaining opportunities (no padding)', () => {
    // All models unlocked + default set + a pinned gadget, no integration connected (expired=0): the
    // calm activity insight + the (earned) connect-integration nudge remain…
    expect(
      computeOpportunities(models(TOTAL), [gadget({ pinned: true })], 'm0', 0, [], NOW).map((o) => o.id),
    ).toEqual(['activity-insight', 'connect-integration'])
    // …and once an integration IS connected (none expired), ONLY the activity insight remains.
    expect(
      computeOpportunities(models(TOTAL), [gadget({ pinned: true })], 'm0', 1, [], NOW).map((o) => o.id),
    ).toEqual(['activity-insight'])
  })

  it('a brand-new workspace (no models usable, no gadgets, no default) never shows a premature integration nudge', () => {
    const result = ids([], models(0), null)
    expect(result).toContain('unlock-models')
    expect(result).toContain('first-gadget')
    expect(result).not.toContain('connect-integration')
    expect(result).not.toContain('set-default-model')
  })

  it('every returned opportunity carries a stable id + the fields the card renders', () => {
    for (const o of computeOpportunities(models(2), [gadget()], null, 0, [], NOW)) {
      expect(o.id).toBeTruthy()
      expect(o.title).toBeTruthy()
      expect(o.summary).toBeTruthy()
      expect(o.why).toBeTruthy()
      expect(o.actionLabel).toBeTruthy()
      expect(o.to.startsWith('/')).toBe(true)
    }
  })
})

// fire-228: usage-approaching-limit — the FIRST detector off a NEW input (getCloudflareUsage), added
// after the 6-input space saturated at fire-227. It fires ONLY when the account is METERED and daily
// AI-request use is ≥80% of the limit, so the user can act (spread load across providers / review usage)
// BEFORE requests start getting refused. Pure → the honesty contract is locked deterministically here.
// The live prod account is "unlimited", so the card is correctly ABSENT there (asserted below), which is
// exactly why the firing path must be unit-proven rather than asserted against mutable prod state
// (memory: pure-logic-unit-test-beats-mutable-account-verify).
const mkUsage = (over: Partial<CloudflareUsageInfo> = {}): CloudflareUsageInfo =>
  ({
    connected: true,
    accountName: 'Acme',
    unlimited: false,
    cloudflareLimitsEnabled: true,
    dailyUsed: 850,
    dailyLimit: 1000,
    remaining: 150,
    ...over,
  }) as unknown as CloudflareUsageInfo

describe('computeOpportunities — usage-approaching-limit (fire-228, new getCloudflareUsage input)', () => {
  // A healthy, fully-set-up workspace so ONLY the usage branch varies (gadget + default + connected).
  const find = (usage: CloudflareUsageInfo | null) =>
    computeOpportunities(models(2), [gadget()], 'm0', 1, [], NOW, usage).find(
      (o) => o.id === 'usage-approaching-limit',
    )

  it('fires at ≥80% of a metered daily limit, naming the percent, and links to /billing', () => {
    const card = find(mkUsage({ dailyUsed: 850, dailyLimit: 1000, remaining: 150 })) // 85%
    expect(card).toBeTruthy()
    expect(card!.title).toContain('85%')
    expect(`${card!.summary} ${card!.why}`).toContain('150') // the real remaining count is shown
    expect(card!.to).toBe('/billing') // lands on the live usage card (fire-157)
  })

  it('is ABSENT below the 80% threshold (not yet worth a nudge)', () => {
    expect(find(mkUsage({ dailyUsed: 700, dailyLimit: 1000, remaining: 300 }))).toBeFalsy() // 70%
  })

  it('is ABSENT when the account is unlimited or limits are disabled — nothing to approach', () => {
    expect(find(mkUsage({ unlimited: true }))).toBeFalsy()
    expect(find(mkUsage({ cloudflareLimitsEnabled: false }))).toBeFalsy()
  })

  it('is ABSENT when usage is unavailable (null) — a usage-RPC failure never fabricates a card', () => {
    expect(find(null)).toBeFalsy()
    // and the pre-fire-228 6-arg call sites (no usage threaded) never produce it either.
    expect(ids([gadget()], models(2), 'm0', 1, [])).not.toContain('usage-approaching-limit')
  })

  it('is ABSENT on a zero/invalid limit — no divide-by-zero, no false card', () => {
    expect(find(mkUsage({ dailyUsed: 10, dailyLimit: 0, remaining: 0 }))).toBeFalsy()
  })

  it('switches to "reached" copy at/over 100%, never showing a negative remaining', () => {
    const at = find(mkUsage({ dailyUsed: 1000, dailyLimit: 1000, remaining: 0 }))
    expect(at!.title.toLowerCase()).toContain('reached')
    const over = find(mkUsage({ dailyUsed: 1200, dailyLimit: 1000, remaining: -200 }))
    expect(over!.title.toLowerCase()).toContain('reached')
    expect(over!.summary).not.toContain('-200') // clamped — never a negative count
    expect(over!.summary).toContain('0') // 0 requests left
  })
})

// fire-229: hiddenOpportunities — the snoozed/dismissed AUDIT LINE's pure core. Pulse already fetches
// the dismissed ids + snoozed map on load; this derives, from the CURRENTLY-COMPUTED opportunities, the
// ones the user has hidden — so the calm "N snoozed · M dismissed" footer (+ a "show hidden" reveal with
// a per-row Restore) can close the hide→restore loop without ever waiting for a snooze to lapse. The
// honesty contract matches computeOpportunities: a hidden id for an opportunity that is NO LONGER true
// is simply absent — the audit line never inflates with stale hides. Pure → locked deterministically.
describe('hiddenOpportunities — the snoozed/dismissed audit line (fire-229)', () => {
  // A brand-new workspace computes exactly [unlock-models, set-default-model, first-gadget] (3 cards),
  // giving stable ids to build the hidden sets from.
  const all = computeOpportunities(models(2), [], null, 0, [], NOW)
  const idOf = (i: number) => all[i].id

  it('returns empty buckets when nothing is hidden', () => {
    const h = hiddenOpportunities(all, new Set(), new Set())
    expect(h.dismissed).toEqual([])
    expect(h.snoozed).toEqual([])
  })

  it('buckets a dismissed opportunity under dismissed and a snoozed one under snoozed', () => {
    const h = hiddenOpportunities(all, new Set([idOf(0)]), new Set([idOf(1)]))
    expect(h.dismissed.map((o) => o.id)).toEqual([idOf(0)])
    expect(h.snoozed.map((o) => o.id)).toEqual([idOf(1)])
  })

  it('ignores hidden ids that are not currently computed — never inflates with stale hides', () => {
    // A cost-spike you dismissed last week that no longer applies must NOT count as something hidden now.
    const h = hiddenOpportunities(all, new Set(['a-gone-opportunity']), new Set(['another-gone']))
    expect(h.dismissed).toEqual([])
    expect(h.snoozed).toEqual([])
  })

  it('dismissed takes precedence when an id is somehow in both sets (counts stay mutually exclusive)', () => {
    const h = hiddenOpportunities(all, new Set([idOf(0)]), new Set([idOf(0)]))
    expect(h.dismissed.map((o) => o.id)).toEqual([idOf(0)])
    expect(h.snoozed).toEqual([]) // never double-counted
  })

  it('preserves the computed order within each bucket', () => {
    const h = hiddenOpportunities(all, new Set([idOf(0), idOf(2)]), new Set())
    expect(h.dismissed.map((o) => o.id)).toEqual([idOf(0), idOf(2)])
  })

  it('hiddenSummary renders "N snoozed · M dismissed", omitting a zero bucket', () => {
    // both buckets → snoozed first, dismissed second, joined with a middot
    expect(hiddenSummary(hiddenOpportunities(all, new Set([idOf(0)]), new Set([idOf(1), idOf(2)])))).toBe(
      '2 snoozed · 1 dismissed',
    )
    // only dismissed → the snoozed clause is omitted (no "0 snoozed ·")
    expect(hiddenSummary(hiddenOpportunities(all, new Set([idOf(0)]), new Set()))).toBe('1 dismissed')
    // only snoozed → the dismissed clause is omitted
    expect(hiddenSummary(hiddenOpportunities(all, new Set(), new Set([idOf(1)])))).toBe('1 snoozed')
    // nothing hidden → empty string (the footer renders only when hiddenCount > 0)
    expect(hiddenSummary(hiddenOpportunities(all, new Set(), new Set()))).toBe('')
  })
})
