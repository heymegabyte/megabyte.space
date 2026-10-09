import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowRight, EnvelopeSimple, MagnifyingGlass, Terminal, Tray } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import { accentBorder } from '../surfaceAccent'
import {
  STATUSES,
  STATUS_META,
  REPUTATION_META,
  SAMPLE_SENDS,
  type EmailStatus,
  deliveryRate,
  filterSends,
  maskEmail,
  rateFor,
  reputationTier,
  statusCounts,
  suppressionCount,
} from '../email'

/**
 * Email — transactional-email deliverability (SES; a new Resources panel). Shows sent / delivered /
 * bounced / complained + the bounce & complaint rates that protect sender reputation. Distinct from
 * /inbox (incoming conversations): this is OUTBOUND sending health. The signature interactions: a
 * status filter + search narrow the sends log (pure `filterSends`); recipients are masked; cross-links
 * to Inbox + Logs.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE data; recipients masked; the live bridge (SES send-stats
 * + event feedback) is a later slice. Derived logic (counts, rates) unit-proven in email.test.ts.
 */
export const Route = createFileRoute('/email')({
  component: EmailPage,
})

function EmailPage() {
  useDocumentTitle('Email')
  const navigate = useNavigate()
  const [status, setStatus] = useState<EmailStatus | 'all'>('all')
  const [query, setQuery] = useState('')

  const counts = useMemo(() => statusCounts(SAMPLE_SENDS), [])
  const visible = useMemo(() => filterSends(SAMPLE_SENDS, status, query), [status, query])
  const filtered = status !== 'all' || query.trim() !== ''
  const bounce = rateFor(SAMPLE_SENDS, 'bounced')
  const complaint = rateFor(SAMPLE_SENDS, 'complained')
  const repTier = reputationTier(SAMPLE_SENDS)
  const suppressed = suppressionCount(SAMPLE_SENDS)

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Sent 24h', value: String(SAMPLE_SENDS.length) },
    { label: 'Delivery rate', value: `${deliveryRate(SAMPLE_SENDS)}%`, dot: 'bg-kumo-success' },
    { label: 'Bounce rate', value: `${bounce}%`, dot: bounce > 0 ? 'bg-kumo-danger' : undefined },
    { label: 'Complaint rate', value: `${complaint}%`, dot: complaint > 0 ? 'bg-kumo-warning' : undefined },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Email"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Email</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Transactional deliverability (Amazon SES) — delivered, bounced and complained, with the rates that guard sender reputation.
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/inbox' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Tray size={13} weight="bold" className="text-kumo-brand" />
            Inbox
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: '/logs' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Terminal size={13} weight="bold" className="text-kumo-brand" />
            Logs
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <EnvelopeSimple size={13} weight="bold" className="text-kumo-brand" />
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

      {/* Sender reputation — tier from bounce+complaint vs SES guardrails + the suppression-list count.
          AA-safe: tier via a graphical dot + a 3-segment meter; every label is neutral high-contrast text. */}
      <section aria-label="Sender reputation" className="mt-3 rounded-2xl border border-kumo-line bg-kumo-base p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${REPUTATION_META[repTier].dot}`} aria-hidden />
            <span className="text-[13px] font-semibold text-kumo-strong">Sender reputation: {REPUTATION_META[repTier].label}</span>
          </div>
          <span className="text-[11px] text-kumo-subtle">{suppressed} recipient{suppressed === 1 ? '' : 's'} suppressed</span>
        </div>
        <div className="mt-3 flex gap-1" aria-hidden>
          {(['healthy', 'at-risk', 'poor'] as const).map((t) => (
            <div key={t} className={`h-2 flex-1 rounded-full ${t === repTier ? REPUTATION_META[t].dot : 'bg-kumo-tint'}`} />
          ))}
        </div>
        <div className="mt-1.5 grid grid-cols-3 text-[10px] text-kumo-subtle">
          <span className={repTier === 'healthy' ? 'font-semibold text-kumo-default' : ''}>Healthy</span>
          <span className={`text-center ${repTier === 'at-risk' ? 'font-semibold text-kumo-default' : ''}`}>At risk</span>
          <span className={`text-right ${repTier === 'poor' ? 'font-semibold text-kumo-default' : ''}`}>Poor</span>
        </div>
        <p className="mt-2.5 text-[11px] text-kumo-inactive">
          Bounce {bounce}% · complaint {complaint}% vs SES guardrails (bounce 10% · complaint 0.5%). Bounces + complaints auto-suppress to protect reputation.
        </p>
      </section>

      {/* Controls: status filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
          <FilterPill label="All" count={SAMPLE_SENDS.length} active={status === 'all'} onClick={() => setStatus('all')} />
          {STATUSES.map((s) => (
            <FilterPill key={s} label={STATUS_META[s].label} count={counts[s]} dot={STATUS_META[s].dot} active={status === s} onClick={() => setStatus(s)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search recipient, subject or gadget…"
            aria-label="Search email"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      {/* Sends log */}
      <section aria-label="Email sends" className="mt-4 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <EnvelopeSimple size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No sends match these filters.</p>
            <button type="button" onClick={() => { setStatus('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          <ul className="divide-y divide-kumo-line/60">
            {visible.map((s) => {
              const meta = STATUS_META[s.status]
              return (
                <li key={s.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 border-l-2 ${accentBorder(meta.accent)} px-4 py-3`}>
                  <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] text-kumo-default">{s.subject}</span>
                    <span className="mt-0.5 block truncate font-mono text-[11px] text-kumo-inactive">{maskEmail(s.to)} · {s.gadget}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-kumo-tint px-2 py-0.5 text-[11px] font-medium text-kumo-default">{meta.label}</span>
                  <span className="w-10 shrink-0 text-right tabular-nums text-[11px] text-kumo-inactive">{s.ts}</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <p className="mt-3 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {SAMPLE_SENDS.length} sends · <button type="button" onClick={() => { setStatus('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{SAMPLE_SENDS.length} sends · {deliveryRate(SAMPLE_SENDS)}% delivered · from a verified SES identity (hey@megabyte.space).</>
        )}
      </p>
    </div>
  )
}
