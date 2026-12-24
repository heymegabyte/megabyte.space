/**
 * Agent Skills data model + pure helpers (a NEW Resources panel). Skills are a first-class NORTH-STAR
 * primitive and a DISTINCT attribute in the agent object model (ULTIMATE-REQUIREMENTS #29 "Agent object
 * model: identity, role, goal, instructions, model policy, SKILLS, knowledge, memory scope, connections,
 * TOOLS, …" — note skills ≠ tools ≠ knowledge) + "MCP Apps · Agent Skills · Claude Code/OpenCode" +
 * "MCP/MCP-Apps/Agent-Skills capabilities portable". A skill is a reusable, named CAPABILITY/playbook an
 * agent applies (e.g. "Summarize meeting notes", "Qualify inbound lead") — higher-level than a tool.
 * DISTINCT from /tools (the low-level built-in/connection/MCP tools agents CALL), /context (the "Context &
 * Skills" AUTHORING library that lists skills shallowly) and /mcp (the protocol servers that EXPOSE tools):
 * this is the agent-skill REGISTRY with usage analytics — invocations, success rate, how many agents have
 * it. The route is a thin view; the derived logic (counts, filtering, averages, the toggle) is pure +
 * unit-proven in skills.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE skills ("Preview · sample data"); the live binding (the account's real skill
 * registry + invocation metrics) is a later slice.
 */

export type SkillCategory = 'research' | 'writing' | 'sales' | 'support' | 'ops'
export const CATEGORY_META: Record<SkillCategory, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  research: { label: 'Research', dot: 'bg-kumo-brand' },
  writing: { label: 'Writing', dot: 'bg-kumo-success' },
  sales: { label: 'Sales', dot: 'bg-kumo-warning' },
  support: { label: 'Support', dot: 'bg-kumo-inactive' },
  ops: { label: 'Ops', dot: 'bg-kumo-brand' },
}
export const CATEGORIES: SkillCategory[] = ['research', 'writing', 'sales', 'support', 'ops']

/** The outcome of a single skill invocation (revealed in the expand-row). */
export type InvocationOutcome = 'success' | 'failed' | 'running'
export const OUTCOME_META: Record<InvocationOutcome, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  success: { label: 'Success', dot: 'bg-kumo-success' },
  failed: { label: 'Failed', dot: 'bg-kumo-danger' },
  running: { label: 'Running', dot: 'bg-kumo-brand' },
}
export type SkillInvocation = { agent: string; outcome: InvocationOutcome; startedAgo: string }

export type AgentSkill = {
  id: string
  name: string
  description: string
  category: SkillCategory
  invocations: number // how many times it's been applied
  successRate: number // 0-100
  agents: number // how many agents have this skill
  lastUsed: string
  enabled: boolean
  definition: string // the skill's playbook/prompt — what it instructs the agent to do
  recentInvocations: SkillInvocation[] // recent runs, revealed in the expand-row
}

/** Count skills by category (per-category filter counts). Pure. */
export function categoryCounts(skills: AgentSkill[]): Record<SkillCategory, number> {
  const c: Record<SkillCategory, number> = { research: 0, writing: 0, sales: 0, support: 0, ops: 0 }
  for (const s of skills) c[s.category]++
  return c
}

/**
 * Filter by category ('all' = no category filter) + a free-text query (case-insensitive over name +
 * description). Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterSkills(skills: AgentSkill[], category: SkillCategory | 'all', query: string): AgentSkill[] {
  const q = query.trim().toLowerCase()
  return skills.filter((s) => {
    if (category !== 'all' && s.category !== category) return false
    if (!q) return true
    return `${s.name} ${s.description}`.toLowerCase().includes(q)
  })
}

/** Total invocations across all skills (stat strip). Pure. */
export function totalInvocations(skills: AgentSkill[]): number {
  return skills.reduce((sum, s) => sum + s.invocations, 0)
}

/** Mean success rate across skills, rounded (0 for an empty list). Pure. */
export function avgSuccessRate(skills: AgentSkill[]): number {
  if (skills.length === 0) return 0
  return Math.round(skills.reduce((sum, s) => sum + s.successRate, 0) / skills.length)
}

/** Count of currently-enabled skills (stat strip). Pure. */
export function enabledCount(skills: AgentSkill[]): number {
  return skills.filter((s) => s.enabled).length
}

/**
 * Tally a skill's recent invocations by outcome — powers the expand-row summary
 * ("3 success · 1 failed"). Zero-fills every outcome. Pure.
 */
export function invocationOutcomeCounts(invs: SkillInvocation[]): Record<InvocationOutcome, number> {
  const c: Record<InvocationOutcome, number> = { success: 0, failed: 0, running: 0 }
  for (const i of invs) c[i.outcome]++
  return c
}

/**
 * Apply an enable/disable toggle: every skill whose id is in `ids` flips its `enabled` flag. Pure — the
 * per-skill Enable/Disable button runs through this (mirrors /tools + /mcp toggles).
 */
export function applyToggle(skills: AgentSkill[], ids: string[]): AgentSkill[] {
  const flip = new Set(ids)
  return skills.map((s) => (flip.has(s.id) ? { ...s, enabled: !s.enabled } : s))
}

/** Compact count: 430 → "430" · 6_460 → "6.5k". Pure. */
export function fmtCount(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${n}`
}

export const SAMPLE_SKILLS: AgentSkill[] = [
  {
    id: 's1', name: 'Summarize meeting notes', description: 'Condense a transcript into decisions + action items', category: 'writing', invocations: 1240, successRate: 97, agents: 6, lastUsed: '2h ago', enabled: true,
    definition: 'Given a meeting transcript, extract the decisions made, the action items with an owner and a due date, and any open questions — output as three tight markdown sections, nothing else.',
    recentInvocations: [
      { agent: 'Notetaker', outcome: 'success', startedAgo: '2h ago' },
      { agent: 'Notetaker', outcome: 'success', startedAgo: 'yesterday' },
      { agent: 'Chief of Staff', outcome: 'success', startedAgo: '2d ago' },
    ],
  },
  {
    id: 's2', name: 'Draft customer email', description: 'Write an on-brand reply from a thread + CRM context', category: 'writing', invocations: 890, successRate: 94, agents: 8, lastUsed: '1h ago', enabled: true,
    definition: 'Draft an on-brand reply using the thread history and the contact’s CRM record; match tone to the segment, keep it under 150 words, and end with a single clear call to action.',
    recentInvocations: [
      { agent: 'Inbox Agent', outcome: 'success', startedAgo: '1h ago' },
      { agent: 'Inbox Agent', outcome: 'failed', startedAgo: '3h ago' },
      { agent: 'Sales Rep', outcome: 'success', startedAgo: '6h ago' },
    ],
  },
  {
    id: 's3', name: 'Competitor research', description: 'Decompose + synthesize a competitor teardown', category: 'research', invocations: 320, successRate: 88, agents: 3, lastUsed: '5h ago', enabled: true,
    definition: 'Decompose a competitor into positioning, pricing, feature gaps and go-to-market, fan out across parallel sources, then synthesize a ranked teardown with citations for every claim.',
    recentInvocations: [
      { agent: 'Analyst', outcome: 'success', startedAgo: '5h ago' },
      { agent: 'Analyst', outcome: 'running', startedAgo: 'just now' },
    ],
  },
  {
    id: 's4', name: 'Qualify inbound lead', description: 'Score a form submission + enrich into a lead', category: 'sales', invocations: 560, successRate: 91, agents: 4, lastUsed: '30m ago', enabled: true,
    definition: 'Score a form submission against the ICP, enrich it with firmographics, then route it to the right pipeline stage with a one-line rationale the rep can act on.',
    recentInvocations: [
      { agent: 'SDR Bot', outcome: 'success', startedAgo: '30m ago' },
      { agent: 'SDR Bot', outcome: 'success', startedAgo: '1h ago' },
      { agent: 'SDR Bot', outcome: 'failed', startedAgo: '2h ago' },
    ],
  },
  {
    id: 's5', name: 'Triage support ticket', description: 'Classify, prioritize + suggest a macro reply', category: 'support', invocations: 2100, successRate: 96, agents: 5, lastUsed: 'just now', enabled: true,
    definition: 'Classify an incoming ticket by topic and urgency, link similar past tickets, and propose a macro reply the human agent can send as-is or edit.',
    recentInvocations: [
      { agent: 'Support Agent', outcome: 'success', startedAgo: 'just now' },
      { agent: 'Support Agent', outcome: 'success', startedAgo: '10m ago' },
      { agent: 'Support Agent', outcome: 'success', startedAgo: '25m ago' },
    ],
  },
  {
    id: 's6', name: 'Generate SEO metadata', description: 'Title, description + JSON-LD for a page', category: 'writing', invocations: 430, successRate: 99, agents: 2, lastUsed: '3h ago', enabled: true,
    definition: 'For a page’s content, produce a sub-60-char title, a sub-155-char meta description, and accurate JSON-LD of the correct schema type — never pad a type that does not apply.',
    recentInvocations: [
      { agent: 'Content Agent', outcome: 'success', startedAgo: '3h ago' },
      { agent: 'Content Agent', outcome: 'success', startedAgo: '5h ago' },
    ],
  },
  {
    id: 's7', name: 'Reconcile invoice', description: 'Match an invoice against PO + flag discrepancies', category: 'ops', invocations: 180, successRate: 85, agents: 2, lastUsed: '1d ago', enabled: false,
    definition: 'Match an invoice line-by-line against its purchase order, flag any quantity or price discrepancy over tolerance, and draft a dispute note for anything unmatched.',
    recentInvocations: [
      { agent: 'Finance Agent', outcome: 'success', startedAgo: '1d ago' },
      { agent: 'Finance Agent', outcome: 'failed', startedAgo: '2d ago' },
    ],
  },
  {
    id: 's8', name: 'Enrich company profile', description: 'Fill firmographics from public sources', category: 'sales', invocations: 740, successRate: 92, agents: 4, lastUsed: '4h ago', enabled: true,
    definition: 'Fill a company’s firmographics (size, industry, tech stack, funding) from public sources, keeping each field cited and leaving unknowns explicitly blank rather than guessing.',
    recentInvocations: [
      { agent: 'Enrichment Agent', outcome: 'success', startedAgo: '4h ago' },
      { agent: 'Enrichment Agent', outcome: 'success', startedAgo: '7h ago' },
      { agent: 'Enrichment Agent', outcome: 'running', startedAgo: 'just now' },
    ],
  },
]
