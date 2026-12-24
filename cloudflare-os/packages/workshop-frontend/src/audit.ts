/**
 * Audit data model + pure helpers (the site/gadget quality audit — PROJECTSITES-ABSORPTION § Data &
 * Tables "site audit report"). Megabyte audits what it ships for Accessibility · SEO · Performance ·
 * Best practices (Lighthouse-class) and surfaces the findings so nothing ships broken. The route
 * (routes/audit.tsx) is a thin view over this; the derived logic (overall score, tiers, finding
 * counts) is pure + unit-proven in audit.test.ts.
 *
 * DEMO-LEVEL: SAMPLE audits; the live bridge (real axe-core + Lighthouse + meta/JSON-LD checks run in
 * a sandbox against the published gadget) is a later slice.
 */

export type AuditCategory = 'a11y' | 'seo' | 'performance' | 'best'

export const CATEGORY_LABEL: Record<AuditCategory, string> = {
  a11y: 'Accessibility',
  seo: 'SEO',
  performance: 'Performance',
  best: 'Best practices',
}

export type FindingStatus = 'pass' | 'warn' | 'fail'

export const STATUS_META: Record<FindingStatus, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  pass: { label: 'Pass', dot: 'bg-kumo-success' },
  warn: { label: 'Warn', dot: 'bg-kumo-warning' },
  fail: { label: 'Fail', dot: 'bg-kumo-danger' },
}

/** Score tier for the 0–100 category/overall scores (Lighthouse thresholds). */
export type ScoreTier = 'good' | 'ok' | 'poor'
export function scoreTier(score: number): ScoreTier {
  if (score >= 90) return 'good'
  if (score >= 50) return 'ok'
  return 'poor'
}
export const TIER_DOT: Record<ScoreTier, string> = {
  good: 'bg-kumo-success',
  ok: 'bg-kumo-warning',
  poor: 'bg-kumo-danger',
}

export type Finding = {
  id: string
  category: AuditCategory
  status: FindingStatus
  title: string
  detail: string
}

export type AuditTarget = {
  id: string
  name: string
  type: 'site' | 'gadget'
  url: string
  scores: Record<AuditCategory, number>
  audited: string
  findings: Finding[]
}

const CATEGORIES: AuditCategory[] = ['a11y', 'seo', 'performance', 'best']

/** Overall score = the rounded average of the four category scores. Pure. */
export function overallScore(t: AuditTarget): number {
  const sum = CATEGORIES.reduce((n, c) => n + t.scores[c], 0)
  return Math.round(sum / CATEGORIES.length)
}

/** Count findings by status (for the summary chips). */
export function findingCounts(t: AuditTarget): Record<FindingStatus, number> {
  const counts: Record<FindingStatus, number> = { pass: 0, warn: 0, fail: 0 }
  for (const f of t.findings) counts[f.status]++
  return counts
}

export const SAMPLE_AUDITS: AuditTarget[] = [
  {
    id: 'a1', name: 'Marketing Site', type: 'site', url: 'megabyte.space', audited: '2h ago',
    scores: { a11y: 100, seo: 96, performance: 72, best: 92 },
    findings: [
      { id: 'f1', category: 'a11y', status: 'pass', title: '0 axe violations across 6 breakpoints', detail: 'WCAG 2.2 AA clean on mobile → desktop.' },
      { id: 'f2', category: 'performance', status: 'warn', title: 'LCP 2.4s on slow 4G', detail: 'The hero waits on the main bundle — consider a lighter above-fold.' },
      { id: 'f3', category: 'seo', status: 'pass', title: 'Per-route metadata + JSON-LD present', detail: 'OG image, canonical, and Organization schema on every route.' },
      { id: 'f4', category: 'best', status: 'warn', title: '1 third-party script without SRI', detail: 'Add a subresource-integrity hash to the analytics tag.' },
    ],
  },
  {
    id: 'a2', name: 'Click Counter', type: 'gadget', url: 'click-counter.megabyte.space', audited: '1d ago',
    scores: { a11y: 88, seo: 60, performance: 95, best: 83 },
    findings: [
      { id: 'f5', category: 'a11y', status: 'fail', title: 'Button has no accessible name', detail: 'The counter button needs an aria-label for screen readers.' },
      { id: 'f6', category: 'seo', status: 'warn', title: 'Missing meta description', detail: 'Add a 120–160 char description for search snippets.' },
      { id: 'f7', category: 'performance', status: 'pass', title: 'LCP 0.9s · CLS 0.00', detail: 'Tiny payload, instant paint.' },
    ],
  },
  {
    id: 'a3', name: 'Pricing Page', type: 'site', url: 'megabyte.space/pricing', audited: '3d ago',
    scores: { a11y: 95, seo: 91, performance: 68, best: 100 },
    findings: [
      { id: 'f8', category: 'performance', status: 'fail', title: 'Unoptimized hero image (1.8 MB PNG)', detail: 'Serve an AVIF/WebP at the displayed size — ~90% smaller.' },
      { id: 'f9', category: 'a11y', status: 'warn', title: 'Low contrast on the "Save 20%" badge', detail: '3.9:1 — bump to ≥4.5:1 for AA.' },
      { id: 'f10', category: 'best', status: 'pass', title: 'HTTPS + HSTS + CSP all present', detail: 'Strict security headers on every response.' },
    ],
  },
]
