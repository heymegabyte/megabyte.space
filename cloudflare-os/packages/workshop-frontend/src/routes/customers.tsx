import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import {
  AddressBook,
  CalendarCheck,
  ChatCircle,
  CreditCard,
  CurrencyDollar,
  EnvelopeSimple,
  Funnel,
  Globe,
  NotePencil,
  UsersThree,
  type Icon,
} from '@phosphor-icons/react'
import DataTable from '../components/DataTable'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  FUNNEL_COUNTS,
  SAMPLE_CUSTOMERS,
  STAGES,
  buildColumns,
  buildFunnel,
  customerStats,
  formatMoney,
  type Customer,
  type TimelineKind,
} from '../customers'

/**
 * Customers / People — the CRM hub of the Autonomous Business OS (ULTIMATE-REQUIREMENTS §42): a
 * Person/Company grid, a per-customer unified timeline (visit · form · chat · appointment · email ·
 * payment), and the conversion funnel. Inbox + Booking (later slices) link back to a customer here.
 *
 * DEMO-LEVEL + HONEST: people, timelines, and funnel counts are clearly-labeled SAMPLE data (the
 * "Preview · sample data" chip) — the surface + shape are visible + on-brand today; the live bridge
 * (real D1 people + aggregated cross-channel events) is a later, prod-mutating slice. The grid reuses
 * the Notion-like DataTable primitive; the timeline reuses the Activity feed's icon + dot vocabulary.
 * Derivation (funnel math, stats, columns, formatting) is unit-proven in customers.test.ts.
 */
export const Route = createFileRoute('/customers')({
  component: CustomersPage,
})

const KIND_ICON: Record<TimelineKind, Icon> = {
  visit: Globe,
  form: NotePencil,
  chat: ChatCircle,
  appointment: CalendarCheck,
  email: EnvelopeSimple,
  payment: CreditCard,
}

function StageBadge({ stage }: { stage: Customer['stage'] }) {
  const meta = STAGES.find((s) => s.key === stage)
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-kumo-default">
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta?.dot ?? 'bg-kumo-inactive'}`} />
      {meta?.label ?? stage}
    </span>
  )
}

function CustomersPage() {
  useDocumentTitle('Customers')
  const columns = useMemo(() => buildColumns(), [])
  const stats = useMemo(() => customerStats(SAMPLE_CUSTOMERS), [])
  const funnel = useMemo(() => buildFunnel(FUNNEL_COUNTS), [])
  const [selectedId, setSelectedId] = useState(SAMPLE_CUSTOMERS[0].id)
  const selected = useMemo(
    () => SAMPLE_CUSTOMERS.find((c) => c.id === selectedId) ?? SAMPLE_CUSTOMERS[0],
    [selectedId],
  )

  const headline: { label: string; value: string; icon: Icon }[] = [
    { label: 'Active customers', value: String(stats.activeCount), icon: UsersThree },
    { label: 'Active MRR', value: formatMoney(stats.activeMrr), icon: CurrencyDollar },
    { label: 'In pipeline', value: String(stats.shown - stats.activeCount), icon: Funnel },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Customers"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Customers</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Every person and company your agents touch — one unified timeline each, and the funnel
            from first visit to paying customer.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <AddressBook size={13} weight="bold" className="text-kumo-brand" />
          Preview · sample data
        </span>
      </header>

      {/* Header stat strip */}
      <ul className="grid grid-cols-3 gap-3">
        {headline.map((s) => {
          const StatIcon = s.icon
          return (
            <li key={s.label} className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
              <div className="flex items-center gap-2 text-kumo-subtle">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-kumo-brand/10 text-kumo-brand">
                  <StatIcon size={16} weight="regular" />
                </span>
                <span className="text-[12px] font-medium tracking-[-0.1px]">{s.label}</span>
              </div>
              <p className="mt-3 truncate text-[22px] font-semibold leading-none tracking-[-0.6px] text-kumo-strong">
                {s.value}
              </p>
            </li>
          )
        })}
      </ul>

      {/* Conversion funnel — centered cyan bars narrow visitor→customer; labels carry the exact numbers */}
      <section className="mt-5 rounded-2xl border border-kumo-line bg-kumo-base p-4">
        <h2 className="flex items-center gap-1.5 px-1 pb-3 text-[13px] font-semibold tracking-[-0.1px] text-kumo-default">
          <Funnel size={14} weight="regular" className="text-kumo-brand" />
          Conversion funnel
          <span className="font-normal text-kumo-subtle">· last 30 days</span>
        </h2>
        <ul className="flex flex-col gap-2">
          {funnel.map((stage, i) => (
            <li key={stage.label} className="flex items-center gap-3">
              <span className="w-20 shrink-0 text-right text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">
                {stage.label}
              </span>
              <div className="flex min-w-0 flex-1 justify-center">
                <div
                  className="flex h-8 items-center justify-end rounded-lg bg-gradient-to-r from-[#00E5FF] to-[#50AAE3] px-3 shadow-[0_1px_8px_rgba(0,229,255,0.25)] transition-[width] duration-500"
                  style={{ width: `${Math.max(stage.percentOfTop, 14)}%` }}
                >
                  <span className="text-[12px] font-semibold tabular-nums text-[#060610]">
                    {stage.count.toLocaleString('en-US')}
                  </span>
                </div>
              </div>
              <span className="w-16 shrink-0 text-[11.5px] tabular-nums text-kumo-inactive">
                {i === 0 ? '—' : `${stage.percentOfPrev}%`}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* People grid — selectable rows drive the detail panel */}
        <section className="min-w-0">
          <h2 className="flex items-center gap-1.5 px-1 pb-2 text-[13px] font-semibold tracking-[-0.1px] text-kumo-default">
            <UsersThree size={14} weight="regular" className="text-kumo-brand" />
            People
            <span className="font-normal text-kumo-subtle">· {SAMPLE_CUSTOMERS.length} shown</span>
          </h2>
          <DataTable<Customer>
            columns={columns}
            rows={SAMPLE_CUSTOMERS}
            rowKey={(c) => c.id}
            caption="Customers and companies"
            searchable
            getSearchText={(c) => `${c.name} ${c.company} ${c.stage} ${c.email}`}
            searchPlaceholder="Search people…"
            searchLabel="Search people"
            initialSort={{ key: 'value', dir: 'desc' }}
            onRowClick={(c) => setSelectedId(c.id)}
            rowActionLabel={(c) => `Open ${c.name}`}
          />
        </section>

        {/* Selected customer — profile + unified timeline */}
        <aside aria-label={`Timeline for ${selected.name}`} className="flex flex-col gap-3">
          <section className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate text-[15px] font-semibold tracking-[-0.2px] text-kumo-strong">{selected.name}</h3>
                <p className="truncate text-[12px] text-kumo-subtle">{selected.company} · {selected.location}</p>
              </div>
              <StageBadge stage={selected.stage} />
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-kumo-line pt-3 text-[12px]">
              <div>
                <dt className="text-kumo-inactive">MRR</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-kumo-default">{formatMoney(selected.value)}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-kumo-inactive">Email</dt>
                <dd className="mt-0.5 truncate text-kumo-default">{selected.email}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <h3 className="px-1 pb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-kumo-inactive">
              Timeline
            </h3>
            <ol className="relative mt-1">
              {selected.timeline.map((ev, i) => {
                const EventIcon = KIND_ICON[ev.kind]
                const last = i === selected.timeline.length - 1
                return (
                  <li key={ev.id} className="relative flex gap-3 pb-4 last:pb-0">
                    {!last && <span aria-hidden className="absolute left-[11px] top-6 h-full w-px bg-kumo-line" />}
                    <span className="relative z-10 mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-kumo-line bg-kumo-elevated text-kumo-subtle">
                      <EventIcon size={13} weight="regular" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium leading-[17px] tracking-[-0.2px] text-kumo-default">{ev.title}</p>
                      {ev.detail && (
                        <p className="mt-0.5 text-[12px] leading-4 text-kumo-subtle">{ev.detail}</p>
                      )}
                      <p className="mt-0.5 text-[11px] tracking-[-0.1px] text-kumo-inactive">{ev.time}</p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  )
}
