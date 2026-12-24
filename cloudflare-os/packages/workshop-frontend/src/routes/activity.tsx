import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { Check, Eye, Lightning, ListChecks, ShieldCheck, X, type Icon } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { accentBorder } from '../surfaceAccent'
import { activityAccent, type EntryState } from '../activityAccent'

/**
 * Activity & Approvals — the autonomous engine made OBSERVABLE: every action an agent wants to take
 * (and every observation it makes) streams here, with the ones that need a human gate waiting for
 * Approve / Reject. This is the North-Star "governance everywhere + human-in-the-loop" surface, and
 * the natural home for the Tasks/Runs primitive that Goals, Agents, and Automations all produce.
 *
 * The live per-gadget feed already exists in the editor (Activity.tsx, backed by Overseer.listActions
 * / approveAction). A GLOBAL cross-gadget feed needs a backend aggregation (fan out listActions across
 * a user's gadgets) that doesn't exist yet — so this surface is DEMO-LEVEL: sample entries shaped
 * EXACTLY like the real `ActionLogEntry` model (action / observation / bindHook · pending / approved /
 * rejected · auto-approved), reusing Activity.tsx's status vocabulary. Approve / Reject resolve
 * LOCALLY so the HITL flow is demoable. Clearly labeled "Preview · sample data" — it never claims a
 * real action ran. Wiring it to a real `listRecentActions()` aggregation is a later slice.
 */
export const Route = createFileRoute('/activity')({
  component: ActivityPage,
})

type EntryType = 'action' | 'observation' | 'bindHook'

// Mirrors Activity.tsx activityStatus() so the global feed reads identically to the per-gadget one.
const STATUS: Record<EntryState, { label: string; dot: string; text: string }> = {
  pending: { label: 'Waiting', dot: 'bg-kumo-brand', text: 'text-kumo-strong' },
  approved: { label: 'Approved', dot: 'bg-kumo-success', text: 'text-kumo-subtle' },
  // The red DOT carries the "denied" semantic (graphical, exempt); the LABEL is neutral so it meets
  // AA at 11px in the light theme (small danger-red text is only ~3.7:1 on the light base).
  rejected: { label: 'Denied', dot: 'bg-kumo-danger', text: 'text-kumo-default' },
  observed: { label: 'Observed', dot: 'bg-kumo-inactive', text: 'text-kumo-subtle' },
  enabled: { label: 'Enabled', dot: 'bg-kumo-success', text: 'text-kumo-subtle' },
}

const TYPE_ICON: Record<EntryType, Icon> = {
  action: ShieldCheck,
  observation: Eye,
  bindHook: Lightning,
}

type Entry = {
  id: number
  type: EntryType
  title: string
  detail: string
  gadget: string
  resource?: string
  time: string
  state: EntryState
  autoApproved?: boolean
}

// Pending human gates — the governance/HITL demo. These resolve LOCALLY on Approve/Reject.
const PENDING: Entry[] = [
  { id: 101, type: 'action', title: 'Send launch announcement to 1,240 subscribers', detail: 'Drafted from the “Referral program is live” goal. Resend broadcast to the Subscribers audience.', gadget: 'Newsletter Bot', resource: 'Resend', time: '2m ago', state: 'pending' },
  { id: 102, type: 'action', title: 'Publish Landing Page v4 to production', detail: 'Exit-intent modal + new hero copy from the A/B winner. Replaces v3 at megabyte.space.', gadget: 'Marketing Site', resource: 'Deployments', time: '8m ago', state: 'pending' },
  { id: 103, type: 'action', title: 'Charge $49.00 — new Pro subscription', detail: 'First charge for a new customer. Square payment on a saved card.', gadget: 'Billing Agent', resource: 'Square', time: '15m ago', state: 'pending' },
]

// Resolved history — grouped by day, mirroring the per-gadget history feed (actions, observations, hooks).
const HISTORY: { label: string; entries: Entry[] }[] = [
  {
    label: 'Today',
    entries: [
      { id: 201, type: 'action', title: 'Added an exit-intent signup modal', detail: 'Shipped automatically by an auto-approval rule.', gadget: 'Marketing Site', resource: 'Deployments', time: '1h ago', state: 'approved', autoApproved: true },
      { id: 202, type: 'observation', title: 'Traffic spike detected on /pricing (+218%)', detail: 'Surfaced a new opportunity in Pulse.', gadget: 'Growth Operator', resource: 'Analytics', time: '2h ago', state: 'observed' },
      { id: 203, type: 'action', title: 'Deployed edge cache to the API', detail: 'Cut p95 latency from 410ms to 180ms.', gadget: 'API Gateway', resource: 'Cloudflare', time: '3h ago', state: 'approved' },
      { id: 204, type: 'bindHook', title: 'Wake on new Stripe payment', detail: 'Hook bound — the gadget now runs on every payment event.', gadget: 'Billing Agent', resource: 'Stripe', time: '4h ago', state: 'enabled' },
    ],
  },
  {
    label: 'Yesterday',
    entries: [
      { id: 205, type: 'action', title: 'Delete 3 stale workspaces', detail: 'Rejected — these still have recent activity.', gadget: 'Cleanup Bot', resource: 'Workspaces', time: '1d ago', state: 'rejected' },
      { id: 206, type: 'observation', title: 'Competitor mentioned in 2 new reviews', detail: 'Logged for the weekly research digest.', gadget: 'Research Assistant', resource: 'Reviews', time: '1d ago', state: 'observed' },
      { id: 207, type: 'action', title: 'Posted the weekly build-in-public update', detail: 'Auto-approved — posting to the owned social channels.', gadget: 'Growth Operator', resource: 'Social', time: '1d ago', state: 'approved', autoApproved: true },
    ],
  },
]

function ActivityPage() {
  useDocumentTitle('Activity')
  // Local resolution so the Approve / Reject gate is demoable without a backend.
  const [decisions, setDecisions] = useState<Record<number, 'approved' | 'rejected'>>({})
  const waitingCount = useMemo(() => PENDING.filter((e) => !decisions[e.id]).length, [decisions])

  return (
    <div role="region" aria-label="Activity and approvals" className="mx-auto flex h-full w-full max-w-4xl flex-col overflow-y-auto px-6 pb-12 sm:px-10">
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Activity</h1>
          <p className="mt-1 text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Everything your agents do — with the actions that need your sign-off waiting right here.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <ListChecks size={13} weight="bold" className="text-kumo-brand" />
          Preview · sample data
        </span>
      </header>

      {/* Needs your approval — the human-in-the-loop gate */}
      <section className="rounded-2xl border border-kumo-line bg-kumo-base">
        <div className="flex items-center gap-2 border-b border-kumo-line px-5 py-3">
          <ShieldCheck size={15} weight="bold" className="text-kumo-brand" />
          <h2 className="text-[13px] font-semibold tracking-[-0.1px] text-kumo-strong">Needs your approval</h2>
          <span className="ml-auto text-[11px] font-medium text-kumo-inactive">
            {waitingCount} {waitingCount === 1 ? 'request' : 'requests'} waiting
          </span>
        </div>
        {waitingCount === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-kumo-tint text-kumo-subtle">
              <Check size={17} weight="bold" />
            </span>
            <p className="mt-3 text-[13px] font-medium tracking-[-0.25px] text-kumo-default">All caught up</p>
            <p className="mt-1 max-w-xs text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
              Requests that need your sign-off show up here. You just cleared them all.
            </p>
          </div>
        ) : (
          <ul>
            {PENDING.map((e) => {
              const decided = decisions[e.id]
              const status = STATUS[decided ?? 'pending']
              return (
                <li key={e.id} className={`border-b border-l-2 border-kumo-line/70 px-5 py-3.5 last:border-b-0 ${accentBorder(activityAccent(decided ?? 'pending'))}`}>
                  <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
                    <div className="min-w-[12rem] flex-1">
                      <h3 className="text-[13px] font-medium leading-[18px] tracking-[-0.25px] text-kumo-default">{e.title}</h3>
                      <p className="mt-0.5 text-[11.5px] leading-4 tracking-[-0.1px] text-kumo-inactive">
                        {e.gadget}
                        {e.resource ? <> · {e.resource}</> : null} · {e.time}
                      </p>
                      <p className="mt-1.5 max-w-2xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">{e.detail}</p>
                    </div>
                    <div className="ml-auto flex shrink-0 items-center gap-1.5">
                      {decided ? (
                        <span className={`flex items-center gap-1.5 text-[11.5px] font-medium ${status.text}`}>
                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${status.dot}`} />
                          {status.label}
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setDecisions((d) => ({ ...d, [e.id]: 'rejected' }))}
                            className="press flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-kumo-line px-3 text-[12px] font-medium text-kumo-subtle transition-colors hover:bg-kumo-tint hover:text-kumo-default"
                          >
                            <X size={13} weight="bold" />
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => setDecisions((d) => ({ ...d, [e.id]: 'approved' }))}
                            className="press flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-kumo-brand px-3 text-[12px] font-semibold text-kumo-inverse transition-colors hover:bg-kumo-brand-hover"
                          >
                            <Check size={13} weight="bold" />
                            Approve
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* Recent activity — grouped resolved feed */}
      <div className="mt-6 px-1">
        <h2 className="text-[13px] font-semibold tracking-[-0.1px] text-kumo-strong">Recent activity</h2>
      </div>
      <div className="mt-2.5 rounded-2xl border border-kumo-line bg-kumo-base">
        {HISTORY.map((group, gi) => (
          <section key={group.label}>
            <h3 className={`px-5 py-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-kumo-inactive ${gi > 0 ? 'border-t border-kumo-line' : ''}`}>
              {group.label}
            </h3>
            <ul>
              {group.entries.map((e) => {
                const EntryIcon = TYPE_ICON[e.type]
                const status = STATUS[e.state]
                return (
                  <li key={e.id} className={`flex items-center gap-3 border-t border-l-2 border-kumo-line/60 px-5 py-2.5 ${accentBorder(activityAccent(e.state))}`}>
                    <span className="w-14 shrink-0 text-[11.5px] tabular-nums text-kumo-inactive">{e.time}</span>
                    <EntryIcon size={14} weight="bold" className="shrink-0 text-kumo-inactive" />
                    <span className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="truncate text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-default">{e.title}</span>
                      <span className="hidden shrink-0 truncate text-[12px] leading-4 text-kumo-inactive sm:inline">{e.gadget}</span>
                    </span>
                    {e.autoApproved && (
                      <span className="hidden shrink-0 rounded-full bg-kumo-tint px-2 py-0.5 text-[10px] font-medium leading-none text-kumo-subtle md:inline">
                        Auto
                      </span>
                    )}
                    <span className={`flex shrink-0 items-center gap-1.5 text-[11.5px] font-medium ${status.text}`}>
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${status.dot}`} />
                      {status.label}
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
