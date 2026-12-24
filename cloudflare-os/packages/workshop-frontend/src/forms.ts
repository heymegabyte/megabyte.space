/**
 * Forms data model + pure helpers (lead capture — PROJECTSITES-ABSORPTION § Data & Tables, P1). Forms
 * are the ENTRY of the business-ops funnel: a submission becomes a scored lead, becomes a /customers
 * person, who converses in /inbox and books in /booking. The route (routes/forms.tsx) is a thin view
 * over this; the derived logic (lead tiers, stats) is pure + unit-proven in forms.test.ts.
 *
 * DEMO-LEVEL: SAMPLE forms + submissions; the live bridge (real form ingestion + spam scoring +
 * customer linkage) is a later, prod-data slice.
 */

export type LeadTier = 'hot' | 'warm' | 'cold'

export const TIER_META: Record<LeadTier, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  hot: { label: 'Hot', dot: 'bg-kumo-success' },
  warm: { label: 'Warm', dot: 'bg-kumo-warning' },
  cold: { label: 'Cold', dot: 'bg-kumo-inactive' },
}

/** Lead score 0–100 → tier. ≥70 hot, ≥40 warm, else cold. Pure. */
export function leadTier(score: number): LeadTier {
  if (score >= 70) return 'hot'
  if (score >= 40) return 'warm'
  return 'cold'
}

export type FormSubmission = {
  id: string
  name: string
  email: string
  /** AI lead score 0–100. */
  score: number
  spam: boolean
  time: string
  /** A key answer shown in the row (e.g. the message, the company size). */
  detail: string
}

export type FormDef = {
  id: string
  name: string
  purpose: string
  /** Fields the form collects (for the field summary). */
  fields: string[]
  submissions: FormSubmission[]
}

/** Non-spam submissions only (what counts as a real lead). */
export function realSubmissions(form: FormDef): FormSubmission[] {
  return form.submissions.filter((s) => !s.spam)
}

export function formStats(forms: FormDef[]): {
  forms: number
  submissions: number
  hotLeads: number
  spamBlocked: number
} {
  let submissions = 0
  let hotLeads = 0
  let spamBlocked = 0
  for (const f of forms) {
    for (const s of f.submissions) {
      submissions++
      if (s.spam) spamBlocked++
      else if (leadTier(s.score) === 'hot') hotLeads++
    }
  }
  return { forms: forms.length, submissions, hotLeads, spamBlocked }
}

export const SAMPLE_FORMS: FormDef[] = [
  {
    id: 'f1', name: 'Demo request', purpose: 'Enterprise sales', fields: ['Name', 'Work email', 'Company', 'Team size', 'Use case'],
    submissions: [
      { id: 's1', name: 'Priya Nair', email: 'priya@northwind.studio', score: 88, spam: false, time: '6m ago', detail: 'Team size 25 · needs SSO + SLA' },
      { id: 's2', name: 'Tomás Rivera', email: 'tomas@riveralogistics.com', score: 72, spam: false, time: '1h ago', detail: 'Mid-market · evaluating 3 vendors' },
      { id: 's3', name: 'Dinesh K', email: 'dinesh@tempmail.xyz', score: 8, spam: true, time: '2h ago', detail: 'Flagged — disposable email + link spam' },
      { id: 's4', name: 'Aisha Khan', email: 'aisha@khanventures.com', score: 54, spam: false, time: '5h ago', detail: 'Exploring · small team' },
    ],
  },
  {
    id: 'f2', name: 'Contact us', purpose: 'General inbox', fields: ['Name', 'Email', 'Message'],
    submissions: [
      { id: 's5', name: 'Marcus Webb', email: 'marcus@webb.co', score: 61, spam: false, time: '21m ago', detail: 'Bug report — export button spins' },
      { id: 's6', name: 'Jordan Pryce', email: 'jordan@pryce.media', score: 45, spam: false, time: '3h ago', detail: 'Partnership inquiry' },
      { id: 's7', name: 'prize-winner', email: 'noreply@promo.click', score: 3, spam: true, time: '4h ago', detail: 'Flagged — known spam pattern' },
    ],
  },
  {
    id: 'f3', name: 'Newsletter', purpose: 'Growth list', fields: ['Email'],
    submissions: [
      { id: 's8', name: 'Dana Lee', email: 'dana@leedesign.com', score: 40, spam: false, time: '2h ago', detail: 'Subscribed from the blog' },
      { id: 's9', name: 'Sam Ortiz', email: 'sam@ortiz.dev', score: 35, spam: false, time: '1d ago', detail: 'Subscribed from the footer' },
    ],
  },
]
