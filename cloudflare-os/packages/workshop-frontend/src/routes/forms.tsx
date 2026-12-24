import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ClipboardText, ShieldWarning } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  SAMPLE_FORMS,
  TIER_META,
  formStats,
  leadTier,
} from '../forms'

/**
 * Forms — lead capture (PROJECTSITES-ABSORPTION § Data & Tables). The ENTRY of the business-ops
 * funnel: a submission is AI-scored into a lead (hot/warm/cold), spam is flagged, and the person flows
 * into /customers → /inbox → /booking. Clicking a form opens its submissions — the signature.
 *
 * DEMO-LEVEL + HONEST: forms + submissions are clearly-labeled SAMPLE data; real ingestion + scoring +
 * customer linkage is a later slice. Derived logic (lead tiers, stats) is unit-proven in forms.test.ts.
 */
export const Route = createFileRoute('/forms')({
  component: FormsPage,
})

function FormsPage() {
  useDocumentTitle('Forms')
  const stats = useMemo(() => formStats(SAMPLE_FORMS), [])
  const [selectedId, setSelectedId] = useState(SAMPLE_FORMS[0].id)
  const selected = useMemo(() => SAMPLE_FORMS.find((f) => f.id === selectedId) ?? SAMPLE_FORMS[0], [selectedId])

  const headline: { label: string; value: number }[] = [
    { label: 'Submissions', value: stats.submissions },
    { label: 'Hot leads', value: stats.hotLeads },
    { label: 'Spam blocked', value: stats.spamBlocked },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Forms"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Forms</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Every submission scored into a lead and routed — spam filtered, hot leads surfaced first.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <ClipboardText size={13} weight="bold" className="text-kumo-brand" />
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
        {/* Forms list */}
        <section aria-label="Forms" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
          <ul>
            {SAMPLE_FORMS.map((f) => {
              const active = f.id === selected.id
              return (
                <li key={f.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(f.id)}
                    aria-pressed={active}
                    aria-label={`Form: ${f.name}`}
                    className={`flex w-full flex-col gap-1 border-b border-kumo-line/70 px-4 py-3 text-left outline-none transition-colors last:border-b-0 focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                      active ? 'bg-kumo-fill' : 'hover:bg-kumo-fill/60'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium tracking-[-0.1px] text-kumo-default">{f.name}</span>
                      <span className="shrink-0 text-[11px] tabular-nums text-kumo-inactive">{f.submissions.length}</span>
                    </span>
                    <span className="truncate text-[12px] leading-4 text-kumo-subtle">{f.purpose}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Selected form — fields + submissions */}
        <aside aria-label={`Form: ${selected.name}`} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-kumo-line bg-kumo-base p-5">
          <div>
            <h2 className="text-[16px] font-semibold tracking-[-0.2px] text-kumo-strong">{selected.name}</h2>
            <p className="mt-0.5 text-[12px] text-kumo-subtle">{selected.purpose} · collects {selected.fields.join(', ')}</p>
          </div>

          <div className="border-t border-kumo-line pt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-kumo-subtle">Recent submissions</p>
            <ul className="mt-2 flex flex-col gap-2">
              {selected.submissions.map((s) => {
                const tier = TIER_META[leadTier(s.score)]
                return (
                  <li key={s.id} className={`rounded-xl border px-3.5 py-2.5 ${s.spam ? 'border-kumo-line bg-kumo-elevated/40' : 'border-kumo-line'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 flex-1 items-center gap-2">
                        <span className={`truncate text-[13px] font-medium tracking-[-0.1px] ${s.spam ? 'text-kumo-subtle' : 'text-kumo-default'}`}>{s.name}</span>
                        <span className="hidden shrink-0 truncate text-[11px] text-kumo-inactive sm:inline">{s.email}</span>
                      </span>
                      {s.spam ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-kumo-tint px-2 py-0.5 text-[10px] font-medium text-kumo-subtle">
                          <ShieldWarning size={11} weight="fill" className="text-kumo-warning" />
                          Spam
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-kumo-default">
                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tier.dot}`} />
                          {tier.label} · {s.score}
                        </span>
                      )}
                    </div>
                    <p className={`mt-1 text-[12px] leading-4 ${s.spam ? 'text-kumo-inactive' : 'text-kumo-subtle'}`}>{s.detail}</p>
                    <p className="mt-0.5 text-[10px] text-kumo-inactive">{s.time}</p>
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
