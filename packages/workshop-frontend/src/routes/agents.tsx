import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { UsersThree } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'

/**
 * Agents — autonomous coworkers you hand an OUTCOME; they plan, act, and report back (Glean / Copilot
 * Studio "agents as coworkers"). An INTERACTIVE demo: describe a role and "Hire agent" adds a working
 * coworker to the roster — so the concept is tangible, not just a frosted mock. Honest PREVIEW: added
 * agents live in local state only (sample data), and this is a model-NEUTRAL view — it does NOT commit
 * the agent-vs-gadget data model (the one-way-door WS-N2 decision is still Brian's). Live agents land
 * once that's decided.
 */
export const Route = createFileRoute('/agents')({
  component: AgentsPage,
})

type Agent = { name: string; does: string; status: 'Working' | 'Idle'; last: string }

const EXAMPLE_AGENTS: Agent[] = [
  { name: 'Research Assistant', does: 'Gathers + summarizes web research into briefs.', status: 'Working', last: 'Compiling a competitor analysis' },
  { name: 'Inbox Triager', does: 'Sorts, labels, and drafts replies to incoming email.', status: 'Idle', last: 'Last run 2h ago · 14 emails handled' },
  { name: 'Growth Operator', does: 'Runs experiments toward your growth goals.', status: 'Working', last: 'A/B testing the signup CTA' },
]

function AgentsPage() {
  useDocumentTitle('Agents')
  const [draft, setDraft] = useState('')
  const [agents, setAgents] = useState<Agent[]>(EXAMPLE_AGENTS)

  const submit = () => {
    const does = draft.trim()
    if (!does) return
    setAgents((a) => [{ name: 'New agent', does, status: 'Working', last: 'Just hired · planning its first run' }, ...a])
    setDraft('')
  }

  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col overflow-y-auto px-6 pb-12 sm:px-10">
      <header className="flex flex-wrap items-start justify-between gap-3 px-3 pb-4 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Agents</h1>
          <p className="mt-1 text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Autonomous coworkers you hand an outcome — they plan, act, and report back.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <UsersThree size={13} weight="bold" className="text-kumo-brand" />
          Preview · sample data
        </span>
      </header>

      {/* Interactive "hire an agent" composer */}
      <div className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
        <div className="flex items-center gap-1.5">
          <UsersThree size={15} weight="bold" className="text-kumo-brand" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-subtle">New agent</span>
        </div>
        <p className="mt-2 text-[14px] leading-[19px] tracking-[-0.1px] text-kumo-subtle">
          Describe a role and the outcomes it owns — Megabyte gives it the tools, memory, and
          permissions to work on its own, checking in when it needs you.
        </p>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') submit() }}
          rows={2}
          aria-label="Describe a role"
          placeholder="e.g. “Keep our docs in sync with the codebase, and ask before publishing”"
          className="mt-3 w-full resize-none rounded-xl border border-kumo-line bg-kumo-elevated px-3.5 py-3 text-[14px] leading-5 text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
        />
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={submit}
            disabled={!draft.trim()}
            className="press inline-flex min-h-[36px] cursor-pointer items-center rounded-lg bg-kumo-brand px-4 text-[13px] font-semibold text-kumo-inverse outline-none transition-colors hover:bg-kumo-brand-hover focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:cursor-default disabled:opacity-50"
          >
            Hire agent
          </button>
        </div>
      </div>

      {/* The roster */}
      <div className="mt-4 flex flex-col gap-2.5">
        {agents.map((a, i) => (
          <div key={`${a.name}-${i}`} className="rounded-xl border border-kumo-line bg-kumo-base px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 flex-1 truncate text-sm font-medium tracking-[-0.1px] text-kumo-default">{a.name}</p>
              <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-kumo-default">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${a.status === 'Working' ? 'bg-kumo-brand animate-pulse' : 'bg-kumo-inactive'}`} />
                {a.status}
              </span>
            </div>
            <p className="mt-1 text-[12px] leading-4 tracking-[-0.1px] text-kumo-subtle">{a.does}</p>
            <p className="mt-1 text-[11px] leading-[15px] font-medium tracking-[-0.1px] text-kumo-inactive">{a.last}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
