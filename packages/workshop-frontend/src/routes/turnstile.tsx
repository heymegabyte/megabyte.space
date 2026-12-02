import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  Copy,
  Globe,
  MagnifyingGlass,
  Pause,
  Robot,
  ShieldCheck,
} from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import { useAuthenticatedApi } from '../AuthContext'
import {
  MODES,
  MODE_META,
  SAMPLE_WIDGETS,
  type GadgetLike,
  type TurnstileWidget,
  type WidgetMode,
  blockedCount,
  embedSnippet,
  filterWidgets,
  fleetSolveRate,
  formatCount,
  modeCounts,
  solveRate,
  summarizeTurnstileOwners,
  totalChallenges,
} from '../turnstile'

/**
 * Turnstile — the Cloudflare Turnstile surface (the ResourcesPanel "Turnstile" card): prove humanity
 * without the CAPTCHA tax. Lists the account's widgets (name · mode · hostnames · solve rate) with a mode
 * filter + search (pure `filterWidgets`); selecting one opens its detail — the solve-rate + challenge/
 * blocked stats and a copyable sitekey + drop-in embed snippet (the signature interaction).
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE widgets; the live bridge (the Turnstile management +
 * siteverify APIs) is a later slice. Derived logic (count formatting, rates, filtering, snippet
 * composition) unit-proven in turnstile.test.ts.
 */
export const Route = createFileRoute('/turnstile')({
  component: TurnstilePage,
})

function TurnstilePage() {
  useDocumentTitle('Turnstile')
  const { authenticatedApi } = useAuthenticatedApi()
  const [mode, setMode] = useState<WidgetMode | 'all'>('all')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(SAMPLE_WIDGETS[0].id)

  // DEPTH: the live "workspaces protected by Turnstile" band — the user's REAL gadgets (listWorkspaces),
  // fail-soft. Deepens the sample list below (augment-not-replace). Pure summary (summarizeTurnstileOwners).
  const [liveGadgets, setLiveGadgets] = useState<GadgetLike[] | null>(null)
  const [gadgetsLoaded, setGadgetsLoaded] = useState(false)
  useEffect(() => {
    let cancelled = false
    authenticatedApi
      .listWorkspaces()
      .then((g) => {
        if (!cancelled) {
          setLiveGadgets(g.map((x) => ({ title: x.title })))
          setGadgetsLoaded(true)
        }
      })
      .catch(() => {
        if (!cancelled) setGadgetsLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [authenticatedApi])
  const liveOwners = summarizeTurnstileOwners(liveGadgets, gadgetsLoaded)

  const counts = useMemo(() => modeCounts(SAMPLE_WIDGETS), [])
  const visible = useMemo(() => filterWidgets(SAMPLE_WIDGETS, mode, query), [mode, query])
  const selected = useMemo(
    () => visible.find((w) => w.id === selectedId) ?? visible[0] ?? SAMPLE_WIDGETS.find((w) => w.id === selectedId) ?? SAMPLE_WIDGETS[0],
    [visible, selectedId],
  )

  const blocked = SAMPLE_WIDGETS.reduce((n, w) => n + blockedCount(w), 0)
  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Widgets', value: String(SAMPLE_WIDGETS.length) },
    { label: 'Challenges', value: formatCount(totalChallenges(SAMPLE_WIDGETS)) },
    { label: 'Solve rate', value: `${fleetSolveRate(SAMPLE_WIDGETS)}%` },
    { label: 'Blocked', value: formatCount(blocked), dot: blocked > 0 ? 'bg-kumo-warning' : undefined },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Turnstile"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Turnstile</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Prove humanity without the CAPTCHA tax — drop a widget on a form, verify the token server-side. Cloudflare Turnstile.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <ShieldCheck size={13} weight="bold" className="text-kumo-brand" />
          Live workspaces · sample widgets
        </span>
      </header>

      {/* DEPTH: the LIVE band — the user's REAL gadgets (listWorkspaces). AA-safe: brand dot is graphical;
          "Live" is a neutral high-contrast token (per kumo-accent-text-not-aa). */}
      <section aria-label="Live widget owners" className="mb-4 rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" aria-hidden />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· your workspaces protected by Turnstile · sample widgets below</span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-[18px] font-semibold leading-none text-kumo-strong">{liveOwners.headline}</p>
          <p className="text-[12px] text-kumo-subtle">{liveOwners.sub}</p>
        </div>
      </section>

      {/* Stat strip */}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {headline.map((s) => (
          <li key={s.label} className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <p className="flex items-center gap-1.5 text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">
              {s.dot && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${s.dot}`} />}
              {s.label}
            </p>
            <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.6px] tabular-nums text-kumo-strong">{s.value}</p>
          </li>
        ))}
      </ul>

      {/* Controls: mode filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by mode">
          <FilterPill label="All" count={SAMPLE_WIDGETS.length} active={mode === 'all'} onClick={() => setMode('all')} />
          {MODES.map((m) => (
            <FilterPill key={m} label={MODE_META[m].label} count={counts[m]} dot={MODE_META[m].dot} active={mode === m} onClick={() => setMode(m)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search widget, host or gadget…"
            aria-label="Search widgets"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Widget list */}
        <section aria-label="Widgets" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <ShieldCheck size={24} weight="light" className="text-kumo-inactive" />
              <p className="text-[13px] text-kumo-subtle">No widgets match.</p>
              <button type="button" onClick={() => { setMode('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
            </div>
          ) : (
            <ul>
              {visible.map((w) => {
                const meta = MODE_META[w.mode]
                const active = w.id === selected.id
                const rate = solveRate(w)
                return (
                  <li key={w.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(w.id)}
                      aria-pressed={active}
                      aria-label={`Widget: ${w.name}`}
                      className={`flex w-full items-center gap-3 border-b border-kumo-line/70 px-4 py-3 text-left outline-none transition-colors last:border-b-0 focus-visible:ring-2 focus-visible:ring-kumo-ring ${active ? 'bg-kumo-fill' : 'hover:bg-kumo-fill/60'}`}
                    >
                      <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-[13px] font-medium text-kumo-default">{w.name}</span>
                          {w.paused && <span className="inline-flex items-center gap-0.5 rounded bg-kumo-tint px-1 py-0.5 text-[9px] font-medium text-kumo-subtle"><Pause size={8} weight="fill" />Paused</span>}
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-kumo-inactive">{meta.label} · {w.hostnames[0]}{w.hostnames.length > 1 ? ` +${w.hostnames.length - 1}` : ''} · {formatCount(w.challenges)} challenges</span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-[12px] font-semibold tabular-nums text-kumo-strong">{rate}%</span>
                        <span className="mt-1 block h-1.5 w-14 overflow-hidden rounded-full bg-kumo-tint">
                          <span className="block h-full rounded-full bg-kumo-success" style={{ width: `${rate}%` }} />
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* Selected widget detail */}
        <WidgetDetail key={selected.id} widget={selected} />
      </div>
    </div>
  )
}

/**
 * The selected-widget detail — the solve rate (big % + bar), the challenge/solved/blocked split, the
 * protected hostnames, and two copy actions: the sitekey and the drop-in embed snippet (the signature
 * interaction — the real Turnstile shape, useful even on a sample sitekey), each with a transient cyan
 * confirmation.
 */
function WidgetDetail({ widget }: { widget: TurnstileWidget }) {
  const meta = MODE_META[widget.mode]
  const [copied, setCopied] = useState<string | null>(null)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setCopied(null)
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
    }
  }, [widget])

  const copy = useCallback(async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(null), 1800)
    } catch {
      // Clipboard can be unavailable (insecure context / denied) — fail quietly; the value stays visible.
    }
  }, [])

  const rate = solveRate(widget)
  const blocked = blockedCount(widget)
  const snippet = embedSnippet(widget.sitekey)
  const stats = [
    { label: 'Challenges', value: formatCount(widget.challenges) },
    { label: 'Solved', value: formatCount(widget.solved) },
    { label: 'Blocked', value: formatCount(blocked) },
  ]

  return (
    <aside aria-label={`Widget: ${widget.name}`} className="flex min-w-0 flex-col gap-4 self-start rounded-2xl border border-kumo-line bg-kumo-base p-5">
      <div className="min-w-0">
        <h2 className="truncate text-[15px] font-semibold tracking-[-0.2px] text-kumo-strong">{widget.name}</h2>
        <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-kumo-subtle">
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
          {meta.label} · {widget.gadget} · {widget.created}
        </p>
      </div>

      {/* Solve rate */}
      <div className="rounded-xl border border-kumo-line bg-kumo-fill/40 p-4">
        <div className="flex items-end justify-between">
          <span className="text-[12px] font-medium text-kumo-subtle">Solve rate</span>
          <span className="text-[26px] font-semibold leading-none tabular-nums text-kumo-strong">{rate}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-kumo-tint">
          <div className="h-full rounded-full bg-kumo-success" style={{ width: `${rate}%` }} />
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-kumo-inactive">
          <Robot size={12} weight="bold" className="text-kumo-warning" />
          {formatCount(blocked)} challenges blocked (failed verification)
        </p>
      </div>

      {/* Stats */}
      <ul className="grid grid-cols-3 gap-2 border-t border-kumo-line pt-3">
        {stats.map((s) => (
          <li key={s.label}>
            <p className="text-[11px] font-medium text-kumo-subtle">{s.label}</p>
            <p className="mt-1 truncate text-[16px] font-semibold tabular-nums leading-none text-kumo-strong">{s.value}</p>
          </li>
        ))}
      </ul>

      {/* Hostnames */}
      <div>
        <p className="flex items-center gap-1.5 text-[11px] font-medium text-kumo-subtle"><Globe size={12} weight="bold" className="text-kumo-brand" />Hostnames</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {widget.hostnames.map((h) => (
            <span key={h} className="rounded-md bg-kumo-tint px-2 py-0.5 font-mono text-[11px] text-kumo-default">{h}</span>
          ))}
        </div>
      </div>

      {/* Sitekey + embed snippet */}
      <div className="border-t border-kumo-line pt-3">
        <div className="flex items-center gap-1.5">
          <ShieldCheck size={14} weight="bold" className="text-kumo-brand" />
          <h3 className="text-[13px] font-semibold text-kumo-strong">Install</h3>
          <span className="rounded-full border border-kumo-line bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">Preview · sample</span>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-lg border border-kumo-line/60 px-2.5 py-2">
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-medium text-kumo-subtle">Sitekey</span>
            <span className="mt-0.5 block truncate font-mono text-[11px] text-kumo-default">{widget.sitekey}</span>
          </span>
          <button
            type="button"
            onClick={() => copy('sitekey', widget.sitekey)}
            aria-label="Copy sitekey"
            className={`press inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${copied === 'sitekey' ? 'bg-kumo-brand/15 text-kumo-brand' : 'bg-kumo-tint text-kumo-default hover:bg-kumo-line'}`}
          >
            {copied === 'sitekey' ? <Check size={12} weight="bold" /> : <Copy size={12} weight="bold" />}
            <span className="min-w-[5ch] text-left">{copied === 'sitekey' ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <div className="mt-2 overflow-hidden rounded-lg border border-kumo-line/60">
          <div className="flex items-center justify-between gap-2 border-b border-kumo-line/60 bg-kumo-fill/40 px-2.5 py-1.5">
            <span className="text-[11px] font-medium text-kumo-subtle">Embed snippet</span>
            <button
              type="button"
              onClick={() => copy('snippet', snippet)}
              aria-label="Copy embed snippet"
              className={`press inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${copied === 'snippet' ? 'bg-kumo-brand/15 text-kumo-brand' : 'bg-kumo-tint text-kumo-default hover:bg-kumo-line'}`}
            >
              {copied === 'snippet' ? <Check size={12} weight="bold" /> : <Copy size={12} weight="bold" />}
              <span className="min-w-[5ch] text-left">{copied === 'snippet' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          {/* tabIndex=0 so the horizontally-scrollable snippet is keyboard-reachable (axe
              scrollable-region-focusable) — with a visible focus ring. */}
          <pre tabIndex={0} aria-label={`Embed snippet for ${widget.name}`} className="overflow-x-auto px-2.5 py-2 font-mono text-[10px] leading-[15px] text-kumo-default outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-kumo-ring">{snippet}</pre>
        </div>
        <p className="mt-2.5 text-[11px] text-kumo-inactive">Sample widget — the live Turnstile management + siteverify bridge is a later slice.</p>
      </div>
    </aside>
  )
}
