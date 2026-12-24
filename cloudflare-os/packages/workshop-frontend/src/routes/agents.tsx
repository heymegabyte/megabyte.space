import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { ShieldCheck, UsersThree, Wrench } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { ATTENTION_ORDER, WORKSPACE_ATTENTION_LIMIT, type AttentionState } from '../agent-governance'

/**
 * Agents — autonomous coworkers you hand an OUTCOME; they plan, act, and report back (Glean / Copilot
 * Studio "agents as coworkers"). Governed by the ABSORBED gatekeeper-localhost attention + tool-call
 * model (lucataco/cloudflare-bot, Apache-2.0 — see ../agent-governance.ts): the roster is the faithful
 * 5-state attention projection (Working/Waiting/Blocked/Idle/Done, attention-first), and the Tool-call
 * audit is APPEND-ONLY PRE-DISPATCH evidence (tool NAME only — never args/outputs/credentials; being
 * listed is not evidence the tool ran). Honest PREVIEW: sample data in local state; live agents land
 * once the agent-vs-gadget data model (WS-N2) is decided.
 */
export const Route = createFileRoute('/agents')({
  component: AgentsPage,
})

type Agent = { name: string; does: string; state: AttentionState; reason: string }
type AuditRow = { id: string; seq: number; agent: string; model: string; tools: string[]; when: string }

const STATE_META: Record<AttentionState, { label: string; dot: string; dim: boolean }> = {
  working: { label: 'Working', dot: 'bg-kumo-brand animate-pulse motion-reduce:animate-none', dim: false },
  waiting: { label: 'Waiting', dot: 'bg-amber-400', dim: false },
  blocked: { label: 'Blocked', dot: 'bg-rose-400', dim: false },
  idle: { label: 'Idle', dot: 'bg-kumo-inactive', dim: true },
  done: { label: 'Done', dot: 'bg-emerald-400', dim: true },
}

const EXAMPLE_AGENTS: Agent[] = [
  { name: 'Research Assistant', does: 'Gathers + summarizes web research into briefs.', state: 'working', reason: 'Compiling a competitor analysis' },
  { name: 'Inbox Triager', does: 'Sorts, labels, and drafts replies to incoming email.', state: 'waiting', reason: 'Waiting on your approval to send 3 drafts' },
  { name: 'Growth Operator', does: 'Runs experiments toward your growth goals.', state: 'blocked', reason: 'Blocked — needs a Stripe key to launch the test' },
  { name: 'Docs Keeper', does: 'Keeps docs in sync with the codebase.', state: 'idle', reason: 'Last run 2h ago · 14 files updated' },
  { name: 'Release Notary', does: 'Drafts release notes from merged PRs.', state: 'done', reason: 'Shipped v1.4 notes · 6m ago' },
]

const SAMPLE_AUDIT: AuditRow[] = [
  { id: 'tc-9', seq: 9, agent: 'Research Assistant', model: 'llama-3.3-70b', tools: ['web.search', 'web.fetch'], when: '40s ago' },
  { id: 'tc-8', seq: 8, agent: 'Inbox Triager', model: 'llama-3.3-70b', tools: ['email.listThreads'], when: '3m ago' },
  { id: 'tc-7', seq: 7, agent: 'Growth Operator', model: 'gpt-4o', tools: ['experiments.create', 'stripe.price.read'], when: '12m ago' },
  { id: 'tc-6', seq: 6, agent: 'Docs Keeper', model: 'llama-3.3-70b', tools: ['repo.diff', 'fs.write'], when: '2h ago' },
]

function AgentsPage() {
  useDocumentTitle('Agents')
  const [draft, setDraft] = useState('')
  const [agents, setAgents] = useState<Agent[]>(EXAMPLE_AGENTS)

  const submit = () => {
    const does = draft.trim()
    if (!does) return
    setAgents((a) => [{ name: 'New agent', does, state: 'working', reason: 'Just hired · planning its first run' }, ...a])
    setDraft('')
  }

  const roster = [...agents].sort((a, b) => ATTENTION_ORDER.indexOf(a.state) - ATTENTION_ORDER.indexOf(b.state))
  const needAttention = agents.filter((a) => a.state === 'blocked' || a.state === 'waiting').length

  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col overflow-y-auto px-6 pb-12 sm:px-10">
      <header className="flex flex-wrap items-start justify-between gap-3 px-3 pb-4 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Agents</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Autonomous coworkers you hand an outcome — they plan, act, and report back. Every agent's
            attention state + the tools it calls are governed + auditable.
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

      {/* The roster — faithful 5-state attention projection, attention-first */}
      <div className="mt-5 flex items-center justify-between px-3 pb-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-kumo-inactive">
          Roster · {agents.length}/{WORKSPACE_ATTENTION_LIMIT}
        </p>
        {needAttention > 0 && (
          /* amber as TEXT fails AA on the light palette (1.67:1) — carry the warning in a graphical
             dot + use a theme-safe text token, so meaning isn't color-alone either. */
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-kumo-subtle">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden />
            {needAttention} need{needAttention === 1 ? 's' : ''} attention
          </span>
        )}
      </div>
      <div className="flex flex-col gap-2.5">
        {roster.map((a, i) => {
          const meta = STATE_META[a.state]
          return (
            <div key={`${a.name}-${i}`} className="rounded-xl border border-kumo-line bg-kumo-base px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <p className={`min-w-0 flex-1 truncate text-sm font-medium tracking-[-0.1px] ${meta.dim ? 'text-kumo-subtle' : 'text-kumo-default'}`}>{a.name}</p>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-kumo-default">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                  {meta.label}
                </span>
              </div>
              <p className="mt-1 text-[12px] leading-4 tracking-[-0.1px] text-kumo-subtle">{a.does}</p>
              <p className="mt-1 text-[11px] leading-[15px] font-medium tracking-[-0.1px] text-kumo-inactive">{a.reason}</p>
            </div>
          )
        })}
      </div>

      {/* Tool-call audit — append-only PRE-DISPATCH evidence (absorbed model) */}
      <div className="mt-6">
        <div className="flex items-center gap-1.5 px-3 pb-1">
          <ShieldCheck size={13} weight="bold" className="text-kumo-brand" />
          <p className="text-[11px] font-semibold uppercase tracking-wider text-kumo-inactive">Tool-call audit</p>
        </div>
        <p className="px-3 pb-2 text-[11px] leading-4 text-kumo-inactive">
          Pre-dispatch evidence — the tool NAME only. Arguments, outputs, prompts, and credentials are
          never recorded, and a listed call is not proof it ran or succeeded.
        </p>
        <ul className="flex flex-col gap-1.5" aria-label="Tool-call audit records">
          {SAMPLE_AUDIT.map((r) => (
            <li key={r.id} className="flex items-center gap-3 rounded-xl border border-kumo-line bg-kumo-base px-3.5 py-2.5">
              <span className="shrink-0 font-mono text-[10px] tabular-nums text-kumo-inactive">#{r.seq}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-medium tracking-[-0.1px] text-kumo-default">{r.agent}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-1">
                  {r.tools.map((t) => (
                    <span key={t} className="inline-flex items-center gap-1 rounded-md border border-kumo-line bg-kumo-elevated px-1.5 py-0.5 font-mono text-[10px] text-kumo-subtle">
                      <Wrench size={9} weight="bold" className="text-kumo-inactive" />{t}
                    </span>
                  ))}
                </p>
              </div>
              <span className="shrink-0 text-right">
                <span className="block font-mono text-[10px] text-kumo-inactive">{r.model}</span>
                <span className="block text-[10px] text-kumo-inactive">{r.when}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
