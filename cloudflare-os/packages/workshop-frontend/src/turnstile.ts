/**
 * Turnstile data model + pure helpers (the Cloudflare Turnstile surface — the ResourcesPanel "Turnstile"
 * card: "Prove humanity without the CAPTCHA tax"). Turnstile is CF's privacy-first CAPTCHA alternative:
 * you drop a widget (a sitekey) onto a form, it silently/interactively challenges, and your server
 * verifies the token via the siteverify API. This surface lists the account's widgets (name · mode ·
 * hostnames · solve rate) with a mode filter + search, and a per-widget detail with the solve-rate +
 * challenge stats and a copyable sitekey + embed snippet. The route (routes/turnstile.tsx) is a thin view
 * over this; the derived logic (count formatting, rates, filtering, snippet composition) is pure +
 * unit-proven in turnstile.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE widgets (clearly labeled "sample"); the live bridge (the Turnstile
 * management + siteverify APIs for real widgets + challenge stats) is a later slice.
 */

export type WidgetMode = 'managed' | 'non-interactive' | 'invisible'

// Accent on the DOT (graphical); labels render in neutral text (AA both themes — small colored text
// fails light-mode contrast, see memory kumo-accent-text-not-aa-in-light).
export const MODE_META: Record<WidgetMode, { label: string; dot: string }> = {
  managed: { label: 'Managed', dot: 'bg-kumo-brand' },
  'non-interactive': { label: 'Non-interactive', dot: 'bg-kumo-success' },
  invisible: { label: 'Invisible', dot: 'bg-kumo-inactive' },
}

export const MODES: WidgetMode[] = ['managed', 'non-interactive', 'invisible']

export type TurnstileWidget = {
  id: string
  name: string
  sitekey: string
  mode: WidgetMode
  hostnames: string[]
  challenges: number // issued in the trailing window
  solved: number // passed (solved <= challenges)
  created: string
  gadget: string
  paused: boolean
}

/** Compact human count: 1234 → "1.2k", 1_200_000 → "1.2M". Pure + deterministic. */
export function formatCount(n: number): string {
  if (n < 1000) return String(n)
  if (n < 1_000_000) {
    const v = n / 1000
    return `${v >= 100 ? Math.round(v) : v.toFixed(1)}k`
  }
  const v = n / 1_000_000
  return `${v >= 100 ? Math.round(v) : v.toFixed(1)}M`
}

/** Solve rate (solved / challenges) as a 0..100 percent, 1 decimal. 0 challenges → 0 (never NaN). Pure. */
export function solveRate(widget: Pick<TurnstileWidget, 'challenges' | 'solved'>): number {
  if (widget.challenges <= 0) return 0
  return Math.round((widget.solved / widget.challenges) * 1000) / 10
}

/** Blocked = challenges that did NOT solve (the bot/abuse signal). Pure + non-negative. */
export function blockedCount(widget: Pick<TurnstileWidget, 'challenges' | 'solved'>): number {
  return Math.max(0, widget.challenges - widget.solved)
}

/** Count widgets by mode (for the stat strip + per-mode filter counts). Pure. */
export function modeCounts(widgets: TurnstileWidget[]): Record<WidgetMode, number> {
  const counts = { managed: 0, 'non-interactive': 0, invisible: 0 } as Record<WidgetMode, number>
  for (const w of widgets) counts[w.mode]++
  return counts
}

/** Total challenges issued across all widgets. Pure. */
export function totalChallenges(widgets: TurnstileWidget[]): number {
  return widgets.reduce((n, w) => n + w.challenges, 0)
}

/** Total solved (passed) across all widgets. Pure. */
export function totalSolved(widgets: TurnstileWidget[]): number {
  return widgets.reduce((n, w) => n + w.solved, 0)
}

/** Fleet-wide solve rate (Σsolved / Σchallenges) as a 0..100 percent. Pure. */
export function fleetSolveRate(widgets: TurnstileWidget[]): number {
  return solveRate({ challenges: totalChallenges(widgets), solved: totalSolved(widgets) })
}

/**
 * Filter by mode ('all' = no mode filter) + a free-text query (case-insensitive substring over name +
 * sitekey + hostnames + gadget). Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterWidgets(widgets: TurnstileWidget[], mode: WidgetMode | 'all', query: string): TurnstileWidget[] {
  const q = query.trim().toLowerCase()
  return widgets.filter((w) => {
    if (mode !== 'all' && w.mode !== mode) return false
    if (!q) return true
    return `${w.name} ${w.sitekey} ${w.hostnames.join(' ')} ${w.gadget}`.toLowerCase().includes(q)
  })
}

/**
 * The drop-in Turnstile embed snippet for a sitekey — the real shape (the api.js script + the
 * `cf-turnstile` div). Copyable + genuinely useful even on a sample sitekey. Pure + deterministic.
 */
export function embedSnippet(sitekey: string): string {
  return [
    '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>',
    `<div class="cf-turnstile" data-sitekey="${sitekey}" data-theme="auto"></div>`,
  ].join('\n')
}

/** A minimal gadget shape — only what the live DEPTH band reads (from listWorkspaces). */
export type GadgetLike = { title: string }

export type TurnstileOwnersSummary = {
  headline: string
  sub: string
  state: 'loading' | 'unavailable' | 'empty' | 'running'
}

/**
 * Summarize the user's REAL gadgets (AuthenticatedApi.listWorkspaces) into the live DEPTH band that deepens
 * this surface's sample widget list: each gadget can protect its forms with a Turnstile widget, so these
 * are the workspaces whose widgets you'd actually see here (vs the SAMPLE widgets below). The
 * BOT-PROTECTION lens on the user's workspaces — DISTINCT from /gatekeepers' ACCESS-GATE lens. Fail-soft:
 * loading / unavailable (null after load — never a misleading "0") / empty / running (N + up-to-4 names +
 * "+N more"). Pure (same band shape as summarizeStreamOwners); the sample widgets stay sample.
 */
export function summarizeTurnstileOwners(gadgets: GadgetLike[] | null, loaded: boolean): TurnstileOwnersSummary {
  if (!loaded) return { headline: 'Checking your workspaces…', sub: 'Reading the gadgets that protect forms', state: 'loading' }
  if (!gadgets) return { headline: 'Widget owners unavailable', sub: 'Could not read your workspaces right now', state: 'unavailable' }
  if (gadgets.length === 0) return { headline: 'No workspaces yet', sub: 'Build a gadget — it can protect its forms with Turnstile', state: 'empty' }
  const names = gadgets.map((g) => g.title).filter(Boolean)
  const shown = names.slice(0, 4).join(' · ')
  const extra = names.length > 4 ? ` +${names.length - 4} more` : ''
  const noun = gadgets.length === 1 ? 'workspace' : 'workspaces'
  return { headline: `${gadgets.length} ${noun} protected by Turnstile`, sub: `${shown}${extra}` || 'Your workspaces, each able to challenge bots', state: 'running' }
}

export const SAMPLE_WIDGETS: TurnstileWidget[] = [
  { id: 'ts_a1', name: 'Contact form', sitekey: '0x4AAAAAAADEMOsitekeyA1', mode: 'managed', hostnames: ['acme.com', 'www.acme.com'], challenges: 48_210, solved: 47_980, created: '2mo ago', gadget: 'Lead Scorer', paused: false },
  { id: 'ts_b2', name: 'Signup gate', sitekey: '0x4AAAAAAADEMOsitekeyB2', mode: 'managed', hostnames: ['app.acme.com'], challenges: 12_044, solved: 11_210, created: '1mo ago', gadget: 'Inbox Agent', paused: false },
  { id: 'ts_c3', name: 'Newsletter (invisible)', sitekey: '0x4AAAAAAADEMOsitekeyC3', mode: 'invisible', hostnames: ['acme.com'], challenges: 90_410, solved: 90_102, created: '3w ago', gadget: 'Automations', paused: false },
  { id: 'ts_d4', name: 'Checkout (non-interactive)', sitekey: '0x4AAAAAAADEMOsitekeyD4', mode: 'non-interactive', hostnames: ['shop.acme.com'], challenges: 6_820, solved: 6_640, created: '5w ago', gadget: 'Billing', paused: false },
  { id: 'ts_e5', name: 'Comment box', sitekey: '0x4AAAAAAADEMOsitekeyE5', mode: 'managed', hostnames: ['blog.acme.com'], challenges: 3_204, solved: 2_410, created: '1w ago', gadget: 'Docs Agent', paused: false },
  { id: 'ts_f6', name: 'Legacy form (paused)', sitekey: '0x4AAAAAAADEMOsitekeyF6', mode: 'non-interactive', hostnames: ['old.acme.com'], challenges: 512, solved: 505, created: '6mo ago', gadget: 'Press Kit', paused: true },
]
