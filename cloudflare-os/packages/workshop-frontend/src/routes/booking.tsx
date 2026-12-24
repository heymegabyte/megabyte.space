import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { CalendarCheck, Clock, Robot, Sparkle, VideoCamera } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  SAMPLE_APPOINTMENTS,
  STATUS_META,
  TODAY_INDEX,
  bookingStats,
  buildWeek,
} from '../booking'

/**
 * Booking — the scheduling surface of the Autonomous Business OS (ULTIMATE-REQUIREMENTS §42,
 * Cal.com-class). A week grid of appointments the agents booked + qualified, each with the AI
 * qualification note (why it was routed this way). Pairs with /inbox (a thread becomes a booking) and
 * /customers (an attendee is a person). Clicking an appointment opens its detail — the signature.
 *
 * DEMO-LEVEL + HONEST: appointments are clearly-labeled SAMPLE data (the "Preview · sample data"
 * chip); the live bridge (real calendar + availability + AI qualification/routing) is a later slice.
 * Derived logic (week build, stats) is unit-proven in booking.test.ts.
 */
export const Route = createFileRoute('/booking')({
  component: BookingPage,
})

function BookingPage() {
  useDocumentTitle('Booking')
  const week = useMemo(() => buildWeek(SAMPLE_APPOINTMENTS), [])
  const stats = useMemo(() => bookingStats(SAMPLE_APPOINTMENTS), [])
  // Default to the first upcoming appointment (not completed, today or later).
  const firstUpcoming = useMemo(
    () => SAMPLE_APPOINTMENTS.find((a) => a.status !== 'completed' && a.dayIndex >= TODAY_INDEX) ?? SAMPLE_APPOINTMENTS[0],
    [],
  )
  const [selectedId, setSelectedId] = useState(firstUpcoming.id)
  const selected = useMemo(
    () => SAMPLE_APPOINTMENTS.find((a) => a.id === selectedId) ?? firstUpcoming,
    [selectedId, firstUpcoming],
  )

  const headline: { label: string; value: number }[] = [
    { label: 'Upcoming', value: stats.upcoming },
    { label: 'Pending', value: stats.pending },
    { label: 'This week', value: stats.thisWeek },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Booking"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Booking</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Appointments your agents booked and qualified — the week at a glance, with why each was routed.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <CalendarCheck size={13} weight="bold" className="text-kumo-brand" />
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

      {/* Week grid */}
      <section aria-label="This week" className="mt-5 overflow-x-auto rounded-2xl border border-kumo-line bg-kumo-base p-3">
        <div className="grid min-w-[760px] grid-cols-7 gap-2">
          {week.map(({ day, appts }, i) => {
            const isToday = i === TODAY_INDEX
            return (
              <div key={day.key} className="flex min-w-0 flex-col gap-2">
                <div className={`rounded-lg px-2 py-1.5 text-center ${isToday ? 'bg-kumo-brand/15' : ''}`}>
                  <p className={`text-[11px] font-semibold uppercase tracking-wide ${isToday ? 'text-kumo-default' : 'text-kumo-inactive'}`}>{day.label}</p>
                  <p className="text-[11px] text-kumo-subtle">{day.date}</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  {appts.length === 0 ? (
                    <p className="px-1 py-2 text-center text-[11px] text-kumo-inactive">—</p>
                  ) : (
                    appts.map((a) => {
                      const active = a.id === selected.id
                      const status = STATUS_META[a.status]
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => setSelectedId(a.id)}
                          aria-pressed={active}
                          aria-label={`${a.time} — ${a.attendee}, ${a.type}`}
                          className={`flex flex-col gap-0.5 rounded-lg border px-2 py-1.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                            active ? 'border-kumo-brand bg-kumo-brand/10' : 'border-kumo-line bg-kumo-elevated hover:bg-kumo-fill'
                          }`}
                        >
                          <span className="flex items-center gap-1 text-[10px] font-medium text-kumo-subtle">
                            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${status.dot}`} />
                            {a.time}
                          </span>
                          <span className="truncate text-[12px] font-medium tracking-[-0.1px] text-kumo-default">{a.attendee}</span>
                          <span className="truncate text-[10px] text-kumo-inactive">{a.type}</span>
                        </button>
                      )
                    })
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Selected appointment detail */}
      <aside aria-label={`Appointment with ${selected.attendee}`} className="mt-4 rounded-2xl border border-kumo-line bg-kumo-base p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[16px] font-semibold tracking-[-0.2px] text-kumo-strong">{selected.attendee}</h2>
            <p className="mt-0.5 text-[12px] text-kumo-subtle">
              {selected.company ? `${selected.company} · ` : ''}{selected.type}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-kumo-default">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_META[selected.status].dot}`} />
            {STATUS_META[selected.status].label}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-kumo-line pt-3 text-[12px] text-kumo-default">
          <span className="inline-flex items-center gap-1.5">
            <Clock size={14} weight="regular" className="text-kumo-subtle" />
            {selected.time} · {selected.durationMin} min
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Robot size={14} weight="regular" className="text-kumo-subtle" />
            Booked by {selected.agent}
          </span>
        </div>

        {/* AI qualification note — the North-Star touch: WHY the agent booked/routed it. */}
        <div className="mt-3 rounded-xl border border-kumo-line bg-kumo-elevated p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-kumo-subtle">
            <Sparkle size={12} weight="fill" className="text-kumo-brand" />
            AI qualification
          </p>
          <p className="mt-1.5 text-[13px] leading-[18px] tracking-[-0.1px] text-kumo-default">{selected.qualification}</p>
        </div>

        <div className="mt-3.5">
          {selected.joinable ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-kumo-brand px-3.5 py-2 text-[13px] font-semibold text-kumo-inverse">
              <VideoCamera size={15} weight="fill" />
              Join call
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-kumo-line px-3.5 py-2 text-[13px] font-medium text-kumo-subtle">
              Awaiting confirmation
            </span>
          )}
        </div>
      </aside>
    </div>
  )
}
