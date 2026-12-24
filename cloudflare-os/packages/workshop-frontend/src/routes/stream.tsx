import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowSquareOut,
  Broadcast,
  Check,
  Copy,
  Lock,
  MagnifyingGlass,
  Play,
  VideoCamera,
} from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import { useAuthenticatedApi } from '../AuthContext'
import {
  CUSTOMER_CODE,
  SAMPLE_LIVE_INPUTS,
  SAMPLE_VIDEOS,
  STATUSES,
  STATUS_META,
  type GadgetLike,
  type StreamVideo,
  type VideoStatus,
  dashUrl,
  filterVideos,
  formatBytes,
  formatDuration,
  hlsUrl,
  iframeUrl,
  ingestUrl,
  statusCounts,
  summarizeStreamOwners,
  totalDuration,
  totalSize,
  totalViews,
} from '../stream'

/**
 * Stream — the Cloudflare Stream surface (the ResourcesPanel "Stream" card): upload once, let CF encode
 * to adaptive HLS/DASH, and deliver over the cloudflarestream.com CDN (plus a drop-in iframe player and
 * live RTMPS/SRT/WebRTC inputs). A filterable video library (status pills + search, pure `filterVideos`)
 * → per-video detail with a player placeholder + copyable playback URLs (the signature interaction), and
 * a live-inputs strip.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE videos; the live bridge (the Cloudflare Stream API) is a
 * later slice. Derived logic (duration/byte formatting, counts, filtering, URL composition) unit-proven
 * in stream.test.ts.
 */
export const Route = createFileRoute('/stream')({
  component: StreamPage,
})

function StreamPage() {
  useDocumentTitle('Stream')
  const { authenticatedApi } = useAuthenticatedApi()
  const [status, setStatus] = useState<VideoStatus | 'all'>('all')
  const [query, setQuery] = useState('')
  const [selectedUid, setSelectedUid] = useState(SAMPLE_VIDEOS[0].uid)

  // DEPTH: the live "your workspaces delivering video" band — the user's REAL gadgets (listWorkspaces),
  // fail-soft. Deepens the sample library below (augment-not-replace). Pure summary (summarizeStreamOwners).
  const [liveGadgets, setLiveGadgets] = useState<GadgetLike[] | null>(null)
  const [gadgetsLoaded, setGadgetsLoaded] = useState(false)
  useEffect(() => {
    let cancelled = false
    authenticatedApi
      .listWorkspaces()
      .then((g) => {
        if (!cancelled) {
          setLiveGadgets(g.map((x) => ({ title: x.title })))
          setGadgetsLoaded(true)
        }
      })
      .catch(() => {
        if (!cancelled) setGadgetsLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [authenticatedApi])
  const liveOwners = summarizeStreamOwners(liveGadgets, gadgetsLoaded)

  const counts = useMemo(() => statusCounts(SAMPLE_VIDEOS), [])
  const visible = useMemo(() => filterVideos(SAMPLE_VIDEOS, status, query), [status, query])
  const selected = useMemo(
    () => visible.find((v) => v.uid === selectedUid) ?? visible[0] ?? SAMPLE_VIDEOS.find((v) => v.uid === selectedUid) ?? SAMPLE_VIDEOS[0],
    [visible, selectedUid],
  )

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Videos', value: String(SAMPLE_VIDEOS.length) },
    { label: 'Runtime', value: formatDuration(totalDuration(SAMPLE_VIDEOS)) },
    { label: 'Stored', value: formatBytes(totalSize(SAMPLE_VIDEOS)) },
    { label: 'Views', value: totalViews(SAMPLE_VIDEOS).toLocaleString() },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Stream"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Stream</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Upload once, encode to adaptive HLS/DASH, and deliver video from the edge — Cloudflare Stream over the cloudflarestream.com CDN.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <VideoCamera size={13} weight="bold" className="text-kumo-brand" />
          Live workspaces · sample videos
        </span>
      </header>

      {/* DEPTH: the LIVE band — the user's REAL gadgets (listWorkspaces). AA-safe: brand dot is graphical;
          "Live" is a neutral high-contrast token (per kumo-accent-text-not-aa). */}
      <section aria-label="Live video owners" className="mb-4 rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" aria-hidden />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· your workspaces delivering video · sample library below</span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-[18px] font-semibold leading-none text-kumo-strong">{liveOwners.headline}</p>
          <p className="text-[12px] text-kumo-subtle">{liveOwners.sub}</p>
        </div>
      </section>

      {/* Stat strip */}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {headline.map((s) => (
          <li key={s.label} className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <p className="flex items-center gap-1.5 text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">{s.label}</p>
            <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.6px] tabular-nums text-kumo-strong">{s.value}</p>
          </li>
        ))}
      </ul>

      {/* Controls: status filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
          <FilterPill label="All" count={SAMPLE_VIDEOS.length} active={status === 'all'} onClick={() => setStatus('all')} />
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
            placeholder="Search video or gadget…"
            aria-label="Search videos"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Video library (tile gallery) */}
        <section aria-label="Video library" className="min-w-0">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-6 py-16 text-center">
              <VideoCamera size={24} weight="light" className="text-kumo-inactive" />
              <p className="text-[13px] text-kumo-subtle">No videos match.</p>
              <button type="button" onClick={() => { setStatus('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {visible.map((v) => {
                const meta = STATUS_META[v.status]
                const active = v.uid === selected.uid
                return (
                  <li key={v.uid}>
                    <button
                      type="button"
                      onClick={() => setSelectedUid(v.uid)}
                      aria-pressed={active}
                      aria-label={`Video: ${v.name}`}
                      className={`press group flex w-full flex-col overflow-hidden rounded-xl border text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${active ? 'border-kumo-brand bg-kumo-fill' : 'border-kumo-line bg-kumo-base hover:bg-kumo-fill/60'}`}
                    >
                      {/* Honest thumbnail placeholder — we never fetch/fake frames for a sample video. */}
                      <span className="relative flex aspect-video items-center justify-center bg-gradient-to-br from-kumo-brand/15 via-kumo-base to-kumo-base">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-kumo-base/80 text-kumo-brand shadow-sm">
                          <Play size={18} weight="fill" />
                        </span>
                        {v.status === 'live' ? (
                          <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded bg-kumo-brand px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-kumo-inverse">
                            <Broadcast size={9} weight="bold" /> Live
                          </span>
                        ) : (
                          <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded bg-kumo-base/90 px-1.5 py-0.5 text-[9px] font-medium text-kumo-default">
                            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden /> {meta.label}
                          </span>
                        )}
                        {v.durationSec > 0 && (
                          <span className="absolute bottom-1.5 right-1.5 rounded bg-kumo-base/90 px-1.5 py-0.5 text-[9px] font-semibold tabular-nums text-kumo-default">
                            {formatDuration(v.durationSec)}
                          </span>
                        )}
                        {v.requireSignedURLs && (
                          <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-kumo-base/90 text-kumo-brand" aria-hidden>
                            <Lock size={11} weight="bold" />
                          </span>
                        )}
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5 px-2.5 py-2">
                        <span className="truncate text-[12px] font-medium text-kumo-default">{v.name}</span>
                        <span className="truncate text-[10px] text-kumo-inactive">
                          {v.gadget} · {v.views.toLocaleString()} views{v.sizeBytes > 0 ? ` · ${formatBytes(v.sizeBytes)}` : ''}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}

          {/* Live inputs */}
          <section aria-label="Live inputs" className="mt-4 rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <div className="flex items-center gap-1.5">
              <Broadcast size={14} weight="bold" className="text-kumo-brand" />
              <h2 className="text-[13px] font-semibold text-kumo-strong">Live inputs</h2>
              <span className="rounded-full border border-kumo-line bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">Preview · sample</span>
            </div>
            <ul className="mt-3 flex flex-col gap-1.5">
              {SAMPLE_LIVE_INPUTS.map((i) => (
                <li key={i.uid} className="flex items-center gap-2.5 rounded-lg border border-kumo-line/60 px-3 py-2">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${i.state === 'connected' ? 'bg-kumo-brand' : 'bg-kumo-inactive'}`} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-medium text-kumo-default">{i.name}</span>
                    <span className="block truncate font-mono text-[10px] text-kumo-inactive">{i.protocol} · {ingestUrl(i.protocol)}</span>
                  </span>
                  <span className="shrink-0 text-[11px] font-medium text-kumo-subtle">{i.state === 'connected' ? 'Connected' : 'Idle'}</span>
                </li>
              ))}
            </ul>
          </section>
        </section>

        {/* Selected video detail */}
        <VideoDetail key={selected.uid} video={selected} />
      </div>
    </div>
  )
}

/**
 * The selected-video detail — a 16:9 player placeholder (honest "sample · no stream fetched"), the
 * metadata (status · duration · resolution · size · views · created) and the playback URLs (HLS · DASH ·
 * iframe · thumbnail), each with a copy button (the signature interaction — the real cloudflarestream.com
 * shapes, useful even on sample data), with a transient cyan confirmation.
 */
function VideoDetail({ video }: { video: StreamVideo }) {
  const meta = STATUS_META[video.status]
  const [copied, setCopied] = useState<string | null>(null)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setCopied(null)
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
    }
  }, [video])

  const copy = useCallback(async (key: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(key)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(null), 1800)
    } catch {
      // Clipboard can be unavailable (insecure context / denied) — fail quietly; the URL stays visible.
    }
  }, [])

  const resolution = video.width > 0 && video.height > 0 ? `${video.width}×${video.height}` : '—'
  const stats = [
    { label: 'Status', value: meta.label },
    { label: 'Duration', value: video.durationSec > 0 ? formatDuration(video.durationSec) : (video.status === 'live' ? 'Live' : '—') },
    { label: 'Resolution', value: resolution },
    { label: 'Views', value: video.views.toLocaleString() },
  ]
  const urls = [
    { key: 'hls', label: 'HLS (.m3u8)', url: hlsUrl(CUSTOMER_CODE, video.uid) },
    { key: 'dash', label: 'DASH (.mpd)', url: dashUrl(CUSTOMER_CODE, video.uid) },
    { key: 'iframe', label: 'Embed iframe', url: iframeUrl(CUSTOMER_CODE, video.uid) },
  ]

  return (
    <aside aria-label={`Video: ${video.name}`} className="flex min-w-0 flex-col gap-4 self-start rounded-2xl border border-kumo-line bg-kumo-base p-5">
      <div className="min-w-0">
        <h2 className="truncate text-[15px] font-semibold tracking-[-0.2px] text-kumo-strong">{video.name}</h2>
        <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-kumo-subtle">
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
          {meta.label} · uploaded by {video.gadget} · {video.created}
        </p>
      </div>

      {/* Honest 16:9 player placeholder */}
      <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-xl border border-kumo-line bg-gradient-to-br from-kumo-brand/10 via-kumo-base to-kumo-base">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-kumo-base/80 text-kumo-brand shadow-sm">
            <Play size={22} weight="fill" />
          </span>
          <p className="text-[11px] text-kumo-inactive">
            {video.status === 'live' ? 'Live sample · no stream fetched' : video.status === 'processing' ? 'Encoding · no playback yet' : 'Sample video · no stream fetched'}
          </p>
        </div>
      </div>

      {/* Metadata */}
      <ul className="grid grid-cols-4 gap-2 border-t border-kumo-line pt-3">
        {stats.map((s) => (
          <li key={s.label}>
            <p className="text-[11px] font-medium text-kumo-subtle">{s.label}</p>
            <p className="mt-1 truncate text-[14px] font-semibold tabular-nums leading-none text-kumo-strong">{s.value}</p>
          </li>
        ))}
      </ul>

      {/* Access posture */}
      <div className="flex items-center gap-1.5 rounded-lg bg-kumo-tint px-2.5 py-1.5 text-[11px] text-kumo-default">
        <Lock size={12} weight="bold" className={video.requireSignedURLs ? 'text-kumo-brand' : 'text-kumo-inactive'} />
        {video.requireSignedURLs ? 'Private — playback requires a signed token.' : 'Public — anyone with the playback URL can watch.'}
      </div>

      {/* Playback URLs */}
      <div className="border-t border-kumo-line pt-3">
        <div className="flex items-center gap-1.5">
          <ArrowSquareOut size={14} weight="bold" className="text-kumo-brand" />
          <h3 className="text-[13px] font-semibold text-kumo-strong">Playback</h3>
          <span className="rounded-full border border-kumo-line bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">Preview · sample</span>
        </div>
        <ul className="mt-3 flex flex-col gap-1.5" aria-label={`Playback URLs for ${video.name}`}>
          {urls.map((u) => {
            const isCopied = copied === u.key
            return (
              <li key={u.key} className="flex items-center gap-2 rounded-lg border border-kumo-line/60 px-2.5 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-medium text-kumo-default">{u.label}</span>
                  <span className="mt-0.5 block truncate font-mono text-[10px] text-kumo-inactive">{u.url}</span>
                </span>
                <button
                  type="button"
                  onClick={() => copy(u.key, u.url)}
                  aria-label={`Copy ${u.label} URL`}
                  className={`press inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${isCopied ? 'bg-kumo-brand/15 text-kumo-brand' : 'bg-kumo-tint text-kumo-default hover:bg-kumo-line'}`}
                >
                  {isCopied ? <Check size={12} weight="bold" /> : <Copy size={12} weight="bold" />}
                  <span className="min-w-[5ch] text-left">{isCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <p className="mt-2.5 text-[11px] text-kumo-inactive">Sample video — the live Cloudflare Stream upload + playback bridge is a later slice.</p>
      </div>
    </aside>
  )
}
