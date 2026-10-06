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
  { id: 's1', name: 'Summarize meeting notes', description: 'Condense a transcript into decisions + action items', category: 'writing', invocations: 1240, successRate: 97, agents: 6, lastUsed: '2h ago', enabled: true },
  { id: 's2', name: 'Draft customer email', description: 'Write an on-brand reply from a thread + CRM context', category: 'writing', invocations: 890, successRate: 94, agents: 8, lastUsed: '1h ago', enabled: true },
  { id: 's3', name: 'Competitor research', description: 'Decompose + synthesize a competitor teardown', category: 'research', invocations: 320, successRate: 88, agents: 3, lastUsed: '5h ago', enabled: true },
  { id: 's4', name: 'Qualify inbound lead', description: 'Score a form submission + enrich into a lead', category: 'sales', invocations: 560, successRate: 91, agents: 4, lastUsed: '30m ago', enabled: true },
  { id: 's5', name: 'Triage support ticket', description: 'Classify, prioritize + suggest a macro reply', category: 'support', invocations: 2100, successRate: 96, agents: 5, lastUsed: 'just now', enabled: true },
  { id: 's6', name: 'Generate SEO metadata', description: 'Title, description + JSON-LD for a page', category: 'writing', invocations: 430, successRate: 99, agents: 2, lastUsed: '3h ago', enabled: true },
  { id: 's7', name: 'Reconcile invoice', description: 'Match an invoice against PO + flag discrepancies', category: 'ops', invocations: 180, successRate: 85, agents: 2, lastUsed: '1d ago', enabled: false },
  { id: 's8', name: 'Enrich company profile', description: 'Fill firmographics from public sources', category: 'sales', invocations: 740, successRate: 92, agents: 4, lastUsed: '4h ago', enabled: true },
]
