import { describe, expect, it } from 'vitest'
import {
  CUSTOMER_CODE,
  SAMPLE_LIVE_INPUTS,
  SAMPLE_VIDEOS,
  STATUSES,
  STATUS_META,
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
  thumbnailUrl,
  totalDuration,
  totalSize,
  totalViews,
} from './stream'

/**
 * Stream pure helpers — the derived logic behind the /stream demo surface. Extracted + unit-tested per
 * the "pure-logic unit test beats mutable-account verify" lesson: duration/byte formatting, counts,
 * totals, filtering and playback-URL composition are deterministic + provable here; the live surface is
 * covered by verify-a11y + verify-demo-surfaces.
 */

const mk = (status: VideoStatus, name: string, opts: Partial<StreamVideo> = {}): StreamVideo => ({
  uid: Math.random().toString(36).slice(2),
  name,
  status,
  durationSec: 0,
  sizeBytes: 0,
  width: 1920,
  height: 1080,
  views: 0,
  created: 't',
  requireSignedURLs: false,
  gadget: 'g',
  ...opts,
})

describe('formatBytes', () => {
  it('formats across units (1024-based)', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(72_400_000)).toBe('69.0 MB')
    expect(formatBytes(184_000_000)).toBe('175 MB') // >=100 of a unit → rounded, no decimal
    expect(formatBytes(1_240_000_000)).toBe('1.2 GB')
  })
})

describe('formatDuration', () => {
  it('formats m:ss under an hour', () => {
    expect(formatDuration(372)).toBe('6:12')
    expect(formatDuration(148)).toBe('2:28')
    expect(formatDuration(905)).toBe('15:05')
    expect(formatDuration(2715)).toBe('45:15')
  })
  it('formats h:mm:ss at/over an hour', () => {
    expect(formatDuration(3620)).toBe('1:00:20')
    expect(formatDuration(3661)).toBe('1:01:01')
  })
  it('is total — non-positive/NaN clamp to 0:00 (never NaN:NaN)', () => {
    expect(formatDuration(0)).toBe('0:00')
    expect(formatDuration(-5)).toBe('0:00')
    expect(formatDuration(Number.NaN)).toBe('0:00')
  })
})

describe('statusCounts', () => {
  it('counts videos by status', () => {
    const r = [mk('ready', 'a'), mk('ready', 'b'), mk('live', 'c'), mk('errored', 'd')]
    expect(statusCounts(r)).toEqual({ ready: 2, processing: 0, live: 1, errored: 1 })
  })
  it('matches the sample library (5 ready · 1 processing · 1 live · 1 errored)', () => {
    expect(statusCounts(SAMPLE_VIDEOS)).toEqual({ ready: 5, processing: 1, live: 1, errored: 1 })
  })
})

describe('totals', () => {
  it('sums duration, size + views', () => {
    const r = [mk('ready', 'a', { durationSec: 100, sizeBytes: 1000, views: 5 }), mk('ready', 'b', { durationSec: 50, sizeBytes: 24, views: 7 })]
    expect(totalDuration(r)).toBe(150)
    expect(totalSize(r)).toBe(1024)
    expect(totalViews(r)).toBe(12)
  })
})

describe('filterVideos', () => {
  const r = [
    mk('ready', 'keynote', { gadget: 'Media Orchestrator' }),
    mk('processing', 'testimonial', { gadget: 'Press Kit' }),
    mk('live', 'standup', { gadget: 'Team Room' }),
    mk('ready', 'demo', { gadget: 'Media Orchestrator' }),
  ]
  it("status 'all' + empty query returns everything, order preserved", () => {
    expect(filterVideos(r, 'all', '')).toHaveLength(4)
    expect(filterVideos(r, 'all', '')[0].name).toBe('keynote')
  })
  it('filters by exact status', () => {
    expect(filterVideos(r, 'ready', '')).toHaveLength(2)
    expect(filterVideos(r, 'live', '').map((x) => x.name)).toEqual(['standup'])
  })
  it('query matches name + gadget case-insensitively', () => {
    expect(filterVideos(r, 'all', 'STANDUP')).toHaveLength(1)
    expect(filterVideos(r, 'all', 'orchestrator').map((x) => x.name)).toEqual(['keynote', 'demo'])
  })
  it('combines status + query (AND)', () => {
    expect(filterVideos(r, 'ready', 'demo')).toHaveLength(1)
    expect(filterVideos(r, 'processing', 'keynote')).toHaveLength(0)
  })
})

describe('playback URL composition (real cloudflarestream.com shapes — useful even on sample data)', () => {
  const uid = 'a1b2c3d4e5f60718'
  it('composes HLS / DASH / iframe / thumbnail URLs', () => {
    const base = `https://customer-${CUSTOMER_CODE}.cloudflarestream.com/${uid}`
    expect(hlsUrl(CUSTOMER_CODE, uid)).toBe(`${base}/manifest/video.m3u8`)
    expect(dashUrl(CUSTOMER_CODE, uid)).toBe(`${base}/manifest/video.mpd`)
    expect(iframeUrl(CUSTOMER_CODE, uid)).toBe(`${base}/iframe`)
    expect(thumbnailUrl(CUSTOMER_CODE, uid)).toBe(`${base}/thumbnails/thumbnail.jpg`)
  })
})

describe('ingestUrl (live-input endpoints)', () => {
  it('maps each protocol to its real Cloudflare Stream Live host', () => {
    expect(ingestUrl('RTMPS')).toBe('rtmps://live.cloudflare.com:443/live/')
    expect(ingestUrl('SRT')).toBe('srt://live.cloudflare.com:778')
    expect(ingestUrl('WebRTC')).toContain('cloudflarestream.com/webrtc/publish')
  })
})

describe('metadata + sample data', () => {
  it('has a bg-kumo dot + label for every status', () => {
    for (const s of STATUSES) {
      expect(STATUS_META[s].dot).toMatch(/^bg-kumo-/)
      expect(STATUS_META[s].label.length).toBeGreaterThan(0)
    }
  })
  it('the sample library covers every status (no dead filter)', () => {
    const c = statusCounts(SAMPLE_VIDEOS)
    for (const s of STATUSES) expect(c[s]).toBeGreaterThan(0)
  })
  it('a live video has 0 duration/size (nothing recorded yet) but is still listed', () => {
    const live = SAMPLE_VIDEOS.find((v) => v.status === 'live')
    expect(live).toBeTruthy()
    expect(live!.durationSec).toBe(0)
  })
  it('has at least one live input per protocol family', () => {
    expect(SAMPLE_LIVE_INPUTS.length).toBeGreaterThan(0)
    expect(SAMPLE_LIVE_INPUTS.some((i) => i.protocol === 'RTMPS')).toBe(true)
  })
})

describe('summarizeStreamOwners (DEPTH — the live "your workspaces delivering video" band off listWorkspaces)', () => {
  it('reads "loading" before the RPC resolves (never a misleading 0)', () => {
    const s = summarizeStreamOwners(null, false)
    expect(s.state).toBe('loading')
    expect(s.headline).toMatch(/checking/i)
  })
  it('reads "unavailable" when the RPC failed (null after load) — not "0 workspaces"', () => {
    const s = summarizeStreamOwners(null, true)
    expect(s.state).toBe('unavailable')
    expect(s.headline).toMatch(/unavailable/i)
  })
  it('reads "empty" when the account has no gadgets yet', () => {
    const s = summarizeStreamOwners([], true)
    expect(s.state).toBe('empty')
    expect(s.headline).toMatch(/no workspaces/i)
  })
  it('singular noun for exactly one gadget (the ba-e2e account case)', () => {
    const s = summarizeStreamOwners([{ title: 'lead-scorer' }], true)
    expect(s.state).toBe('running')
    expect(s.headline).toBe('1 workspace delivering video')
    expect(s.sub).toBe('lead-scorer')
  })
  it('plural noun + " · "-joined names for several gadgets', () => {
    const s = summarizeStreamOwners([{ title: 'a' }, { title: 'b' }, { title: 'c' }], true)
    expect(s.headline).toBe('3 workspaces delivering video')
    expect(s.sub).toBe('a · b · c')
  })
  it('shows at most 4 names then "+N more" (never an unbounded wall of titles)', () => {
    const s = summarizeStreamOwners(
      [{ title: 'a' }, { title: 'b' }, { title: 'c' }, { title: 'd' }, { title: 'e' }, { title: 'f' }], true,
    )
    expect(s.headline).toBe('6 workspaces delivering video')
    expect(s.sub).toBe('a · b · c · d +2 more')
  })
  it('falls back to a generic sub when every title is blank (never an empty line)', () => {
    const s = summarizeStreamOwners([{ title: '' }, { title: '' }], true)
    expect(s.state).toBe('running')
    expect(s.sub).toBe('Your workspaces, each able to stream video')
  })
})
