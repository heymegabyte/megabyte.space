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

/** A single participant in a room (revealed in the per-room avatar row + audio meter). */
export type Participant = {
  name: string
  role?: string // e.g. 'host', 'agent'
  audioLevel: number // 0-100, current mic level (0 when muted/silent)
  speaking: boolean
  muted: boolean
}

export type RealtimeRoom = {
  id: string
  name: string
  status: RoomStatus
  participants: number // kept === participantList.length
  audioTracks: number
  videoTracks: number
  bandwidthKbps: number
  region: string // the SFU colo (iata)
  durationMin: number
  participantList: Participant[] // the room's participants, shown as an avatar row + audio meter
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
 * (participants, tracks, bandwidth + the participant list drop to 0/empty). Already-ended rooms are
 * untouched. Pure — the per-room End button + any bulk end run through this.
 */
export function applyEnd(rooms: RealtimeRoom[], ids: string[]): RealtimeRoom[] {
  const end = new Set(ids)
  return rooms.map((r) =>
    end.has(r.id) && r.status !== 'ended'
      ? { ...r, status: 'ended' as RoomStatus, participants: 0, audioTracks: 0, videoTracks: 0, bandwidthKbps: 0, participantList: [] }
      : r,
  )
}

/**
 * The room's current active speaker: the UNMUTED participant with the highest audio level (> 0), or null
 * when everyone is muted/silent (e.g. a connecting or ended room). Powers the audio-level meter. Pure.
 */
export function activeSpeaker(participants: Participant[]): Participant | null {
  let top: Participant | null = null
  for (const p of participants) {
    if (p.muted || p.audioLevel <= 0) continue
    if (!top || p.audioLevel > top.audioLevel) top = p
  }
  return top
}

/** Discrete meter fill: how many of `total` bars a 0-100 level lights up (clamped 0..total). Pure. */
export function meterBars(level: number, total = 10): number {
  const n = Math.round((Math.max(0, Math.min(100, level)) / 100) * total)
  return Math.max(0, Math.min(total, n))
}

/** Avatar initials: first letter of up to the first two alphanumeric-leading words, uppercased. Pure. */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((w) => /^[a-z0-9]/i.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')
}

export const SAMPLE_ROOMS: RealtimeRoom[] = [
  {
    id: 'rt1', name: 'standup-sync', status: 'live', participants: 5, audioTracks: 5, videoTracks: 5, bandwidthKbps: 2400, region: 'lhr', durationMin: 12,
    participantList: [
      { name: 'Alice Chen', role: 'host', audioLevel: 72, speaking: true, muted: false },
      { name: 'Ben Ortiz', audioLevel: 8, speaking: false, muted: false },
      { name: 'Chloe Park', audioLevel: 0, speaking: false, muted: true },
      { name: 'Dev Kumar', audioLevel: 3, speaking: false, muted: false },
      { name: 'Erin Fox', audioLevel: 0, speaking: false, muted: true },
    ],
  },
  {
    id: 'rt2', name: 'sales-demo-acme', status: 'live', participants: 3, audioTracks: 3, videoTracks: 2, bandwidthKbps: 1800, region: 'iad', durationMin: 28,
    participantList: [
      { name: 'Sam Rivera', role: 'host', audioLevel: 64, speaking: true, muted: false },
      { name: 'Acme — Jordan', audioLevel: 5, speaking: false, muted: false },
      { name: 'Acme — Priya', audioLevel: 0, speaking: false, muted: true },
    ],
  },
  {
    id: 'rt3', name: 'support-call-42', status: 'live', participants: 2, audioTracks: 2, videoTracks: 1, bandwidthKbps: 900, region: 'sjc', durationMin: 5,
    participantList: [
      { name: 'Support Agent', role: 'agent', audioLevel: 41, speaking: true, muted: false },
      { name: 'Customer', audioLevel: 12, speaking: false, muted: false },
    ],
  },
  {
    id: 'rt4', name: 'onboarding-globex', status: 'connecting', participants: 1, audioTracks: 1, videoTracks: 0, bandwidthKbps: 120, region: 'fra', durationMin: 0,
    participantList: [
      { name: 'Globex — Lee', audioLevel: 0, speaking: false, muted: false },
    ],
  },
  {
    id: 'rt5', name: 'team-retro', status: 'ended', participants: 0, audioTracks: 0, videoTracks: 0, bandwidthKbps: 0, region: 'lhr', durationMin: 45,
    participantList: [],
  },
  {
    id: 'rt6', name: 'voice-note-ai', status: 'live', participants: 1, audioTracks: 1, videoTracks: 0, bandwidthKbps: 64, region: 'iad', durationMin: 1,
    participantList: [
      { name: 'Voice Agent', role: 'agent', audioLevel: 55, speaking: true, muted: false },
    ],
  },
]
