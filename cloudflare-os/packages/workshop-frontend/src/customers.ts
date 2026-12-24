import type { DataTableColumn } from './components/DataTable'

/**
 * Customers / People — the pure data + derivation layer behind the /customers demo surface
 * (ULTIMATE-REQUIREMENTS §42: a Person/Company list + a unified visit/form/chat/appointment timeline
 * + a conversion funnel — the hub of the Autonomous Business OS, where Inbox/Booking later link).
 *
 * DEMO-LEVEL + HONEST: the people, timelines, and funnel counts here are clearly-labeled SAMPLE data
 * (the "Preview · sample data" chip on the route) shaped like a real CRM so the surface shows the
 * Notion-like grid + per-customer timeline + funnel today. The live bridge (real D1 people +
 * aggregated events) lands in a later slice; keeping this logic pure lets the derivation (funnel math,
 * stage counts, stats, columns, formatting, search) be unit-proven without a browser or a live DB
 * (per the "pure-logic unit test beats mutable-account verify" lesson).
 */

export type Stage = 'lead' | 'qualified' | 'active' | 'churned'

/** A unified-timeline event kind — the channels a customer touches, mirroring the Activity vocabulary. */
export type TimelineKind = 'visit' | 'form' | 'chat' | 'appointment' | 'email' | 'payment'

export type TimelineEvent = {
  id: string
  kind: TimelineKind
  title: string
  detail?: string
  time: string
}

export type Customer = {
  id: string
  name: string
  company: string
  stage: Stage
  /** Monthly recurring value in whole dollars (0 for non-paying stages). */
  value: number
  /** Last-touch epoch seconds (→ the "Last touch" column). */
  lastTouch: number
  email: string
  location: string
  timeline: TimelineEvent[]
}

/** Pipeline stages in funnel order, with a neutral-text + colored-dot treatment (AA-safe per the a11y lesson). */
export const STAGES: { key: Stage; label: string; dot: string }[] = [
  { key: 'lead', label: 'Lead', dot: 'bg-kumo-inactive' },
  { key: 'qualified', label: 'Qualified', dot: 'bg-kumo-brand' },
  { key: 'active', label: 'Active', dot: 'bg-kumo-success' },
  { key: 'churned', label: 'Churned', dot: 'bg-kumo-danger' },
]

/** Timeline-event display metadata (icon is mapped in the route; dot keeps the feed on-brand). */
export const TIMELINE_KIND: Record<TimelineKind, { label: string; dot: string }> = {
  visit: { label: 'Visited site', dot: 'bg-kumo-inactive' },
  form: { label: 'Submitted form', dot: 'bg-kumo-brand' },
  chat: { label: 'Chat', dot: 'bg-kumo-brand' },
  appointment: { label: 'Appointment', dot: 'bg-kumo-success' },
  email: { label: 'Email', dot: 'bg-kumo-inactive' },
  payment: { label: 'Payment', dot: 'bg-kumo-success' },
}

/**
 * Top-of-funnel sample counts. `visitors` matches the /analytics sample (12,840) so the two surfaces
 * tell ONE coherent story. Qualified/Customers are realistic conversions, not the 8-row list below
 * (that's a sample of notable customers, not the whole base).
 */
export const FUNNEL_COUNTS = { visitors: 12840, leads: 1420, qualified: 320, customers: 96 }

export type FunnelStage = {
  label: string
  count: number
  /** Share of the top (Visitors) stage, 0-100 — the honest funnel width. */
  percentOfTop: number
  /** Conversion from the stage directly above, 0-100 (top stage = 100). */
  percentOfPrev: number
}

/** Build the 4-stage funnel with both percent framings. Counts are expected non-increasing top→bottom. */
export function buildFunnel(counts: typeof FUNNEL_COUNTS): FunnelStage[] {
  const ordered = [
    { label: 'Visitors', count: counts.visitors },
    { label: 'Leads', count: counts.leads },
    { label: 'Qualified', count: counts.qualified },
    { label: 'Customers', count: counts.customers },
  ]
  const top = ordered[0].count || 1
  return ordered.map((s, i) => {
    const prev = i === 0 ? s.count : ordered[i - 1].count
    return {
      label: s.label,
      count: s.count,
      percentOfTop: Math.round((s.count / top) * 100),
      percentOfPrev: prev > 0 ? Math.round((s.count / prev) * 100) : 0,
    }
  })
}

/** Count customers in each stage (partitions the list — sums to the total). */
export function countByStage(customers: Customer[]): Record<Stage, number> {
  const counts: Record<Stage, number> = { lead: 0, qualified: 0, active: 0, churned: 0 }
  for (const c of customers) counts[c.stage] += 1
  return counts
}

/** Headline stats for the stat strip. */
export function customerStats(customers: Customer[]): { shown: number; activeCount: number; activeMrr: number } {
  const active = customers.filter((c) => c.stage === 'active')
  return {
    shown: customers.length,
    activeCount: active.length,
    activeMrr: active.reduce((sum, c) => sum + c.value, 0),
  }
}

/** Whole-dollar USD with thousands separators. */
export function formatMoney(n: number): string {
  return '$' + Math.round(n).toLocaleString('en-US')
}

/** Epoch-seconds → ISO yyyy-mm-dd (for the Last-touch column). */
export function formatDate(epoch: number): string {
  return new Date(epoch * 1000).toISOString().slice(0, 10)
}

/** Join the fields DataTable search should span (name, company, stage, email). */
export function searchText(c: Customer): string {
  return `${c.name} ${c.company} ${c.stage} ${c.email}`
}

const stageRank = (s: Stage) => STAGES.findIndex((x) => x.key === s)
const stageLabel = (s: Stage) => STAGES.find((x) => x.key === s)?.label ?? s

/** DataTable columns for the people grid — value right-aligned + value-sorted; dates numeric-sorted. */
export function buildColumns(): DataTableColumn<Customer>[] {
  return [
    { key: 'name', header: 'name', cell: (c) => c.name, align: 'left', sortLabel: 'name', sort: (a, b) => a.name.localeCompare(b.name) },
    { key: 'company', header: 'company', cell: (c) => c.company, align: 'left', sortLabel: 'company', sort: (a, b) => a.company.localeCompare(b.company) },
    { key: 'stage', header: 'stage', cell: (c) => stageLabel(c.stage), align: 'left', sortLabel: 'stage', sort: (a, b) => stageRank(a.stage) - stageRank(b.stage) },
    { key: 'value', header: 'mrr', cell: (c) => formatMoney(c.value), align: 'right', sortLabel: 'MRR', sort: (a, b) => a.value - b.value },
    { key: 'lastTouch', header: 'last touch', cell: (c) => formatDate(c.lastTouch), align: 'right', sortLabel: 'last touch', sort: (a, b) => a.lastTouch - b.lastTouch },
  ]
}

/** Sample CRM — eight notable customers with a unified cross-channel timeline each. */
export const SAMPLE_CUSTOMERS: Customer[] = [
  {
    id: 'cus_8f2a', name: 'Sarah Chen', company: 'Northwind Labs', stage: 'active', value: 490,
    lastTouch: 1791586800, email: 'sarah@northwind.io', location: 'San Francisco, US',
    timeline: [
      { id: 't1', kind: 'payment', title: 'Paid $490 — Pro plan renewal', detail: 'Square · saved card', time: '2h ago' },
      { id: 't2', kind: 'chat', title: 'Asked about the team-seats add-on', detail: 'Routed to the Sales agent, resolved', time: 'Yesterday' },
      { id: 't3', kind: 'appointment', title: 'Onboarding call completed', detail: '30 min · Cal.com', time: '6 days ago' },
      { id: 't4', kind: 'form', title: 'Requested a demo', detail: 'From the /pricing page', time: '3 weeks ago' },
      { id: 't5', kind: 'visit', title: 'First visit — landing page', detail: 'google.com · desktop', time: '4 weeks ago' },
    ],
  },
  {
    id: 'cus_1c7e', name: 'Marcus Reid', company: 'Atlas Freight', stage: 'active', value: 1200,
    lastTouch: 1791500400, email: 'm.reid@atlasfreight.com', location: 'Chicago, US',
    timeline: [
      { id: 't1', kind: 'payment', title: 'Paid $1,200 — Scale plan', detail: 'Square · ACH', time: '1 day ago' },
      { id: 't2', kind: 'email', title: 'Sent the Q3 usage report', detail: 'Opened · clicked the upgrade CTA', time: '5 days ago' },
      { id: 't3', kind: 'appointment', title: 'Quarterly business review', detail: '45 min · expansion discussed', time: '2 weeks ago' },
      { id: 't4', kind: 'chat', title: 'Reported a billing question', detail: 'Resolved by the Billing agent', time: '3 weeks ago' },
    ],
  },
  {
    id: 'cus_44b1', name: 'Priya Nair', company: 'Verda Health', stage: 'qualified', value: 0,
    lastTouch: 1791414000, email: 'priya.nair@verdahealth.org', location: 'Toronto, CA',
    timeline: [
      { id: 't1', kind: 'appointment', title: 'Discovery call booked', detail: 'Tomorrow 2pm · AI-qualified as a strong fit', time: '3h ago' },
      { id: 't2', kind: 'chat', title: 'Asked about HIPAA + data residency', detail: 'Answered, flagged for Sales follow-up', time: 'Yesterday' },
      { id: 't3', kind: 'form', title: 'Downloaded the security whitepaper', detail: 'From /resources', time: '4 days ago' },
      { id: 't4', kind: 'visit', title: 'Visited /security twice', detail: 'direct · desktop', time: '5 days ago' },
    ],
  },
  {
    id: 'cus_9ad0', name: 'Tom Okafor', company: 'BrightPath', stage: 'active', value: 290,
    lastTouch: 1791327600, email: 'tom@brightpath.co', location: 'Austin, US',
    timeline: [
      { id: 't1', kind: 'payment', title: 'Paid $290 — Pro plan', detail: 'Square · saved card', time: '2 days ago' },
      { id: 't2', kind: 'chat', title: 'Praised the new dashboard', detail: 'NPS 9 · asked to be a reference', time: '1 week ago' },
      { id: 't3', kind: 'appointment', title: 'Onboarding call', detail: '30 min · activated 3 gadgets', time: '2 weeks ago' },
    ],
  },
  {
    id: 'cus_2f55', name: 'Lena Fischer', company: 'Nordic Supply', stage: 'churned', value: 0,
    lastTouch: 1790636400, email: 'lena@nordicsupply.se', location: 'Stockholm, SE',
    timeline: [
      { id: 't1', kind: 'email', title: 'Win-back offer sent', detail: '20% off for 3 months · no reply yet', time: '1 week ago' },
      { id: 't2', kind: 'chat', title: 'Cancellation — switching tools', detail: 'Cited missing CSV export (now shipped)', time: '3 weeks ago' },
      { id: 't3', kind: 'payment', title: 'Final charge $390', detail: 'Square · last active month', time: '6 weeks ago' },
    ],
  },
  {
    id: 'cus_7e30', name: 'Diego Santos', company: 'Cumbre Media', stage: 'lead', value: 0,
    lastTouch: 1791241200, email: 'diego@cumbre.mx', location: 'Mexico City, MX',
    timeline: [
      { id: 't1', kind: 'form', title: 'Newsletter signup', detail: 'From the blog post on edge AI', time: '1 day ago' },
      { id: 't2', kind: 'visit', title: 'Read 3 blog posts', detail: 'twitter.com · mobile', time: '1 day ago' },
    ],
  },
  {
    id: 'cus_a1b2', name: 'Aisha Rahman', company: 'Meridian Legal', stage: 'active', value: 790,
    lastTouch: 1791550800, email: 'a.rahman@meridianlegal.com', location: 'London, GB',
    timeline: [
      { id: 't1', kind: 'payment', title: 'Paid $790 — Scale plan', detail: 'Square · invoice', time: '12h ago' },
      { id: 't2', kind: 'appointment', title: 'Security review call', detail: '60 min · approved for rollout', time: '1 week ago' },
      { id: 't3', kind: 'email', title: 'Sent the signed order form', detail: 'Countersigned · deal closed', time: '2 weeks ago' },
      { id: 't4', kind: 'form', title: 'Requested enterprise pricing', detail: 'From /enterprise', time: '4 weeks ago' },
    ],
  },
  {
    id: 'cus_c3d4', name: 'Jack Turner', company: 'Pinewood Co', stage: 'qualified', value: 0,
    lastTouch: 1791154800, email: 'jack@pinewood.co', location: 'Melbourne, AU',
    timeline: [
      { id: 't1', kind: 'chat', title: 'Trial extended by 7 days', detail: 'Needs more time to evaluate', time: '2 days ago' },
      { id: 't2', kind: 'appointment', title: 'Technical deep-dive', detail: '45 min · reviewed the API', time: '1 week ago' },
      { id: 't3', kind: 'form', title: 'Started a free trial', detail: 'From a Product Hunt referral', time: '2 weeks ago' },
    ],
  },
]
