import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowRight, Broadcast, Browser, MagnifyingGlass, MicrophoneSlash, SpeakerHigh, VideoCamera } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import {
  STATUSES,
  STATUS_META,
  SAMPLE_ROOMS,
  type RoomStatus,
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
} from '../realtime'

/**
 * Realtime — Cloudflare Realtime (formerly Calls), the WebRTC SFU: live audio/video rooms your gadgets
 * host (§56-58 — Realtime SFU · voice-first · WebRTC). DISTINCT from /presence (the who/what-is-active
 * manifest) and /browser-runs (headless sessions) — this is the live MEDIA infrastructure: SFU rooms,
 * participants, audio/video tracks, bandwidth, colo. The signature interactions: a status filter + search
 * narrow the rooms (pure filterRooms), and a per-room "End" ends a live call (pure applyEnd). Cross-links
 * Presence + Browser Runs.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE rooms; the live binding (the account's real SFU sessions) is
 * a later slice. Derived logic (counts, totals, end-call) is unit-proven.
 */
export const Route = createFileRoute('/realtime')({
  component: RealtimePage,
})

function RealtimePage() {
  useDocumentTitle('Realtime')
  const navigate = useNavigate()
  const [status, setStatus] = useState<RoomStatus | 'all'>('all')
  const [query, setQuery] = useState('')
  const [endedIds, setEndedIds] = useState<string[]>([])

  const base = useMemo(() => applyEnd(SAMPLE_ROOMS, endedIds), [endedIds])
  const counts = useMemo(() => statusCounts(base), [base])
  const visible = useMemo(() => filterRooms(base, status, query), [base, status, query])
  const filtered = status !== 'all' || query.trim() !== ''

  function end(id: string) {
    setEndedIds((e) => [...new Set([...e, id])])
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Active rooms', value: String(counts.live), dot: counts.live > 0 ? 'bg-kumo-success' : undefined },
    { label: 'Participants', value: String(totalParticipants(base)) },
    { label: 'Bandwidth', value: `${totalBandwidthMbps(base)} Mbps` },
    { label: 'Regions', value: String(regionCount(base)) },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Realtime"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Realtime</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Live audio and video rooms on Cloudflare's WebRTC SFU — your gadgets host calls, voice agents and screen shares, routed through the nearest colo.
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/presence' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Broadcast size={13} weight="bold" className="text-kumo-brand" />
            Presence
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: '/browser-runs' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <Browser size={13} weight="bold" className="text-kumo-brand" />
            Browser Runs
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <VideoCamera size={13} weight="bold" className="text-kumo-brand" />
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

      {/* Controls: status filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
          <FilterPill label="All" count={base.length} active={status === 'all'} onClick={() => setStatus('all')} />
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
            placeholder="Search rooms…"
            aria-label="Search rooms"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      {/* Room list */}
      <section aria-label="Realtime rooms" className="mt-4 flex flex-col gap-3">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-6 py-16 text-center">
            <VideoCamera size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No rooms match these filters.</p>
            <button type="button" onClick={() => { setStatus('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          visible.map((r) => <RoomCard key={r.id} room={r} onEnd={end} />)
        )}
      </section>

      <p className="mt-4 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {base.length} · <button type="button" onClick={() => { setStatus('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{counts.live} live · {totalParticipants(base)} participants · {totalBandwidthMbps(base)} Mbps across {regionCount(base)} SFU regions.</>
        )}
      </p>
    </div>
  )
}

function RoomCard({ room, onEnd }: { room: RealtimeRoom; onEnd: (id: string) => void }) {
  const meta = STATUS_META[room.status]
  const active = room.status !== 'ended'
  const speaker = activeSpeaker(room.participantList)
  const bars = speaker ? meterBars(speaker.audioLevel) : 0
  return (
    <article className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
        <span className="text-[14px] font-semibold text-kumo-strong">{room.name}</span>
        <span className="text-[12px] text-kumo-subtle">{meta.label}</span>
        <span className="rounded bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium uppercase text-kumo-subtle">{room.region}</span>
        {active && (
          <button
            type="button"
            onClick={() => onEnd(room.id)}
            className="press ml-auto inline-flex shrink-0 cursor-pointer items-center rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            End
          </button>
        )}
      </div>
      <p className="mt-2 tabular-nums text-[11px] text-kumo-inactive">
        {room.participants} participant{room.participants === 1 ? '' : 's'} · {room.audioTracks} audio / {room.videoTracks} video · {room.bandwidthKbps} kbps · {room.durationMin}m
      </p>

      {room.participantList.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2.5">
          {/* Participant avatar row — initials; speaking ring + muted badge are graphical (names in the aria-label) */}
          <ul aria-label={`${room.participantList.length} participants`} className="flex items-center gap-1.5">
            {room.participantList.map((p) => (
              <li key={p.name}>
                <span
                  role="img"
                  aria-label={`${p.name}${p.role ? ` (${p.role})` : ''}${p.muted ? ', muted' : p.speaking ? ', speaking' : ''}`}
                  title={`${p.name}${p.role ? ` · ${p.role}` : ''}${p.muted ? ' · muted' : p.speaking ? ' · speaking' : ''}`}
                  className={`relative flex h-7 w-7 items-center justify-center rounded-full bg-kumo-tint text-[10px] font-semibold text-kumo-strong ${p.speaking ? 'ring-2 ring-kumo-success' : ''}`}
                >
                  {initials(p.name)}
                  {p.muted && (
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-kumo-base">
                      <MicrophoneSlash size={9} weight="fill" aria-hidden className="text-kumo-danger" />
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          {/* Live audio-level meter — the active speaker + a discrete level bar (graphical fill; name is neutral text) */}
          {speaker ? (
            <div className="flex items-center gap-2">
              <SpeakerHigh size={13} weight="bold" aria-hidden className="shrink-0 text-kumo-success" />
              <span className="text-[11px] text-kumo-default">{speaker.name} speaking</span>
              <span role="img" aria-label={`audio level ${speaker.audioLevel} of 100`} className="flex items-end gap-0.5">
                {Array.from({ length: 10 }).map((_, i) => (
                  <span key={i} className={`w-1 rounded-sm ${i < bars ? 'bg-kumo-success' : 'bg-kumo-line'}`} style={{ height: `${6 + i}px` }} />
                ))}
              </span>
            </div>
          ) : (
            active && <span className="text-[11px] text-kumo-inactive">No active speaker</span>
          )}
        </div>
      )}
    </article>
  )
}
