import { describe, expect, it } from 'vitest'
import {
  SAMPLE_ROOMS,
  STATUSES,
  type Participant,
  type RealtimeRoom,
  activeSpeaker,
  applyEnd,
  filterRooms,
  initials,
  meterBars,
  regionCount,
  statusCounts,
  totalBandwidthMbps,
  totalParticipants,
} from './realtime'

/**
 * Realtime pure helpers — the derived logic behind the WebRTC-SFU demo. Extracted + unit-tested per the
 * "pure-logic unit test beats mutable-account verify" lesson: counts, filtering, totals and the end-call
 * action are deterministic + provable here; the live surface is covered by verify-realtime.
 */

const mk = (over: Partial<RealtimeRoom>): RealtimeRoom => ({
  id: 'x',
  name: 'room',
  status: 'live',
  participants: 2,
  audioTracks: 2,
  videoTracks: 1,
  bandwidthKbps: 500,
  region: 'lhr',
  durationMin: 5,
  participantList: [],
  ...over,
})

describe('statusCounts', () => {
  it('counts every room by status', () => {
    expect(statusCounts(SAMPLE_ROOMS)).toEqual({ live: 4, connecting: 1, ended: 1 })
  })
  it('zero-fills every status for an empty list', () => {
    const c = statusCounts([])
    for (const s of STATUSES) expect(c[s]).toBe(0)
  })
})

describe('filterRooms', () => {
  it("returns everything for 'all' + empty query", () => {
    expect(filterRooms(SAMPLE_ROOMS, 'all', '')).toHaveLength(SAMPLE_ROOMS.length)
  })
  it('narrows to a single status', () => {
    const live = filterRooms(SAMPLE_ROOMS, 'live', '')
    expect(live).toHaveLength(4)
    expect(live.every((r) => r.status === 'live')).toBe(true)
  })
  it('matches name / region, case-insensitively', () => {
    expect(filterRooms(SAMPLE_ROOMS, 'all', 'ACME').map((r) => r.id)).toEqual(['rt2'])
    expect(filterRooms(SAMPLE_ROOMS, 'all', 'sjc').map((r) => r.id)).toEqual(['rt3'])
  })
  it('intersects status + query', () => {
    expect(filterRooms(SAMPLE_ROOMS, 'ended', 'acme')).toHaveLength(0)
    expect(filterRooms(SAMPLE_ROOMS, 'live', 'acme').map((r) => r.id)).toEqual(['rt2'])
  })
  it('preserves order', () => {
    expect(filterRooms(SAMPLE_ROOMS, 'all', '').map((r) => r.id)).toEqual(SAMPLE_ROOMS.map((r) => r.id))
  })
})

describe('totals', () => {
  it('sums participants across rooms', () => {
    expect(totalParticipants(SAMPLE_ROOMS)).toBe(12)
  })
  it('sums bandwidth in Mbps (1 decimal)', () => {
    // (2400+1800+900+120+0+64)/1000 = 5.284 → 5.3
    expect(totalBandwidthMbps(SAMPLE_ROOMS)).toBe(5.3)
    expect(totalBandwidthMbps([])).toBe(0)
  })
  it('counts distinct SFU regions', () => {
    // lhr, iad, sjc, fra
    expect(regionCount(SAMPLE_ROOMS)).toBe(4)
  })
})

describe('applyEnd', () => {
  it('ends a live room and zeroes its media', () => {
    const next = applyEnd(SAMPLE_ROOMS, ['rt1'])
    const rt1 = next.find((r) => r.id === 'rt1')!
    expect(rt1.status).toBe('ended')
    expect(rt1.participants).toBe(0)
    expect(rt1.bandwidthKbps).toBe(0)
    expect(statusCounts(next).live).toBe(3)
  })
  it('ends connecting rooms too', () => {
    expect(applyEnd(SAMPLE_ROOMS, ['rt4']).find((r) => r.id === 'rt4')!.status).toBe('ended')
  })
  it('leaves already-ended rooms untouched', () => {
    const next = applyEnd([mk({ id: 'e', status: 'ended', participants: 0 })], ['e'])
    expect(next[0].status).toBe('ended')
  })
  it('is a no-op for an empty id list', () => {
    expect(applyEnd(SAMPLE_ROOMS, [])).toEqual(SAMPLE_ROOMS)
  })
  it('clears the participant list when a room ends', () => {
    const next = applyEnd(SAMPLE_ROOMS, ['rt1'])
    expect(next.find((r) => r.id === 'rt1')!.participantList).toEqual([])
  })
})

describe('activeSpeaker', () => {
  const parts: Participant[] = [
    { name: 'A', audioLevel: 20, speaking: false, muted: false },
    { name: 'B', audioLevel: 80, speaking: true, muted: false },
    { name: 'C', audioLevel: 95, speaking: false, muted: true }, // muted — ignored despite the high level
  ]
  it('returns the loudest UNMUTED participant', () => {
    expect(activeSpeaker(parts)!.name).toBe('B')
  })
  it('is null when everyone is muted or silent', () => {
    expect(activeSpeaker([{ name: 'X', audioLevel: 0, speaking: false, muted: false }])).toBeNull()
    expect(activeSpeaker([{ name: 'Y', audioLevel: 50, speaking: false, muted: true }])).toBeNull()
    expect(activeSpeaker([])).toBeNull()
  })
})

describe('meterBars', () => {
  it('maps a 0-100 level to discrete bars', () => {
    expect(meterBars(0)).toBe(0)
    expect(meterBars(72)).toBe(7)
    expect(meterBars(100)).toBe(10)
    expect(meterBars(50, 4)).toBe(2)
  })
  it('clamps out-of-range levels', () => {
    expect(meterBars(150)).toBe(10)
    expect(meterBars(-5)).toBe(0)
  })
})

describe('initials', () => {
  it('takes the first letter of up to two words', () => {
    expect(initials('Alice Chen')).toBe('AC')
    expect(initials('Support Agent')).toBe('SA')
    expect(initials('Customer')).toBe('C')
  })
  it('skips non-alphanumeric-leading words', () => {
    expect(initials('Acme — Jordan')).toBe('AJ')
  })
})

describe('sample participant lists', () => {
  it('keep participants === participantList.length for every room', () => {
    for (const r of SAMPLE_ROOMS) expect(r.participants).toBe(r.participantList.length)
  })
  it('each live sample room with audio has an active speaker', () => {
    const live = SAMPLE_ROOMS.filter((r) => r.status === 'live')
    for (const r of live) expect(activeSpeaker(r.participantList)).not.toBeNull()
  })
})
