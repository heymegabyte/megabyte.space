import { createFileRoute } from '@tanstack/react-router'
import { UsersThree } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import ComingSoonPreview from '../components/ComingSoonPreview'
import { useSiteName } from '../ServerConfigContext'

/**
 * Agents — autonomous coworkers you hand an OUTCOME; they plan, act, and report back (Glean / Copilot
 * Studio "agents as coworkers"). Not built yet — a frosted design mock (example agents + what they do
 * + status) so the concept is visible + on-language today. Honest PREVIEW: this is a model-neutral
 * VIEW of the concept — it does NOT commit the agent-vs-gadget data model (that one-way-door decision,
 * WS-N2, is still open). Live agents land once that's decided.
 */
export const Route = createFileRoute('/agents')({
  component: AgentsPage,
})

const EXAMPLE_AGENTS: { name: string; does: string; status: 'Working' | 'Idle'; last: string }[] = [
  { name: 'Research Assistant', does: 'Gathers + summarizes web research into briefs.', status: 'Working', last: 'Compiling a competitor analysis' },
  { name: 'Inbox Triager', does: 'Sorts, labels, and drafts replies to incoming email.', status: 'Idle', last: 'Last run 2h ago · 14 emails handled' },
  { name: 'Growth Operator', does: 'Runs experiments toward your growth goals.', status: 'Working', last: 'A/B testing the signup CTA' },
]

function AgentsPage() {
  useDocumentTitle('Agents')
  const siteName = useSiteName()
  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col px-6 sm:px-10">
      <header className="px-3 pb-4 pt-10">
        <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Agents</h1>
        <p className="mt-1 text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
          Autonomous coworkers you hand an outcome — they plan, act, and report back.
        </p>
      </header>

      <ComingSoonPreview
        icon={UsersThree}
        title={`Agents are coming soon to ${siteName}`}
        description="A preview of how you’ll assign an outcome to an autonomous coworker and watch it work — on its own, with your approval where it matters."
      >
        <div className="chat-panel min-h-0 flex-1 overflow-y-auto pb-8 pt-1">
          {/* New-agent composer (non-interactive preview) */}
          <div className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <div className="flex items-center gap-1.5 text-kumo-brand">
              <UsersThree size={15} weight="bold" />
              <span className="text-[11px] font-semibold uppercase tracking-wider">New agent</span>
            </div>
            <p className="mt-2 text-[14px] leading-[19px] tracking-[-0.1px] text-kumo-subtle">
              Describe a role and the outcomes it owns — Megabyte gives it the tools, memory, and
              permissions to work on its own, checking in when it needs you.
            </p>
            <div className="mt-3 rounded-xl border border-kumo-line bg-kumo-elevated px-3.5 py-3 text-[14px] leading-5 text-kumo-inactive">
              e.g. “Keep our docs in sync with the codebase, and ask before publishing”
            </div>
            <div className="mt-3 flex justify-end">
              <span className="inline-flex min-h-[36px] items-center rounded-lg bg-kumo-brand/50 px-4 text-[13px] font-semibold text-kumo-inverse">
                Hire agent
              </span>
            </div>
          </div>

          {/* Example agents */}
          <div className="mt-4 flex flex-col gap-2.5">
            {EXAMPLE_AGENTS.map((a) => (
              <div key={a.name} className="rounded-xl border border-kumo-line px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="min-w-0 flex-1 truncate text-sm font-medium tracking-[-0.1px] text-kumo-default">{a.name}</p>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium leading-none ${
                      a.status === 'Working' ? 'bg-kumo-brand/15 text-kumo-brand' : 'bg-kumo-tint text-kumo-subtle'
                    }`}
                  >
                    {a.status === 'Working' && <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand animate-pulse" />}
                    {a.status}
                  </span>
                </div>
                <p className="mt-1 text-[12px] leading-4 tracking-[-0.1px] text-kumo-subtle">{a.does}</p>
                <p className="mt-1 text-[11px] leading-[15px] font-medium tracking-[-0.1px] text-kumo-inactive">{a.last}</p>
              </div>
            ))}
          </div>
        </div>
      </ComingSoonPreview>
    </div>
  )
}
