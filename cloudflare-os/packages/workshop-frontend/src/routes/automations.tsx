import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { ArrowsClockwise, Broadcast } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { useAuthenticatedApi } from '../AuthContext'
import {
  EXAMPLE_AUTOMATIONS,
  SCHEDULES,
  buildAutomation,
  summarizeAutomationVendors,
  type Automation,
  type AutomationVendorLike,
} from '../automations'

/**
 * Automations — recurring + event-triggered work that runs unattended (the autonomous-OS backbone:
 * schedule a gadget, trigger it on an event, let Megabyte run it). An INTERACTIVE demo: name an
 * automation, pick a schedule, and "Create automation" adds it to the list — so the concept is tangible,
 * not just a frosted mock. DEPTH (fire-220): a LIVE band leads with the REAL connectable integrations
 * (listGatekeeperVendors — the third-party services this account can act through), fail-soft; the
 * schedules + example rows below stay honest sample. Honest hybrid chip "Live integrations · sample
 * schedules". Derived logic (the band summary + building an automation) is pure + unit-proven.
 */
export const Route = createFileRoute('/automations')({
  component: AutomationsPage,
})

function AutomationsPage() {
  useDocumentTitle('Automations')
  const { authenticatedApi } = useAuthenticatedApi()
  const [draft, setDraft] = useState('')
  const [schedule, setSchedule] = useState(SCHEDULES[0])
  const [automations, setAutomations] = useState<Automation[]>(EXAMPLE_AUTOMATIONS)
  const [vendors, setVendors] = useState<AutomationVendorLike[] | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false
    // LIVE: the REAL third-party services this account can connect to (listGatekeeperVendors) — the
    // integrations an automation can act through. Fail-soft; guaranteed non-empty for a configured deployment.
    authenticatedApi
      .listGatekeeperVendors()
      .then((list) => {
        if (cancelled) return
        setVendors(list.map((v) => ({ displayName: v.description.displayName, unavailable: v.unavailable })))
        setLoaded(true)
      })
      .catch(() => {
        if (!cancelled) setLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [authenticatedApi])

  const live = summarizeAutomationVendors(vendors, loaded)

  const submit = () => {
    const name = draft.trim()
    if (!name) return
    setAutomations((a) => [buildAutomation(name, schedule), ...a])
    setDraft('')
  }

  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col overflow-y-auto px-6 pb-12 sm:px-10">
      <header className="flex flex-wrap items-start justify-between gap-3 px-3 pb-4 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Automations</h1>
          <p className="mt-1 text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Recurring and event-triggered work that runs on its own — on a schedule, or when something happens.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Broadcast size={13} weight="bold" className="text-kumo-brand" />
          Live integrations · sample schedules
        </span>
      </header>

      {/* LIVE band — the REAL integrations this account can wire into automations (listGatekeeperVendors).
          The schedules + example automations below are sample. */}
      <section aria-label="Live integrations" className="rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          {/* brand DOT is graphical (AA-exempt); the "Live" word is a neutral token (per kumo-accent-text-not-aa). */}
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· integrations your automations can act through</span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-[18px] font-semibold leading-none text-kumo-strong">{live.headline}</p>
          <p className="text-[12px] text-kumo-subtle">{live.sub}</p>
        </div>
      </section>

      {/* Interactive "new automation" composer */}
      <div className="mt-4 rounded-2xl border border-kumo-line bg-kumo-base p-4">
        <div className="flex items-center gap-1.5">
          <ArrowsClockwise size={15} weight="bold" className="text-kumo-brand" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-subtle">New automation</span>
        </div>
        <p className="mt-2 text-[14px] leading-[19px] tracking-[-0.1px] text-kumo-subtle">
          Name it, choose a schedule or a trigger, and Megabyte runs it for you — then reports back.
        </p>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit()
          }}
          aria-label="Name the automation"
          placeholder="e.g. “Post the weekly build-in-public update”"
          className="mt-3 w-full rounded-xl border border-kumo-line bg-kumo-elevated px-3.5 py-3 text-[14px] leading-5 text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {SCHEDULES.map((s) => {
            const on = s === schedule
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => setSchedule(s)}
                className={`press rounded-lg border px-2.5 py-1.5 text-[12px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                  on ? 'border-kumo-brand bg-kumo-brand/10 text-kumo-default' : 'border-kumo-line bg-kumo-elevated text-kumo-subtle hover:bg-kumo-fill'
                }`}
              >
                {s}
              </button>
            )
          })}
        </div>
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={submit}
            disabled={!draft.trim()}
            className="press inline-flex min-h-[36px] cursor-pointer items-center rounded-lg bg-kumo-brand px-4 text-[13px] font-semibold text-kumo-inverse outline-none transition-colors hover:bg-kumo-brand-hover focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:cursor-default disabled:opacity-50"
          >
            Create automation
          </button>
        </div>
      </div>

      {/* Scheduled automations */}
      <section aria-label="Scheduled automations" className="mt-4 flex flex-col gap-2.5">
        {automations.map((a, i) => (
          <div key={`${a.name}-${i}`} className="rounded-xl border border-kumo-line bg-kumo-base px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 flex-1 truncate text-sm font-medium tracking-[-0.1px] text-kumo-default">{a.name}</p>
              <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-kumo-default">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${a.status === 'Active' ? 'bg-kumo-brand' : 'bg-kumo-inactive'}`} />
                {a.status}
              </span>
            </div>
            <p className="mt-1.5 text-[12px] leading-4 tracking-[-0.1px] text-kumo-subtle">
              {a.trigger} · next run {a.next}
            </p>
          </div>
        ))}
      </section>
    </div>
  )
}
