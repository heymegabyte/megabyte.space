import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowRight, Bell, ListChecks, MagnifyingGlass, PaperPlaneTilt } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  CHANNEL_LABEL,
  TYPES,
  TYPE_META,
  SAMPLE_NOTIFICATIONS,
  type NotificationItem,
  type NotificationType,
  filterNotifications,
  makeTest,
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

  const all = useMemo(() => [...added, ...SAMPLE_NOTIFICATIONS], [added])
  const counts = useMemo(() => typeCounts(all), [all])
  const visible = useMemo(() => filterNotifications(all, type, query), [all, type, query])
  const filtered = type !== 'all' || query.trim() !== ''
  const unread = unreadCount(all)

  function sendTest() {
    const t = makeTest(`test-${added.length}-${Math.min(999, all.length)}`)
    setAdded((a) => [t, ...a])
    setType('all'); setQuery('')
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Notifications', value: String(all.length) },
    { label: 'Unread', value: String(unread), dot: unread > 0 ? 'bg-kumo-warning' : undefined },
    { label: 'Security', value: String(counts.security), dot: counts.security > 0 ? 'bg-kumo-danger' : undefined },
    { label: 'Types', value: String(TYPES.length) },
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
              return (
                <li key={n.id} className={`flex items-start gap-3 px-4 py-3 ${n.read ? '' : 'bg-kumo-fill/40'}`}>
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className={`text-[13px] ${n.read ? 'font-medium text-kumo-default' : 'font-semibold text-kumo-strong'}`}>{n.title}</span>
                      {!n.read && <span className="rounded-full bg-kumo-brand/15 px-1.5 py-0.5 text-[10px] font-medium text-kumo-default">New</span>}
                    </span>
                    <span className="mt-0.5 block text-[12px] leading-4 text-kumo-subtle">{n.body}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-kumo-inactive">
                      <span className="rounded bg-kumo-tint px-1.5 py-0.5 font-medium text-kumo-subtle">{meta.label}</span>
                      <span>· {CHANNEL_LABEL[n.channel]}</span>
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
          <>{all.length} notifications · {unread} unread · delivered in-app, email, push + Slack.</>
        )}
      </p>
    </div>
  )
}

function FilterPill({ label, count, dot, active, onClick }: { label: string; count: number; dot?: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${
        active ? 'border-kumo-line bg-kumo-fill text-kumo-strong' : 'border-transparent text-kumo-subtle hover:bg-kumo-tint hover:text-kumo-default'
      }`}
    >
      {dot && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />}
      {label}
      <span className="tabular-nums text-kumo-inactive">{count}</span>
    </button>
  )
}
