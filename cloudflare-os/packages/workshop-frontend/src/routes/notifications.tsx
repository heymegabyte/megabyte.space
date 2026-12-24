import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowRight, Bell, ListChecks, MagnifyingGlass, MoonStars, PaperPlaneTilt } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import {
  CHANNEL_LABEL,
  CHANNELS,
  DEFAULT_PREFS,
  TYPES,
  TYPE_META,
  SAMPLE_NOTIFICATIONS,
  type DeliveryPrefs,
  type NotificationChannel,
  type NotificationItem,
  type NotificationType,
  activeChannelCount,
  filterNotifications,
  formatMinute,
  heldReason,
  makeTest,
  parseMinute,
  quietActive,
  typeCounts,
  unreadCount,
} from '../notifications'

/**
 * Notifications — the alerting center (NORTH-STAR primitive). Gadgets + the OS raise notifications
 * (deploy / billing / lead / security / system) delivered over channels; this is the feed with a
 * per-type filter + a test send. Distinct from /activity (agent-action log) + /inbox (customer
 * conversations): these are OUTBOUND alerts TO the operator. The signature interactions: a type filter
 * + search narrow the feed (pure `filterNotifications`), "Send test" raises one, and it links to Activity.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE data; the live bridge (a durable notification bus) is a
 * later slice. Derived logic (counts, filtering) unit-proven in notifications.test.ts.
 */
export const Route = createFileRoute('/notifications')({
  component: NotificationsPage,
})

function NotificationsPage() {
  useDocumentTitle('Notifications')
  const navigate = useNavigate()
  const [type, setType] = useState<NotificationType | 'all'>('all')
  const [query, setQuery] = useState('')
  const [added, setAdded] = useState<NotificationItem[]>([])
  const [prefs, setPrefs] = useState<DeliveryPrefs>(DEFAULT_PREFS)

  // Minute-of-day "now" (computed once) — drives the quiet-hours status + the feed's held treatment.
  const nowMin = useMemo(() => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() }, [])
  const all = useMemo(() => [...added, ...SAMPLE_NOTIFICATIONS], [added])
  const counts = useMemo(() => typeCounts(all), [all])
  const visible = useMemo(() => filterNotifications(all, type, query), [all, type, query])
  const filtered = type !== 'all' || query.trim() !== ''
  const unread = unreadCount(all)
  const channelsOn = activeChannelCount(prefs)
  const quietNow = quietActive(prefs, nowMin)
  const heldCount = useMemo(() => all.filter((n) => heldReason(n, prefs, nowMin) !== null).length, [all, prefs, nowMin])

  function toggleChannel(c: NotificationChannel) {
    setPrefs((p) => ({ ...p, channels: { ...p.channels, [c]: !p.channels[c] } }))
  }
  function setQuiet(patch: Partial<DeliveryPrefs['quiet']>) {
    setPrefs((p) => ({ ...p, quiet: { ...p.quiet, ...patch } }))
  }

  function sendTest() {
    const t = makeTest(`test-${added.length}-${Math.min(999, all.length)}`)
    setAdded((a) => [t, ...a])
    setType('all'); setQuery('')
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Notifications', value: String(all.length) },
    { label: 'Unread', value: String(unread), dot: unread > 0 ? 'bg-kumo-warning' : undefined },
    { label: 'Security', value: String(counts.security), dot: counts.security > 0 ? 'bg-kumo-danger' : undefined },
    { label: 'Channels on', value: `${channelsOn}/${CHANNELS.length}`, dot: channelsOn < CHANNELS.length ? 'bg-kumo-warning' : undefined },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Notifications"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Notifications</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Alerts the OS + your gadgets raise — deploys, billing, leads, security — delivered in-app, email, push or Slack.
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/activity' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <ListChecks size={13} weight="bold" className="text-kumo-brand" />
            Activity
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <Bell size={13} weight="bold" className="text-kumo-brand" />
            Preview · sample data
          </span>
        </div>
      </header>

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

      {/* Delivery preferences — per-channel toggles + a quiet-hours schedule (pure suppression logic in notifications.ts) */}
      <section aria-label="Delivery preferences" className="mt-5 rounded-2xl border border-kumo-line bg-kumo-base p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[13px] font-semibold tracking-tight text-kumo-strong">Delivery preferences</h2>
          <span className="text-[11px] text-kumo-subtle">{heldCount > 0 ? `${heldCount} held by these settings` : 'All alerts delivering'}</span>
        </div>

        {/* Per-channel toggles */}
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Delivery channels">
          {CHANNELS.map((c) => {
            const on = prefs.channels[c]
            return (
              <button
                key={c}
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={`${CHANNEL_LABEL[c]} notifications`}
                onClick={() => toggleChannel(c)}
                className={`press inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${on ? 'border-kumo-brand/50 bg-kumo-brand/10 text-kumo-strong' : 'border-kumo-line bg-kumo-base text-kumo-subtle'}`}
              >
                <span aria-hidden="true" className={`relative h-3.5 w-6 shrink-0 rounded-full transition-colors ${on ? 'bg-kumo-brand' : 'bg-kumo-line'}`}>
                  <span className={`absolute top-0.5 h-2.5 w-2.5 rounded-full bg-kumo-base transition-[left] ${on ? 'left-[11px]' : 'left-0.5'}`} />
                </span>
                {CHANNEL_LABEL[c]}
              </button>
            )
          })}
        </div>

        {/* Quiet hours */}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-kumo-line/60 pt-3">
          <button
            type="button"
            role="switch"
            aria-checked={prefs.quiet.enabled}
            aria-label="Quiet hours"
            onClick={() => setQuiet({ enabled: !prefs.quiet.enabled })}
            className="press inline-flex cursor-pointer items-center gap-2 rounded-lg text-[12px] font-medium text-kumo-default outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <MoonStars size={14} weight="bold" className="text-kumo-brand" />
            <span aria-hidden="true" className={`relative h-3.5 w-6 shrink-0 rounded-full transition-colors ${prefs.quiet.enabled ? 'bg-kumo-brand' : 'bg-kumo-line'}`}>
              <span className={`absolute top-0.5 h-2.5 w-2.5 rounded-full bg-kumo-base transition-[left] ${prefs.quiet.enabled ? 'left-[11px]' : 'left-0.5'}`} />
            </span>
            Quiet hours
          </button>
          {prefs.quiet.enabled && (
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-kumo-subtle">
              <label className="inline-flex items-center gap-1.5">
                <span className="text-kumo-subtle">From</span>
                <input type="time" aria-label="Quiet hours start" value={formatMinute(prefs.quiet.start)} onChange={(e) => setQuiet({ start: parseMinute(e.target.value, prefs.quiet.start) })} className="rounded-lg border border-kumo-line bg-kumo-base px-2 py-1 text-[12px] tabular-nums text-kumo-default outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring" />
              </label>
              <label className="inline-flex items-center gap-1.5">
                <span className="text-kumo-subtle">to</span>
                <input type="time" aria-label="Quiet hours end" value={formatMinute(prefs.quiet.end)} onChange={(e) => setQuiet({ end: parseMinute(e.target.value, prefs.quiet.end) })} className="rounded-lg border border-kumo-line bg-kumo-base px-2 py-1 text-[12px] tabular-nums text-kumo-default outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring" />
              </label>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-kumo-line px-2 py-0.5 text-[11px] text-kumo-subtle">
                <span className={`h-1.5 w-1.5 rounded-full ${quietNow ? 'bg-kumo-brand' : 'bg-kumo-inactive'}`} />
                {quietNow ? 'Active now' : 'Inactive now'}
              </span>
            </div>
          )}
          <span className="ml-auto text-[11px] text-kumo-subtle">Security alerts always delivered.</span>
        </div>
      </section>

      {/* Controls: type filter + search + send test */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by type">
          <FilterPill label="All" count={all.length} active={type === 'all'} onClick={() => setType('all')} />
          {TYPES.map((t) => (
            <FilterPill key={t} label={TYPE_META[t].label} count={counts[t]} dot={TYPE_META[t].dot} active={type === t} onClick={() => setType(t)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notifications…"
            aria-label="Search notifications"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
        <button
          type="button"
          onClick={sendTest}
          className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-kumo-brand px-3 py-1.5 text-[12px] font-semibold text-kumo-inverse outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-kumo-ring"
        >
          <PaperPlaneTilt size={13} weight="bold" />
          Send test
        </button>
      </div>

      {/* Feed */}
      <section aria-label="Notifications feed" className="mt-4 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <Bell size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No notifications match these filters.</p>
            <button type="button" onClick={() => { setType('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          <ul className="divide-y divide-kumo-line/60">
            {visible.map((n) => {
              const meta = TYPE_META[n.type]
              const held = heldReason(n, prefs, nowMin)
              return (
                <li key={n.id} className={`flex items-start gap-3 px-4 py-3 ${n.read ? '' : 'bg-kumo-fill/40'} ${held ? 'opacity-55' : ''}`}>
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className={`text-[13px] ${n.read ? 'font-medium text-kumo-default' : 'font-semibold text-kumo-strong'}`}>{n.title}</span>
                      {!n.read && !held && <span className="rounded-full bg-kumo-brand/15 px-1.5 py-0.5 text-[10px] font-medium text-kumo-default">New</span>}
                      {held && (
                        <span className="rounded-full bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">
                          {held === 'muted' ? 'Muted' : 'Quiet hours'}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-[12px] leading-4 text-kumo-subtle">{n.body}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-kumo-inactive">
                      <span className="rounded bg-kumo-tint px-1.5 py-0.5 font-medium text-kumo-subtle">{meta.label}</span>
                      <span>· {CHANNEL_LABEL[n.channel]}</span>
                      {held === 'muted' && <span>· channel off</span>}
                      {held === 'quiet' && <span>· held until {formatMinute(prefs.quiet.end)}</span>}
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums text-[11px] text-kumo-inactive">{n.ts}</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <p className="mt-3 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {all.length} · <button type="button" onClick={() => { setType('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{all.length} notifications · {unread} unread · {heldCount > 0 ? `${heldCount} held by your delivery preferences` : `delivering on ${channelsOn} of ${CHANNELS.length} channels`}.</>
        )}
      </p>
    </div>
  )
}
