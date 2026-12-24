import { createFileRoute } from '@tanstack/react-router'
import {
  ArrowUpRight,
  ChartLineUp,
  Desktop,
  DeviceMobile,
  DeviceTablet,
  Eye,
  Funnel,
  Gauge,
  Globe,
  MagnifyingGlass,
  ShareNetwork,
  Target,
  Timer,
  TrendDown,
  TrendUp,
  Users,
  type Icon,
} from '@phosphor-icons/react'
import { useState } from 'react'
import { useDocumentTitle } from '../useDocumentTitle'
import { axisTicks, axisTop, barHeightPct, sparklinePoints, tickOffsetPct, type VisitorPoint } from '../analytics'

/**
 * Analytics — the OS's observability surface (the "PostHog telemetry → action" North-Star
 * characteristic + ULTIMATE-REQUIREMENTS §45 Analytics Dashboard, a P1 that previously existed only
 * as a mock inside /admin). A gorgeous, glanceable dashboard: visitors + pageviews + session + a
 * 14-day trend chart, top pages, traffic sources, device mix, and Core Web Vitals.
 *
 * DEMO-LEVEL + HONEST: the numbers here are clearly-labeled SAMPLE data (the "Preview · sample data"
 * chip), not live traffic — so this never lies-empty or claims traffic that isn't there (per the
 * verify-against-source-of-truth rule). The live pipeline (D1 visitor_events → aggregates) lands in
 * a later slice; the surface + shape are visible + on-brand today.
 */
export const Route = createFileRoute('/analytics')({
  component: AnalyticsPage,
})

// `trend` = a 7-point mini series (deterministic sample) powering the per-card sparkline; it RISES or
// falls in step with `up` so the little chart's direction matches the delta arrow. Session is in seconds.
type Stat = { label: string; value: string; delta: string; up: boolean; icon: Icon; sub: string; trend: number[] }
const STATS: Stat[] = [
  { label: 'Visitors', value: '12,840', delta: '12.4%', up: true, icon: Users, sub: 'unique · last 30 days', trend: [11180, 11520, 11380, 11810, 12090, 12430, 12840] },
  { label: 'Pageviews', value: '38,210', delta: '8.1%', up: true, icon: Eye, sub: '2.98 per visitor', trend: [34600, 35500, 35100, 36500, 37050, 37720, 38210] },
  { label: 'Avg. session', value: '2m 47s', delta: '3.2%', up: true, icon: Timer, sub: 'time on site', trend: [151, 157, 159, 162, 164, 166, 167] },
  { label: 'Conversion', value: '4.6%', delta: '0.8%', up: false, icon: Target, sub: 'visit → signup', trend: [5.2, 5.0, 4.9, 4.85, 4.75, 4.68, 4.6] },
]

// 14-day visitor trend — deterministic sample series so the chart is stable across snapshots.
const SERIES: VisitorPoint[] = [
  { day: 'M', v: 640 }, { day: 'T', v: 720 }, { day: 'W', v: 690 }, { day: 'T', v: 810 },
  { day: 'F', v: 940 }, { day: 'S', v: 560 }, { day: 'S', v: 480 }, { day: 'M', v: 870 },
  { day: 'T', v: 960 }, { day: 'W', v: 1020 }, { day: 'T', v: 1180 }, { day: 'F', v: 1240 },
  { day: 'S', v: 760 }, { day: 'S', v: 690 },
]
const SERIES_MAX = Math.max(...SERIES.map((d) => d.v))
// Nice y-axis scale (e.g. 1240 → [0,500,1000,1500]) so bars read against a labelled reference instead
// of floating; TICKS + AXIS_TOP are derived once at module scope (pure, unit-proven in analytics.test.ts).
const TICKS = axisTicks(SERIES_MAX)
const AXIS_TOP = axisTop(TICKS)
const formatTick = (t: number) => (t >= 1000 ? `${t / 1000}k` : String(t))

const TOP_PAGES: { path: string; views: number; pct: number }[] = [
  { path: '/', views: 9820, pct: 100 },
  { path: '/pricing', views: 5140, pct: 52 },
  { path: '/blog/launch', views: 3610, pct: 37 },
  { path: '/signup', views: 2480, pct: 25 },
  { path: '/docs', views: 1720, pct: 18 },
]

const SOURCES: { name: string; pct: number; icon: Icon }[] = [
  { name: 'Direct', pct: 41, icon: Globe },
  { name: 'Organic search', pct: 33, icon: MagnifyingGlass },
  { name: 'Social', pct: 16, icon: ShareNetwork },
  { name: 'Referral', pct: 10, icon: ArrowUpRight },
]

const DEVICES: { name: string; pct: number; icon: Icon }[] = [
  { name: 'Desktop', pct: 58, icon: Desktop },
  { name: 'Mobile', pct: 37, icon: DeviceMobile },
  { name: 'Tablet', pct: 5, icon: DeviceTablet },
]

// Core Web Vitals — "good" = cyan brand chip; "needs work" = muted. House targets per quality-metrics.
const CWV: { name: string; value: string; good: boolean; hint: string }[] = [
  { name: 'LCP', value: '1.8s', good: true, hint: 'target ≤ 2.0s' },
  { name: 'CLS', value: '0.03', good: true, hint: 'target ≤ 0.05' },
  { name: 'INP', value: '142ms', good: false, hint: 'target ≤ 100ms' },
]

// Live-now snapshot (sample) — the real-time pulse of the site.
const LIVE = { active: 37, sessions: 12, perMin: 4 }

// Activation funnel (sample) — where visitors drop off on the way to an activated, publishing user.
const FUNNEL: { step: string; count: number }[] = [
  { step: 'Visited', count: 12840 },
  { step: 'Signed up', count: 1420 },
  { step: 'Verified email', count: 1180 },
  { step: 'Created a gadget', count: 840 },
  { step: 'Published a gadget', count: 590 },
]

function AnalyticsPage() {
  useDocumentTitle('Analytics')
  // Which visitor bar is hovered/focused — drives the floating tooltip + the bar highlight. null = none.
  const [hover, setHover] = useState<number | null>(null)
  return (
    // tabIndex={0}: keeps the scroll region keyboard-reachable (axe scrollable-region-focusable). The
    // chart bars below are now focusable buttons, but the region tabIndex is retained belt-and-suspenders
    // so the mostly-static cards above/below the chart still scroll under keyboard control.
    <div tabIndex={0} aria-label="Analytics dashboard" className="mx-auto flex h-full w-full max-w-5xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10">
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Analytics</h1>
          <p className="mt-1 text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Who’s visiting, what they do, and how fast it feels — so Megabyte can act on it.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <ChartLineUp size={13} weight="bold" className="text-kumo-brand" />
          Preview · sample data
        </span>
      </header>

      {/* Top stat cards */}
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATS.map((s) => {
          const StatIcon = s.icon
          const Trend = s.up ? TrendUp : TrendDown
          // Sparkline geometry (pure, unit-proven): a filled area under a crisp polyline. preserveAspect
          // 'none' + non-scaling-stroke lets it span the full card width while the stroke stays 1.5px.
          const spark = sparklinePoints(s.trend, 100, 24)
          return (
            <li key={s.label} className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
              <div className="flex items-center gap-2 text-kumo-subtle">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-kumo-brand/10 text-kumo-brand">
                  <StatIcon size={16} weight="regular" />
                </span>
                <span className="text-[12px] font-medium tracking-[-0.1px]">{s.label}</span>
              </div>
              <p className="mt-3 text-[26px] font-semibold leading-none tracking-[-0.6px] text-kumo-strong">
                {s.value}
              </p>
              <div className="mt-2 flex items-center gap-1.5">
                {/* The % is neutral text (AA at 11px on light); the Trend ARROW carries sentiment via
                    its color (brand=up / muted=down) — an icon is graphical, exempt from text-contrast. */}
                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-kumo-default">
                  <Trend size={12} weight="bold" className={s.up ? 'text-kumo-brand' : 'text-kumo-inactive'} />
                  {s.delta}
                </span>
                <span className="truncate text-[11px] leading-4 text-kumo-inactive">{s.sub}</span>
              </div>
              {/* Per-card mini-trend sparkline — a graphical readout (role=img + aria-label), AA-exempt;
                  fills the previously-sparse lower region w/ a Coinbase-Pro-density glance. */}
              <svg
                viewBox="0 0 100 24"
                preserveAspectRatio="none"
                role="img"
                aria-label={`${s.label} 7-day trend`}
                className="mt-3 h-6 w-full"
              >
                <polygon points={`${spark} 100,24 0,24`} className={s.up ? 'fill-kumo-brand/10' : 'fill-kumo-inactive/10'} />
                <polyline
                  points={spark}
                  fill="none"
                  strokeWidth={1.5}
                  vectorEffect="non-scaling-stroke"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={s.up ? 'stroke-kumo-brand' : 'stroke-kumo-inactive'}
                />
              </svg>
            </li>
          )
        })}
      </ul>

      {/* Live-now strip — the real-time pulse (sample) */}
      <section aria-label="Live now" className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-kumo-line bg-kumo-base px-5 py-3">
        <span className="inline-flex items-center gap-2">
          <span className="relative flex h-2 w-2" aria-hidden>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-kumo-brand opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-kumo-brand" />
          </span>
          <span className="text-[13px] font-semibold text-kumo-strong">{LIVE.active} active now</span>
        </span>
        <span className="text-[12px] text-kumo-subtle">{LIVE.sessions} live sessions</span>
        <span className="text-[12px] text-kumo-subtle">{LIVE.perMin} events / min</span>
        <span className="ml-auto text-[11px] text-kumo-inactive">updates live</span>
      </section>

      {/* Visitors trend chart */}
      <section className="mt-4 rounded-2xl border border-kumo-line bg-kumo-base p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-semibold tracking-[-0.1px] text-kumo-strong">Visitors</h2>
          <span className="text-[11px] font-medium text-kumo-inactive">last 14 days</span>
        </div>
        <div className="mt-5">
          <div className="flex gap-2">
            {/* y-axis label gutter — each label absolutely positioned on its gridline (shares tickOffsetPct) */}
            <div className="relative h-40 w-9 shrink-0" aria-hidden>
              {TICKS.map((t) => (
                <span
                  key={t}
                  className="absolute right-0 -translate-y-1/2 text-[9px] leading-none tabular-nums text-kumo-inactive"
                  style={{ top: `${tickOffsetPct(t, AXIS_TOP)}%` }}
                >
                  {formatTick(t)}
                </span>
              ))}
            </div>
            {/* plot — gridlines behind (pointer-events-none), focusable bars in front */}
            <div className="relative min-w-0 flex-1">
              <div className="pointer-events-none absolute inset-0" aria-hidden>
                {TICKS.map((t) => (
                  <div
                    key={t}
                    className="absolute inset-x-0 border-t border-kumo-line/60"
                    style={{ top: `${tickOffsetPct(t, AXIS_TOP)}%` }}
                  />
                ))}
              </div>
              {/* Bars are DIRECT children of the fixed-height flex so `height:%` has a definite basis (a
                  bar nested in an auto-height column collapses to 0). Each rides AXIS_TOP — the SAME basis
                  as the gridlines — so a bar's top reads directly against the labelled scale. Each bar is a
                  focusable button; hover/focus brightens it + reveals a value tooltip anchored above its top. */}
              <div
                className="relative flex h-40 items-end gap-1.5"
                role="group"
                aria-label="Daily visitors over the last 14 days (sample data)"
              >
                {SERIES.map((d, i) => {
                  const active = hover === i
                  return (
                    <button
                      key={i}
                      type="button"
                      className={`group relative min-w-0 flex-1 rounded-t-md bg-gradient-to-t outline-none transition-[height,filter] duration-500 focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                        active ? 'from-kumo-brand/60 to-kumo-brand brightness-110' : 'from-kumo-brand/40 to-kumo-brand/90'
                      }`}
                      style={{ height: `${barHeightPct(d.v, AXIS_TOP)}%` }}
                      onMouseEnter={() => setHover(i)}
                      onMouseLeave={() => setHover((h) => (h === i ? null : h))}
                      onFocus={() => setHover(i)}
                      onBlur={() => setHover((h) => (h === i ? null : h))}
                      aria-label={`${d.v.toLocaleString()} visitors on day ${i + 1}`}
                    >
                      {active && (
                        <span
                          className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-kumo-line bg-kumo-base px-2.5 py-1.5 text-center shadow-lg shadow-black/30"
                          aria-hidden
                        >
                          <span className="block text-[13px] font-semibold leading-none tabular-nums text-kumo-strong">
                            {d.v.toLocaleString()}
                          </span>
                          <span className="mt-0.5 block text-[10px] leading-none text-kumo-subtle">visitors</span>
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
          {/* day labels — offset by the gutter width so each stays centered under its bar */}
          <div className="mt-1.5 flex gap-2">
            <div className="w-9 shrink-0" aria-hidden />
            <div className="flex min-w-0 flex-1 gap-1.5">
              {SERIES.map((d, i) => (
                <span key={i} className="min-w-0 flex-1 text-center text-[9px] leading-none text-kumo-inactive">
                  {d.day}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Activation funnel — where visitors drop off on the way to publishing */}
      <section className="mt-4 rounded-2xl border border-kumo-line bg-kumo-base p-5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-[13px] font-semibold tracking-[-0.1px] text-kumo-strong">
            <Funnel size={14} weight="regular" className="text-kumo-brand" />
            Activation funnel
          </h2>
          <span className="text-[11px] font-medium text-kumo-inactive">visit → published</span>
        </div>
        <ul className="mt-4 flex flex-col gap-2.5">
          {FUNNEL.map((f, i) => {
            const pctOfTop = Math.round((f.count / FUNNEL[0].count) * 100)
            const fromPrev = i === 0 ? null : Math.round((f.count / FUNNEL[i - 1].count) * 100)
            return (
              <li key={f.step} className="flex items-center gap-3">
                <span className="w-32 shrink-0 truncate text-[12px] font-medium text-kumo-default">{f.step}</span>
                <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-kumo-tint">
                  <div className="h-full rounded-full bg-kumo-brand transition-[width] duration-500" style={{ width: `${Math.max(pctOfTop, 3)}%` }} />
                </div>
                <span className="w-16 shrink-0 text-right text-[12px] font-medium tabular-nums text-kumo-default">{f.count.toLocaleString()}</span>
                <span className="w-14 shrink-0 text-right text-[11px] tabular-nums text-kumo-inactive">{fromPrev === null ? '—' : `${fromPrev}%`}</span>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Top pages + traffic sources */}
      <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <section className="rounded-2xl border border-kumo-line bg-kumo-base p-5">
          <h2 className="text-[13px] font-semibold tracking-[-0.1px] text-kumo-strong">Top pages</h2>
          <ul className="mt-3.5 flex flex-col gap-3">
            {TOP_PAGES.map((p) => (
              <li key={p.path}>
                <div className="flex items-center justify-between gap-3 text-[12px]">
                  <span className="min-w-0 flex-1 truncate font-medium text-kumo-default">{p.path}</span>
                  <span className="shrink-0 tabular-nums text-kumo-subtle">{p.views.toLocaleString()}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-kumo-tint">
                  <div className="h-full rounded-full bg-kumo-brand/70" style={{ width: `${p.pct}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-kumo-line bg-kumo-base p-5">
          <h2 className="text-[13px] font-semibold tracking-[-0.1px] text-kumo-strong">Traffic sources</h2>
          <ul className="mt-3.5 flex flex-col gap-3">
            {SOURCES.map((s) => {
              const SourceIcon = s.icon
              return (
                <li key={s.name}>
                  <div className="flex items-center justify-between gap-3 text-[12px]">
                    <span className="flex min-w-0 flex-1 items-center gap-2 font-medium text-kumo-default">
                      <SourceIcon size={14} weight="regular" className="shrink-0 text-kumo-subtle" />
                      <span className="truncate">{s.name}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-kumo-subtle">{s.pct}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-kumo-tint">
                    <div className="h-full rounded-full bg-kumo-brand/70" style={{ width: `${s.pct}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      {/* Devices + Core Web Vitals */}
      <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <section className="rounded-2xl border border-kumo-line bg-kumo-base p-5">
          <h2 className="text-[13px] font-semibold tracking-[-0.1px] text-kumo-strong">Devices</h2>
          <ul className="mt-3.5 flex flex-col gap-3">
            {DEVICES.map((d) => {
              const DeviceIcon = d.icon
              return (
                <li key={d.name} className="flex items-center gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-kumo-brand/10 text-kumo-brand">
                    <DeviceIcon size={16} weight="regular" />
                  </span>
                  <span className="w-16 shrink-0 text-[12px] font-medium text-kumo-default">{d.name}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-kumo-tint">
                    <div className="h-full rounded-full bg-kumo-brand/70" style={{ width: `${d.pct}%` }} />
                  </div>
                  <span className="w-9 shrink-0 text-right text-[12px] tabular-nums text-kumo-subtle">{d.pct}%</span>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="rounded-2xl border border-kumo-line bg-kumo-base p-5">
          <div className="flex items-center gap-1.5">
            <Gauge size={15} weight="regular" className="text-kumo-subtle" />
            <h2 className="text-[13px] font-semibold tracking-[-0.1px] text-kumo-strong">Core Web Vitals</h2>
          </div>
          <ul className="mt-3.5 grid grid-cols-3 gap-3">
            {CWV.map((m) => (
              <li key={m.name} className="rounded-xl border border-kumo-line px-3 py-3 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-kumo-inactive">{m.name}</p>
                <p className="mt-1.5 text-[17px] font-semibold tabular-nums text-kumo-strong">{m.value}</p>
                <span
                  className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium leading-none ${
                    m.good ? 'bg-kumo-brand/15 text-kumo-default' : 'bg-kumo-tint text-kumo-subtle'
                  }`}
                >
                  {m.good ? 'Good' : 'Needs work'}
                </span>
                <p className="mt-1.5 text-[10px] leading-3 text-kumo-inactive">{m.hint}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
