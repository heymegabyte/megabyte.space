import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowClockwise, Check, SealCheck, Warning, X } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  CATEGORY_LABEL,
  SAMPLE_AUDITS,
  STATUS_META,
  TIER_DOT,
  type AuditCategory,
  type FindingStatus,
  findingCounts,
  overallScore,
  scoreTier,
} from '../audit'

/**
 * Audit — the quality gate for everything Megabyte ships (PROJECTSITES-ABSORPTION "site audit
 * report"). Each site/gadget is scored for Accessibility · SEO · Performance · Best-practices
 * (Lighthouse-class) with actionable findings, so nothing ships broken. Clicking a target opens its
 * breakdown — the signature; "Re-run audit" kicks a fresh pass.
 *
 * DEMO-LEVEL + HONEST: audits are clearly-labeled SAMPLE data; re-run resolves locally. The live
 * bridge (real axe-core + Lighthouse + meta/JSON-LD in a sandbox) is a later slice. Derived logic
 * (overall score, tiers, counts) is unit-proven in audit.test.ts.
 */
export const Route = createFileRoute('/audit')({
  component: AuditPage,
})

const STATUS_ICON: Record<FindingStatus, typeof Check> = { pass: Check, warn: Warning, fail: X }
const CATEGORIES: AuditCategory[] = ['a11y', 'seo', 'performance', 'best']

function AuditPage() {
  useDocumentTitle('Audit')
  const [selectedId, setSelectedId] = useState(SAMPLE_AUDITS[0].id)
  const selected = useMemo(() => SAMPLE_AUDITS.find((a) => a.id === selectedId) ?? SAMPLE_AUDITS[0], [selectedId])
  const [rerun, setRerun] = useState<Record<string, true>>({})

  const counts = findingCounts(selected)
  const overall = overallScore(selected)

  const avgScore = Math.round(SAMPLE_AUDITS.reduce((n, a) => n + overallScore(a), 0) / SAMPLE_AUDITS.length)
  const openIssues = SAMPLE_AUDITS.reduce((n, a) => { const c = findingCounts(a); return n + c.warn + c.fail }, 0)
  const headline: { label: string; value: string }[] = [
    { label: 'Audited', value: String(SAMPLE_AUDITS.length) },
    { label: 'Avg score', value: String(avgScore) },
    { label: 'Open issues', value: String(openIssues) },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Audit"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Audit</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Accessibility, SEO, performance and best-practices on everything you ship — so nothing goes out broken.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <SealCheck size={13} weight="bold" className="text-kumo-brand" />
          Preview · sample data
        </span>
      </header>

      {/* Stat strip */}
      <ul className="grid grid-cols-3 gap-3">
        {headline.map((s) => (
          <li key={s.label} className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <p className="text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">{s.label}</p>
            <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.6px] text-kumo-strong">{s.value}</p>
          </li>
        ))}
      </ul>

      <div className="mt-5 grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Targets list */}
        <section aria-label="Audited targets" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
          <ul>
            {SAMPLE_AUDITS.map((a) => {
              const score = overallScore(a)
              const active = a.id === selected.id
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(a.id)}
                    aria-pressed={active}
                    aria-label={`Audit: ${a.name}`}
                    className={`flex w-full items-center gap-3 border-b border-kumo-line/70 px-4 py-3 text-left outline-none transition-colors last:border-b-0 focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                      active ? 'bg-kumo-fill' : 'hover:bg-kumo-fill/60'
                    }`}
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-kumo-fill text-[13px] font-semibold tabular-nums text-kumo-strong">
                      {score}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium tracking-[-0.1px] text-kumo-default">{a.name}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-kumo-inactive">
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${TIER_DOT[scoreTier(score)]}`} />
                        <span className="uppercase tracking-wide">{a.type}</span> · {a.audited}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Selected target detail */}
        <aside aria-label={`Audit: ${selected.name}`} className="flex min-w-0 flex-col gap-4 rounded-2xl border border-kumo-line bg-kumo-base p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold tracking-[-0.2px] text-kumo-strong">{selected.name}</h2>
              <p className="mt-0.5 truncate text-[12px] text-kumo-subtle">{selected.url}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-kumo-default">
                <span className={`h-2 w-2 shrink-0 rounded-full ${TIER_DOT[scoreTier(overall)]}`} />
                {overall} overall
              </span>
              {rerun[selected.id] ? (
                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-kumo-subtle">
                  <ArrowClockwise size={13} weight="bold" className="animate-spin text-kumo-brand" />
                  Re-running…
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setRerun((r) => ({ ...r, [selected.id]: true }))}
                  className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
                >
                  <ArrowClockwise size={13} weight="bold" />
                  Re-run audit
                </button>
              )}
            </div>
          </div>

          {/* Category scores */}
          <ul className="flex flex-col gap-2.5 border-t border-kumo-line pt-3">
            {CATEGORIES.map((c) => {
              const s = selected.scores[c]
              return (
                <li key={c} className="flex items-center gap-3">
                  <span className="w-28 shrink-0 text-[12px] font-medium text-kumo-default">{CATEGORY_LABEL[c]}</span>
                  <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-kumo-tint">
                    <div className="h-full rounded-full bg-kumo-brand" style={{ width: `${s}%` }} />
                  </div>
                  <span className="inline-flex w-12 shrink-0 items-center justify-end gap-1.5 text-[12px] font-medium tabular-nums text-kumo-default">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${TIER_DOT[scoreTier(s)]}`} />
                    {s}
                  </span>
                </li>
              )
            })}
          </ul>

          {/* Findings */}
          <div>
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-kumo-subtle">
              Findings
              <span className="font-medium text-kumo-inactive">{counts.pass} pass · {counts.warn} warn · {counts.fail} fail</span>
            </p>
            <ul className="mt-2 flex flex-col gap-2">
              {selected.findings.map((f) => {
                const StatusIcon = STATUS_ICON[f.status]
                const meta = STATUS_META[f.status]
                return (
                  <li key={f.id} className="flex gap-2.5 rounded-xl border border-kumo-line px-3.5 py-2.5">
                    <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${meta.dot}`}>
                      <StatusIcon size={11} weight="bold" className="text-kumo-inverse" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-[13px] font-medium tracking-[-0.1px] text-kumo-default">{f.title}</span>
                        <span className="rounded bg-kumo-tint px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-kumo-subtle">{CATEGORY_LABEL[f.category]}</span>
                      </span>
                      <span className="mt-0.5 block text-[12px] leading-4 text-kumo-subtle">{f.detail}</span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
