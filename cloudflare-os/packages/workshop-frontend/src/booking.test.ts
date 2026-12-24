import { describe, expect, it } from 'vitest'
import {
  SAMPLE_APPOINTMENTS,
  STATUS_META,
  TODAY_INDEX,
  WEEK_DAYS,
  type Appointment,
  bookingStats,
  buildWeek,
  dayAppointments,
} from './booking'

/**
 * Booking pure helpers — the derived logic behind the /booking demo surface. Extracted + unit-tested
 * per the "pure-logic unit test beats mutable-account verify" lesson: the week build, per-day ordering,
 * and stats are deterministic + provable here; the live surface is covered by verify-booking.
 */

const mk = (id: string, dayIndex: number, startMin: number, status: Appointment['status'] = 'confirmed'): Appointment => ({
  id, dayIndex, startMin, time: `${startMin}`, durationMin: 30, attendee: id, type: 'Demo', status,
  agent: 'Booking Agent', qualification: 'q', joinable: true,
})

describe('dayAppointments', () => {
  it('filters to the day and orders by start time', () => {
    const appts = [mk('late', 1, 900), mk('early', 1, 540), mk('other', 2, 600)]
    expect(dayAppointments(appts, 1).map((a) => a.id)).toEqual(['early', 'late'])
  })

  it('returns [] for an empty day', () => {
    expect(dayAppointments(SAMPLE_APPOINTMENTS, 6)).toEqual([])
  })
})

describe('buildWeek', () => {
  it('returns 7 days aligned to WEEK_DAYS, each ordered', () => {
    const week = buildWeek(SAMPLE_APPOINTMENTS)
    expect(week).toHaveLength(7)
    expect(week.map((d) => d.day.key)).toEqual(WEEK_DAYS.map((d) => d.key))
    // Wednesday (index 2) has two appointments, ordered 10am then 2pm.
    expect(week[2].appts.map((a) => a.id)).toEqual(['a1', 'a2'])
  })
})

describe('bookingStats', () => {
  it('counts upcoming (not-completed, day >= today), pending, and total', () => {
    const s = bookingStats(SAMPLE_APPOINTMENTS)
    expect(s.total).toBe(6)
    expect(s.pending).toBe(2) // a3, a5
    // upcoming = not-completed AND dayIndex >= TODAY_INDEX(2): a1,a2 (wed) + a3 (thu) + a4,a5 (fri) = 5
    expect(s.upcoming).toBe(5)
    expect(s.thisWeek).toBe(6)
  })

  it('excludes completed + past from upcoming', () => {
    const appts = [mk('pastDone', 0, 600, 'completed'), mk('future', 5, 600, 'confirmed'), mk('pastConfirmed', 0, 600, 'confirmed')]
    // only `future` (day 5 >= 2, not completed) counts
    expect(bookingStats(appts).upcoming).toBe(1)
  })
})

describe('metadata', () => {
  it('TODAY_INDEX points at a real weekday and every status has a bg-kumo dot', () => {
    expect(WEEK_DAYS[TODAY_INDEX]).toBeDefined()
    for (const m of Object.values(STATUS_META)) expect(m.dot).toMatch(/^bg-kumo-/)
  })
})
