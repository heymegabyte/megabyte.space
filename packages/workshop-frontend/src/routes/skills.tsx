import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowRight, CaretDown, GraduationCap, MagnifyingGlass, UsersThree, Wrench } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import {
  CATEGORIES,
  CATEGORY_META,
  OUTCOME_META,
  SAMPLE_SKILLS,
  type AgentSkill,
  type SkillCategory,
  applyToggle,
  avgSuccessRate,
  categoryCounts,
  enabledCount,
  filterSkills,
  fmtCount,
  invocationOutcomeCounts,
  totalInvocations,
} from '../skills'

/**
 * Agent Skills — the reusable-capability REGISTRY: named skills (playbooks) an agent applies, each with
 * usage analytics. A DISTINCT attribute in the agent object model (#29 "…model policy, SKILLS, knowledge,
 * …, TOOLS…" — skills ≠ tools ≠ knowledge) + "Agent Skills · Claude Code/OpenCode". DISTINCT from /tools
 * (the low-level built-in/connection/MCP tools agents CALL), /context (the "Context & Skills" authoring
 * library) and /mcp (the protocol servers). The signature interactions: a category filter + search narrow
 * the skills (pure filterSkills), and Enable/Disable toggles a skill (pure applyToggle). Cross-links Tools
 * + Agents.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE skills; the live binding (the real skill registry + invocation
 * metrics) is a later slice. Derived logic (counts, averages, toggle) is unit-proven in skills.test.ts.
 */
export const Route = createFileRoute('/skills')({
  component: SkillsPage,
})

function SkillsPage() {
  useDocumentTitle('Agent Skills')
  const navigate = useNavigate()
  const [category, setCategory] = useState<SkillCategory | 'all'>('all')
  const [query, setQuery] = useState('')
  const [toggledIds, setToggledIds] = useState<string[]>([])

  const base = useMemo(() => applyToggle(SAMPLE_SKILLS, toggledIds), [toggledIds])
  const counts = useMemo(() => categoryCounts(base), [base])
  const visible = useMemo(() => filterSkills(base, category, query), [base, category, query])
  const filtered = category !== 'all' || query.trim() !== ''

  function toggle(id: string) {
    setToggledIds((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]))
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Skills', value: String(base.length) },
    { label: 'Enabled', value: String(enabledCount(base)), dot: enabledCount(base) > 0 ? 'bg-kumo-success' : undefined },
    { label: 'Invocations', value: fmtCount(totalInvocations(base)) },
    { label: 'Avg success', value: `${avgSuccessRate(base)}%` },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Agent Skills"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Agent Skills</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Reusable, named capabilities your agents apply — each a playbook higher-level than a tool, with its own invocation count and success rate.
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/tools' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Wrench size={13} weight="bold" className="text-kumo-brand" />
            Tools
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: '/agents' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <UsersThree size={13} weight="bold" className="text-kumo-brand" />
            Agents
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <GraduationCap size={13} weight="bold" className="text-kumo-brand" />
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

      {/* Controls: category filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by category">
          <FilterPill label="All" count={base.length} active={category === 'all'} onClick={() => setCategory('all')} />
          {CATEGORIES.map((c) => (
            <FilterPill key={c} label={CATEGORY_META[c].label} count={counts[c]} dot={CATEGORY_META[c].dot} active={category === c} onClick={() => setCategory(c)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search skills…"
            aria-label="Search skills"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      {/* Skill list */}
      <section aria-label="Agent skills" className="mt-4 flex flex-col gap-3">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-6 py-16 text-center">
            <GraduationCap size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No skills match these filters.</p>
            <button type="button" onClick={() => { setCategory('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          visible.map((s) => <SkillCard key={s.id} skill={s} onToggle={toggle} />)
        )}
      </section>

      <p className="mt-4 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {base.length} · <button type="button" onClick={() => { setCategory('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{base.length} skills · {enabledCount(base)} enabled · {fmtCount(totalInvocations(base))} invocations · {avgSuccessRate(base)}% avg success.</>
        )}
      </p>
    </div>
  )
}

function SkillCard({ skill, onToggle }: { skill: AgentSkill; onToggle: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const cat = CATEGORY_META[skill.category]
  const invCounts = invocationOutcomeCounts(skill.recentInvocations)
  const invSummary = [
    invCounts.success ? `${invCounts.success} success` : '',
    invCounts.failed ? `${invCounts.failed} failed` : '',
    invCounts.running ? `${invCounts.running} running` : '',
  ]
    .filter(Boolean)
    .join(' · ')
  const panelId = `skill-detail-${skill.id}`
  return (
    <article className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
      <div className="flex items-start gap-2">
        {/* Expand trigger — accessible name = the skill name (no aria-label masking) */}
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          aria-controls={panelId}
          className="press -m-1 flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg p-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring"
        >
          <span className={`h-2 w-2 shrink-0 rounded-full ${cat.dot}`} />
          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-kumo-strong">{skill.name}</span>
          <CaretDown
            size={13}
            weight="bold"
            aria-hidden
            className={`shrink-0 text-kumo-inactive transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
        <button
          type="button"
          onClick={() => onToggle(skill.id)}
          className="press inline-flex shrink-0 cursor-pointer items-center rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
        >
          {skill.enabled ? 'Disable' : 'Enable'}
        </button>
      </div>
      <p className="mt-1.5 text-[12px] leading-[17px] text-kumo-subtle">{skill.description}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className="inline-flex items-center gap-1 rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">
          <span className={`h-1.5 w-1.5 rounded-full ${cat.dot}`} />
          {cat.label}
        </span>
        <span className="tabular-nums text-[11px] text-kumo-inactive">
          {skill.agents} agents · {fmtCount(skill.invocations)} runs · {skill.successRate}% success · {skill.lastUsed}{skill.enabled ? '' : ' · disabled'}
        </span>
      </div>

      {expanded && (
        <div id={panelId} className="mt-3 flex flex-col gap-3 border-t border-kumo-line pt-3">
          {/* Definition / playbook — what the skill instructs the agent to do */}
          <div>
            <p className="text-[11px] font-medium text-kumo-subtle">Definition</p>
            <p className="mt-1.5 rounded-lg bg-kumo-tint px-2.5 py-2 text-[12px] leading-[17px] text-kumo-default">{skill.definition}</p>
          </div>
          {/* Recent invocations — graphical outcome DOT; agent + time in neutral text (AA both themes) */}
          <div>
            <p className="text-[11px] font-medium text-kumo-subtle">
              Recent invocations <span className="tabular-nums text-kumo-inactive">· {skill.recentInvocations.length}</span>
              {invSummary && <span className="text-kumo-inactive"> · {invSummary}</span>}
            </p>
            <ul className="mt-1.5 flex flex-col gap-1">
              {skill.recentInvocations.map((inv, i) => (
                <li key={i} className="flex items-center gap-1.5 text-[11px] text-kumo-default">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${OUTCOME_META[inv.outcome].dot}`} title={OUTCOME_META[inv.outcome].label} />
                  <span className="min-w-0 flex-1 truncate">{inv.agent}</span>
                  <span className="shrink-0 text-kumo-subtle">{OUTCOME_META[inv.outcome].label}</span>
                  <span className="shrink-0 tabular-nums text-kumo-inactive">{inv.startedAgo}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </article>
  )
}
