import { describe, expect, it } from 'vitest'
import {
  SAMPLE_ROOMS,
  STATUSES,
  type RealtimeRoom,
  applyEnd,
  filterRooms,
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
})
