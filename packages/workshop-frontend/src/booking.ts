/**
 * Booking data model + pure helpers (the scheduling surface of the Autonomous Business OS,
 * ULTIMATE-REQUIREMENTS §42 — Cal.com-class). The route (routes/booking.tsx) is a thin view over
 * this; the derived logic (week build, stats, formatting) is pure + unit-proven in booking.test.ts.
 *
 * The week is a FIXED Mon–Sun model with a hardcoded "today" index so the demo is deterministic (no
 * Date.now()); SAMPLE data is clearly labeled in the UI. The live bridge (real calendar + AI
 * qualification/routing + availability) is a later, prod-mutating slice.
 */

export type ApptStatus = 'confirmed' | 'pending' | 'completed'
export type ApptType = 'Onboarding' | 'Demo' | 'Support' | 'Discovery'

export const STATUS_META: Record<ApptStatus, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  confirmed: { label: 'Confirmed', dot: 'bg-kumo-success' },
  pending: { label: 'Pending', dot: 'bg-kumo-brand' },
  completed: { label: 'Completed', dot: 'bg-kumo-inactive' },
}

// The fixed demo week. `today` is Wednesday (index 2) so "upcoming" has a stable meaning.
export const WEEK_DAYS: { key: string; label: string; date: string }[] = [
  { key: 'mon', label: 'Mon', date: 'Mar 2' },
  { key: 'tue', label: 'Tue', date: 'Mar 3' },
  { key: 'wed', label: 'Wed', date: 'Mar 4' },
  { key: 'thu', label: 'Thu', date: 'Mar 5' },
  { key: 'fri', label: 'Fri', date: 'Mar 6' },
  { key: 'sat', label: 'Sat', date: 'Mar 7' },
  { key: 'sun', label: 'Sun', date: 'Mar 8' },
]
export const TODAY_INDEX = 2 // Wednesday

export type Appointment = {
  id: string
  /** 0 = Mon … 6 = Sun (index into WEEK_DAYS). */
  dayIndex: number
  /** Minutes from midnight — used only for ordering within a day. */
  startMin: number
  time: string
  durationMin: number
  attendee: string
  company?: string
  type: ApptType
  status: ApptStatus
  /** The agent that booked/qualified this appointment. */
  agent: string
  /** Why Megabyte booked/routed it this way (the AI-qualification note). */
  qualification: string
  joinable: boolean
}

/** Appointments for one day, ordered by start time. Pure — safe for snapshots. */
export function dayAppointments(appts: Appointment[], dayIndex: number): Appointment[] {
  return appts.filter((a) => a.dayIndex === dayIndex).sort((a, b) => a.startMin - b.startMin)
}

/** The whole week as day → appointments, each day ordered. */
export function buildWeek(appts: Appointment[]): { day: typeof WEEK_DAYS[number]; appts: Appointment[] }[] {
  return WEEK_DAYS.map((day, i) => ({ day, appts: dayAppointments(appts, i) }))
}

export function bookingStats(appts: Appointment[]): {
  total: number
  upcoming: number
  thisWeek: number
  pending: number
} {
  let upcoming = 0
  let pending = 0
  for (const a of appts) {
    if (a.status !== 'completed' && a.dayIndex >= TODAY_INDEX) upcoming++
    if (a.status === 'pending') pending++
  }
  return { total: appts.length, upcoming, thisWeek: appts.length, pending }
}

export const SAMPLE_APPOINTMENTS: Appointment[] = [
  { id: 'a1', dayIndex: 2, startMin: 600, time: '10:00 AM', durationMin: 30, attendee: 'Priya Nair', company: 'Northwind Studio', type: 'Onboarding', status: 'confirmed', agent: 'Booking Agent', qualification: 'Enterprise lead (25 seats) — routed to onboarding after the SSO thread in Inbox.', joinable: true },
  { id: 'a2', dayIndex: 2, startMin: 840, time: '2:00 PM', durationMin: 45, attendee: 'Dana Lee', company: 'Lee Design', type: 'Demo', status: 'confirmed', agent: 'Booking Agent', qualification: 'Requested a walkthrough of the reports module; matched to a product specialist slot.', joinable: true },
  { id: 'a3', dayIndex: 3, startMin: 660, time: '11:00 AM', durationMin: 30, attendee: 'Marcus Webb', company: 'Webb & Co', type: 'Support', status: 'pending', agent: 'Inbox Triager', qualification: 'Escalated from a live-chat bug report; awaiting the customer to confirm the slot.', joinable: false },
  { id: 'a4', dayIndex: 4, startMin: 570, time: '9:30 AM', durationMin: 30, attendee: 'Tomás Rivera', company: 'Rivera Logistics', type: 'Discovery', status: 'confirmed', agent: 'Growth Operator', qualification: 'Inbound from the pricing page; qualified as a mid-market fit and booked a discovery call.', joinable: true },
  { id: 'a5', dayIndex: 4, startMin: 900, time: '3:00 PM', durationMin: 60, attendee: 'Aisha Khan', company: 'Khan Ventures', type: 'Demo', status: 'pending', agent: 'Booking Agent', qualification: 'Returning visitor; AI offered three slots and holds this one pending confirmation.', joinable: false },
  { id: 'a6', dayIndex: 1, startMin: 630, time: '10:30 AM', durationMin: 30, attendee: 'Jordan Pryce', company: 'Pryce Media', type: 'Onboarding', status: 'completed', agent: 'Booking Agent', qualification: 'Completed onboarding; follow-up tasks handed to the Growth Operator.', joinable: false },
]
