import { createFileRoute } from '@tanstack/react-router'
import { ArrowsClockwise } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import ComingSoonPreview from '../components/ComingSoonPreview'
import { useSiteName } from '../ServerConfigContext'

/**
 * Automations — recurring + event-triggered work that runs unattended (the autonomous-OS backbone:
 * schedule a gadget, trigger it on an event, let Megabyte run it). Not built yet — a frosted mock (a
 * "new automation" composer + example scheduled automations w/ next-run) so the concept is visible +
 * on-language today. Honest preview; wired into the rail. Live automations land in a later WS-DEMO slice.
 */
export const Route = createFileRoute('/automations')({
  component: AutomationsPage,
})

const EXAMPLE_AUTOMATIONS: { name: string; trigger: string; next: string; status: 'Active' | 'Paused' }[] = [
  { name: 'Daily digest email', trigger: 'Every day · 9:00 AM', next: 'in 3h', status: 'Active' },
  { name: 'Reconcile resources', trigger: 'Every 15 minutes', next: 'in 7m', status: 'Active' },
  { name: 'Weekly metrics report', trigger: 'Mondays · 8:00 AM', next: 'in 2d', status: 'Paused' },
]

function AutomationsPage() {
  useDocumentTitle('Automations')
  const siteName = useSiteName()
  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col px-6 sm:px-10">
      <header className="px-3 pb-4 pt-10">
        <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Automations</h1>
        <p className="mt-1 text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
          Recurring and event-triggered work that runs on its own — on a schedule, or when something happens.
        </p>
      </header>

      <ComingSoonPreview
        icon={ArrowsClockwise}
        title={`Automations are coming soon to ${siteName}`}
        description="A preview of how you’ll schedule a gadget, trigger it on an event, and let Megabyte run it unattended."
      >
        <div className="chat-panel min-h-0 flex-1 overflow-y-auto pb-8 pt-1">
          {/* New-automation composer (non-interactive preview) */}
          <div className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <div className="flex items-center gap-1.5 text-kumo-brand">
              <ArrowsClockwise size={15} weight="bold" />
              <span className="text-[11px] font-semibold uppercase tracking-wider">New automation</span>
            </div>
            <p className="mt-2 text-[14px] leading-[19px] tracking-[-0.1px] text-kumo-subtle">
              Pick a gadget, choose a schedule or a trigger, and Megabyte runs it for you — then reports back.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {['Every day', 'Every hour', 'On a webhook', 'When a goal needs it'].map((t) => (
                <span key={t} className="rounded-lg border border-kumo-line bg-kumo-elevated px-2.5 py-1.5 text-[12px] text-kumo-inactive">
                  {t}
                </span>
              ))}
            </div>
            <div className="mt-3 flex justify-end">
              <span className="inline-flex min-h-[36px] items-center rounded-lg bg-kumo-brand/50 px-4 text-[13px] font-semibold text-kumo-inverse">
                Create automation
              </span>
            </div>
          </div>

          {/* Example automations */}
          <div className="mt-4 flex flex-col gap-2.5">
            {EXAMPLE_AUTOMATIONS.map((a) => (
              <div key={a.name} className="rounded-xl border border-kumo-line px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="min-w-0 flex-1 truncate text-sm font-medium tracking-[-0.1px] text-kumo-default">{a.name}</p>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium leading-none ${
                      a.status === 'Active' ? 'bg-kumo-brand/15 text-kumo-brand' : 'bg-kumo-tint text-kumo-subtle'
                    }`}
                  >
                    {a.status}
                  </span>
                </div>
                <p className="mt-1.5 text-[12px] leading-4 tracking-[-0.1px] text-kumo-subtle">
                  {a.trigger} · next run {a.next}
                </p>
              </div>
            ))}
          </div>
        </div>
      </ComingSoonPreview>
    </div>
  )
}
