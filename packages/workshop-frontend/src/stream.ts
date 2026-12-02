/**
 * Stream data model + pure helpers (the Cloudflare Stream surface — the ResourcesPanel "Stream" card:
 * "Upload, encode + deliver video from the edge"). Cloudflare Stream stores one upload, transcodes it,
 * and serves adaptive HLS/DASH over the `cloudflarestream.com` CDN (plus a drop-in `/iframe` player and
 * live RTMPS/SRT/WebRTC inputs). This surface lists the stored videos (name · status · duration · size ·
 * views) with a status filter + search, and a per-video detail with a player placeholder + copyable
 * playback URLs. The route (routes/stream.tsx) is a thin view over this; the derived logic (duration/
 * byte formatting, counts, filtering, URL composition) is pure + unit-proven in stream.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE videos (clearly labeled "sample"); the live bridge (the Cloudflare Stream
 * API for real uploads, encoding + playback) is a later slice.
 */

export type VideoStatus = 'ready' | 'processing' | 'live' | 'errored'

// Accent on the DOT (graphical); labels render in neutral text (AA both themes — small colored text
// fails light-mode contrast, see memory kumo-accent-text-not-aa-in-light).
export const STATUS_META: Record<VideoStatus, { label: string; dot: string }> = {
  ready: { label: 'Ready', dot: 'bg-kumo-success' },
  processing: { label: 'Processing', dot: 'bg-kumo-warning' },
  live: { label: 'Live', dot: 'bg-kumo-brand' },
  errored: { label: 'Errored', dot: 'bg-kumo-danger' },
}

export const STATUSES: VideoStatus[] = ['ready', 'processing', 'live', 'errored']

/** The account's Stream customer code — the stable subdomain segment in every cloudflarestream.com URL. Sample. */
export const CUSTOMER_CODE = 'z8a1b2c3d4demoCode'

export type StreamVideo = {
  uid: string
  name: string
  status: VideoStatus
  durationSec: number // 0 for a live input with no VOD yet
  sizeBytes: number
  width: number
  height: number
  views: number
  created: string // relative, e.g. "2h ago"
  requireSignedURLs: boolean
  gadget: string // the gadget that uploaded it
}

/** A Cloudflare Stream LIVE INPUT — an ingest endpoint (RTMPS/SRT/WebRTC) that restreams to HLS/DASH. */
export type LiveInput = {
  uid: string
  name: string
  state: 'connected' | 'idle'
  protocol: 'RTMPS' | 'SRT' | 'WebRTC'
  created: string
}

/** Human-readable bytes (1024-based). Pure + deterministic (unit-tested). */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let v = bytes / 1024
  let i = 0
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++ }
  return `${v >= 100 ? Math.round(v) : v.toFixed(1)} ${units[i]}`
}

/** Seconds → "h:mm:ss" (or "m:ss" under an hour). Pure + total — negatives/NaN clamp to "0:00". */
export function formatDuration(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec <= 0) return '0:00'
  const s = Math.floor(totalSec % 60)
  const m = Math.floor((totalSec / 60) % 60)
  const h = Math.floor(totalSec / 3600)
  const mm = String(m).padStart(h > 0 ? 2 : 1, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

/** Count videos by status (for the stat strip + per-status filter counts). Pure. */
export function statusCounts(videos: StreamVideo[]): Record<VideoStatus, number> {
  const counts = { ready: 0, processing: 0, live: 0, errored: 0 } as Record<VideoStatus, number>
  for (const v of videos) counts[v.status]++
  return counts
}

/** Total playable duration across all videos (seconds). Pure. */
export function totalDuration(videos: StreamVideo[]): number {
  return videos.reduce((n, v) => n + v.durationSec, 0)
}

/** Total stored bytes across all videos. Pure. */
export function totalSize(videos: StreamVideo[]): number {
  return videos.reduce((n, v) => n + v.sizeBytes, 0)
}

/** Total views across all videos. Pure. */
export function totalViews(videos: StreamVideo[]): number {
  return videos.reduce((n, v) => n + v.views, 0)
}

/**
 * Filter by status ('all' = no status filter) + a free-text query (case-insensitive substring over
 * name + gadget). Order preserved. Pure — the interactive library runs entirely through this.
 */
export function filterVideos(videos: StreamVideo[], status: VideoStatus | 'all', query: string): StreamVideo[] {
  const q = query.trim().toLowerCase()
  return videos.filter((v) => {
    if (status !== 'all' && v.status !== status) return false
    if (!q) return true
    return `${v.name} ${v.gadget}`.toLowerCase().includes(q)
  })
}

/** The HLS adaptive playback manifest URL — the exact shape Cloudflare Stream serves. Copyable + real. Pure. */
export function hlsUrl(customerCode: string, uid: string): string {
  return `https://customer-${customerCode}.cloudflarestream.com/${uid}/manifest/video.m3u8`
}

/** The DASH adaptive playback manifest URL. Pure. */
export function dashUrl(customerCode: string, uid: string): string {
  return `https://customer-${customerCode}.cloudflarestream.com/${uid}/manifest/video.mpd`
}

/** The drop-in `<iframe>` player URL. Pure. */
export function iframeUrl(customerCode: string, uid: string): string {
  return `https://customer-${customerCode}.cloudflarestream.com/${uid}/iframe`
}

/** The auto-generated thumbnail URL. Pure. */
export function thumbnailUrl(customerCode: string, uid: string): string {
  return `https://customer-${customerCode}.cloudflarestream.com/${uid}/thumbnails/thumbnail.jpg`
}

/** A minimal gadget shape — only what the live DEPTH band reads (from listWorkspaces). */
export type GadgetLike = { title: string }

export type StreamOwnersSummary = {
  headline: string
  sub: string
  state: 'loading' | 'unavailable' | 'empty' | 'running'
}

/**
 * Summarize the user's REAL gadgets (AuthenticatedApi.listWorkspaces) into the live DEPTH band that deepens
 * this surface's sample library: each gadget can upload + deliver video, so these are the workspaces
 * whose videos you'd actually see here (vs the SAMPLE videos below). The VIDEO-DELIVERY lens on the
 * user's workspaces — DISTINCT from /storage's STORE lens + /images' IMAGE lens on the same gadgets.
 * Fail-soft: loading / unavailable (null after load — never a misleading "0") / empty / running (N +
 * up-to-4 names + "+N more"). Pure (same band shape as summarizeImageOwners); the sample library stays sample.
 */
export function summarizeStreamOwners(gadgets: GadgetLike[] | null, loaded: boolean): StreamOwnersSummary {
  if (!loaded) return { headline: 'Checking your workspaces…', sub: 'Reading the gadgets that deliver video', state: 'loading' }
  if (!gadgets) return { headline: 'Video owners unavailable', sub: 'Could not read your workspaces right now', state: 'unavailable' }
  if (gadgets.length === 0) return { headline: 'No workspaces yet', sub: 'Build a gadget — it can upload + stream video', state: 'empty' }
  const names = gadgets.map((g) => g.title).filter(Boolean)
  const shown = names.slice(0, 4).join(' · ')
  const extra = names.length > 4 ? ` +${names.length - 4} more` : ''
  const noun = gadgets.length === 1 ? 'workspace' : 'workspaces'
  return { headline: `${gadgets.length} ${noun} delivering video`, sub: `${shown}${extra}` || 'Your workspaces, each able to stream video', state: 'running' }
}

export const SAMPLE_VIDEOS: StreamVideo[] = [
  { uid: 'a1b2c3d4e5f60718', name: 'product-launch-keynote.mp4', status: 'ready', durationSec: 2715, sizeBytes: 1_240_000_000, width: 1920, height: 1080, views: 48_210, created: '2d ago', requireSignedURLs: false, gadget: 'Media Orchestrator' },
  { uid: 'b2c3d4e5f6071829', name: 'onboarding-walkthrough.mp4', status: 'ready', durationSec: 372, sizeBytes: 184_000_000, width: 1920, height: 1080, views: 9_044, created: '5d ago', requireSignedURLs: false, gadget: 'Docs Agent' },
  { uid: 'c3d4e5f607182930', name: 'weekly-standup-2026-10-08', status: 'live', durationSec: 0, sizeBytes: 0, width: 1280, height: 720, views: 37, created: 'just now', requireSignedURLs: true, gadget: 'Team Room' },
  { uid: 'd4e5f60718293041', name: 'customer-testimonial-acme.mp4', status: 'processing', durationSec: 0, sizeBytes: 612_000_000, width: 3840, height: 2160, views: 0, created: '12m ago', requireSignedURLs: false, gadget: 'Press Kit' },
  { uid: 'e5f6071829304152', name: 'feature-demo-transforms.mp4', status: 'ready', durationSec: 148, sizeBytes: 72_400_000, width: 1920, height: 1080, views: 2_190, created: '1w ago', requireSignedURLs: false, gadget: 'Media Orchestrator' },
  { uid: 'f607182930415263', name: 'investor-update-q3.mp4', status: 'ready', durationSec: 905, sizeBytes: 441_000_000, width: 1920, height: 1080, views: 318, created: '3w ago', requireSignedURLs: true, gadget: 'Billing' },
  { uid: '0718293041526374', name: 'broken-upload-reencode.mov', status: 'errored', durationSec: 0, sizeBytes: 98_000_000, width: 0, height: 0, views: 0, created: '1d ago', requireSignedURLs: false, gadget: 'Media Orchestrator' },
  { uid: '1829304152637485', name: 'podcast-ep12-video.mp4', status: 'ready', durationSec: 3620, sizeBytes: 1_980_000_000, width: 1920, height: 1080, views: 5_521, created: '2w ago', requireSignedURLs: false, gadget: 'Podcast Studio' },
]

export const SAMPLE_LIVE_INPUTS: LiveInput[] = [
  { uid: 'li_9f8e7d6c5b4a', name: 'Team Room (standup)', state: 'connected', protocol: 'RTMPS', created: '20m ago' },
  { uid: 'li_1a2b3c4d5e6f', name: 'Webinar ingest', state: 'idle', protocol: 'SRT', created: '1w ago' },
  { uid: 'li_abc123def456', name: 'Browser camera (WebRTC)', state: 'idle', protocol: 'WebRTC', created: '3d ago' },
]

/** The RTMPS ingest endpoint every live input publishes to (the real Cloudflare Stream Live host). Pure. */
export function ingestUrl(protocol: LiveInput['protocol']): string {
  if (protocol === 'SRT') return 'srt://live.cloudflare.com:778'
  if (protocol === 'WebRTC') return 'https://customer-' + CUSTOMER_CODE + '.cloudflarestream.com/webrtc/publish'
  return 'rtmps://live.cloudflare.com:443/live/'
}
