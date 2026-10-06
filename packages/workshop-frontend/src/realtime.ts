/**
 * Realtime data model + pure helpers (a NEW Resources panel). Cloudflare Realtime (formerly Calls) is the
 * WebRTC SFU — real-time audio/video rooms your gadgets can host (ULTIMATE-REQUIREMENTS §56-58: Realtime
 * SFU · voice-first · Device Capability Bus; WebRTC). DISTINCT from /presence (the who/what-is-active
 * manifest) and /browser-runs (headless browser sessions): this is the live MEDIA infrastructure — SFU
 * rooms, participants, audio/video tracks, bandwidth, colo. The route is a thin view; the derived logic
 * (counts, filtering, totals, the end-call action) is pure + unit-proven in realtime.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE rooms ("Preview · sample data"); the live binding (the account's real SFU
 * sessions over the Realtime API) is a later slice.
 */

export type RoomStatus = 'live' | 'connecting' | 'ended'
// Accent on the DOT (graphical); labels render in neutral text (AA both themes).
export const STATUS_META: Record<RoomStatus, { label: string; dot: string }> = {
  live: { label: 'Live', dot: 'bg-kumo-success' },
  connecting: { label: 'Connecting', dot: 'bg-kumo-warning' },
  ended: { label: 'Ended', dot: 'bg-kumo-inactive' },
}
export const STATUSES: RoomStatus[] = ['live', 'connecting', 'ended']

export type RealtimeRoom = {
  id: string
  name: string
  status: RoomStatus
  participants: number
  audioTracks: number
  videoTracks: number
  bandwidthKbps: number
  region: string // the SFU colo (iata)
  durationMin: number
}

/** Count rooms by status (stat strip + per-status filter counts). Pure. */
export function statusCounts(rooms: RealtimeRoom[]): Record<RoomStatus, number> {
  const c: Record<RoomStatus, number> = { live: 0, connecting: 0, ended: 0 }
  for (const r of rooms) c[r.status]++
  return c
}

/**
 * Filter by status ('all' = no status filter) + a free-text query (case-insensitive over name + region).
 * Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterRooms(rooms: RealtimeRoom[], status: RoomStatus | 'all', query: string): RealtimeRoom[] {
  const q = query.trim().toLowerCase()
  return rooms.filter((r) => {
    if (status !== 'all' && r.status !== status) return false
    if (!q) return true
    return `${r.name} ${r.region}`.toLowerCase().includes(q)
  })
}

/** Total participants across all rooms. Pure. */
export function totalParticipants(rooms: RealtimeRoom[]): number {
  return rooms.reduce((sum, r) => sum + r.participants, 0)
}

/** Total live bandwidth across rooms, in Mbps (1 decimal). Pure. */
export function totalBandwidthMbps(rooms: RealtimeRoom[]): number {
  return Math.round((rooms.reduce((sum, r) => sum + r.bandwidthKbps, 0) / 1000) * 10) / 10
}

/** How many distinct SFU regions are in use. Pure. */
export function regionCount(rooms: RealtimeRoom[]): number {
  return new Set(rooms.map((r) => r.region)).size
}

/**
 * Apply an "end call" action: any room whose id is in `ids` and is live/connecting transitions to 'ended'
 * (participants, tracks + bandwidth drop to 0). Already-ended rooms are untouched. Pure — the per-room End
 * button + any bulk end run through this.
 */
export function applyEnd(rooms: RealtimeRoom[], ids: string[]): RealtimeRoom[] {
  const end = new Set(ids)
  return rooms.map((r) =>
    end.has(r.id) && r.status !== 'ended'
      ? { ...r, status: 'ended' as RoomStatus, participants: 0, audioTracks: 0, videoTracks: 0, bandwidthKbps: 0 }
      : r,
  )
}

export const SAMPLE_ROOMS: RealtimeRoom[] = [
  { id: 'rt1', name: 'standup-sync', status: 'live', participants: 5, audioTracks: 5, videoTracks: 5, bandwidthKbps: 2400, region: 'lhr', durationMin: 12 },
  { id: 'rt2', name: 'sales-demo-acme', status: 'live', participants: 3, audioTracks: 3, videoTracks: 2, bandwidthKbps: 1800, region: 'iad', durationMin: 28 },
  { id: 'rt3', name: 'support-call-42', status: 'live', participants: 2, audioTracks: 2, videoTracks: 1, bandwidthKbps: 900, region: 'sjc', durationMin: 5 },
  { id: 'rt4', name: 'onboarding-globex', status: 'connecting', participants: 1, audioTracks: 1, videoTracks: 0, bandwidthKbps: 120, region: 'fra', durationMin: 0 },
  { id: 'rt5', name: 'team-retro', status: 'ended', participants: 0, audioTracks: 0, videoTracks: 0, bandwidthKbps: 0, region: 'lhr', durationMin: 45 },
  { id: 'rt6', name: 'voice-note-ai', status: 'live', participants: 1, audioTracks: 1, videoTracks: 0, bandwidthKbps: 64, region: 'iad', durationMin: 1 },
]
