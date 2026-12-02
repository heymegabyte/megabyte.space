import { describe, expect, it } from 'vitest'
import {
  ACCOUNT_HASH,
  CF_VARIANTS,
  DEFAULT_TRANSFORM,
  FORMATS,
  FORMAT_META,
  NEAR_LIMIT_PERCENT,
  SAMPLE_IMAGES,
  TRANSFORM_FITS,
  TRANSFORM_FORMATS,
  type CfImage,
  type ImageFormat,
  aspectRatio,
  clampQuality,
  deliveryUrl,
  describeTransform,
  filterImages,
  formatBytes,
  formatCounts,
  signedCount,
  summarizeImageOwners,
  totalSize,
  transformParams,
  transformUrl,
} from './images'

/**
 * Images pure helpers — the derived logic behind the /images demo surface. Extracted + unit-tested per
 * the "pure-logic unit test beats mutable-account verify" lesson: byte/ratio formatting, counts, totals,
 * filtering and delivery-URL composition are deterministic + provable here; the live surface is covered
 * by verify-a11y + verify-demo-surfaces.
 */

const mk = (format: ImageFormat, filename: string, opts: Partial<CfImage> = {}): CfImage => ({
  id: Math.random().toString(36).slice(2),
  filename,
  folder: 'f',
  format,
  width: 100,
  height: 100,
  sizeBytes: 0,
  uploaded: 't',
  requireSignedURLs: false,
  gadget: 'g',
  ...opts,
})

describe('formatBytes', () => {
  it('formats across units (1024-based)', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(8_200)).toBe('8.0 KB')
    expect(formatBytes(842_000)).toBe('822 KB') // >=100 of a unit → rounded, no decimal
    expect(formatBytes(1_500_000)).toBe('1.4 MB')
  })
  it('rounds (no decimal) at >=100 of a unit', () => {
    expect(formatBytes(318_400)).toBe('311 KB')
    expect(formatBytes(211_900)).toBe('207 KB')
  })
})

describe('aspectRatio', () => {
  it('reduces to lowest terms', () => {
    expect(aspectRatio(1920, 1080)).toBe('16:9')
    expect(aspectRatio(1200, 630)).toBe('40:21')
    expect(aspectRatio(512, 512)).toBe('1:1')
    expect(aspectRatio(1536, 2048)).toBe('3:4')
  })
  it('is total — a non-positive dimension never divides by zero', () => {
    expect(aspectRatio(0, 100)).toBe('—')
    expect(aspectRatio(100, 0)).toBe('—')
    expect(aspectRatio(-4, 3)).toBe('—')
  })
})

describe('formatCounts', () => {
  it('counts images by format', () => {
    const r = [mk('webp', 'a'), mk('webp', 'b'), mk('png', 'c'), mk('avif', 'd')]
    expect(formatCounts(r)).toEqual({ webp: 2, avif: 1, png: 1, jpeg: 0, gif: 0, svg: 0 })
  })
  it('covers every format across the sample gallery', () => {
    const c = formatCounts(SAMPLE_IMAGES)
    for (const f of FORMATS) expect(c[f]).toBeGreaterThan(0)
  })
})

describe('totalSize', () => {
  it('sums the original bytes across images', () => {
    expect(totalSize([mk('webp', 'a', { sizeBytes: 1000 }), mk('png', 'b', { sizeBytes: 24 })])).toBe(1024)
  })
})

describe('signedCount', () => {
  it('counts images that require signed URLs', () => {
    expect(signedCount([mk('webp', 'a', { requireSignedURLs: true }), mk('png', 'b'), mk('jpeg', 'c', { requireSignedURLs: true })])).toBe(2)
  })
  it('counts the sample images behind signed URLs (3 private)', () => {
    expect(signedCount(SAMPLE_IMAGES)).toBe(3)
  })
})

describe('filterImages', () => {
  const r = [
    mk('webp', 'landing-nebula', { folder: 'heroes', gadget: 'Media Orchestrator' }),
    mk('png', 'og-card', { folder: 'social', gadget: 'Media Orchestrator' }),
    mk('jpeg', 'portrait', { folder: 'avatars', gadget: 'Inbox Agent' }),
    mk('webp', 'onboarding', { folder: 'docs', gadget: 'Docs Agent' }),
  ]
  it("format 'all' + empty query returns everything, order preserved", () => {
    expect(filterImages(r, 'all', '')).toHaveLength(4)
    expect(filterImages(r, 'all', '')[0].filename).toBe('landing-nebula')
  })
  it('filters by exact format', () => {
    expect(filterImages(r, 'webp', '')).toHaveLength(2)
    expect(filterImages(r, 'png', '').map((x) => x.filename)).toEqual(['og-card'])
  })
  it('query matches filename + folder + gadget case-insensitively', () => {
    expect(filterImages(r, 'all', 'HEROES')).toHaveLength(1)
    expect(filterImages(r, 'all', 'agent').map((x) => x.filename)).toEqual(['portrait', 'onboarding'])
  })
  it('combines format + query (AND)', () => {
    expect(filterImages(r, 'webp', 'docs')).toHaveLength(1)
    expect(filterImages(r, 'png', 'avatars')).toHaveLength(0)
  })
})

describe('deliveryUrl (the imagedelivery.net CDN URL — real shape, useful even on sample data)', () => {
  it('composes https://imagedelivery.net/<hash>/<id>/<variant>', () => {
    expect(deliveryUrl('kQ8h2Lf0DEMOhashZ9', 'a1f3e7c9', 'public')).toBe('https://imagedelivery.net/kQ8h2Lf0DEMOhashZ9/a1f3e7c9/public')
    expect(deliveryUrl(ACCOUNT_HASH, 'b2048d61', 'thumbnail')).toBe(`https://imagedelivery.net/${ACCOUNT_HASH}/b2048d61/thumbnail`)
  })
})

describe('CF_VARIANTS + metadata', () => {
  it('has a non-empty variant set with a stable "public" default', () => {
    expect(CF_VARIANTS.length).toBeGreaterThan(0)
    expect(CF_VARIANTS.some((v) => v.name === 'public')).toBe(true)
  })
  it('every variant has a positive width + a valid fit', () => {
    const fits = new Set(['scale-down', 'contain', 'cover', 'crop', 'pad'])
    for (const v of CF_VARIANTS) {
      expect(v.width).toBeGreaterThan(0)
      expect(fits.has(v.fit)).toBe(true)
      if (v.height !== null) expect(v.height).toBeGreaterThan(0)
    }
  })
  it('has a bg-kumo dot + label for every format', () => {
    for (const f of FORMATS) {
      expect(FORMAT_META[f].dot).toMatch(/^bg-kumo-/)
      expect(FORMAT_META[f].label.length).toBeGreaterThan(0)
    }
  })
})

describe('summarizeImageOwners (DEPTH — the live "your workspaces delivering images" band off listWorkspaces)', () => {
  it('reads "loading" before the RPC resolves (never a misleading 0)', () => {
    const s = summarizeImageOwners(null, false)
    expect(s.state).toBe('loading')
    expect(s.headline).toMatch(/checking/i)
  })
  it('reads "unavailable" when the RPC failed (null after load) — not "0 workspaces"', () => {
    const s = summarizeImageOwners(null, true)
    expect(s.state).toBe('unavailable')
    expect(s.headline).toMatch(/unavailable/i)
  })
  it('reads "empty" when the account has no gadgets yet', () => {
    const s = summarizeImageOwners([], true)
    expect(s.state).toBe('empty')
    expect(s.headline).toMatch(/no workspaces/i)
  })
  it('singular noun for exactly one gadget (the ba-e2e account case)', () => {
    const s = summarizeImageOwners([{ title: 'lead-scorer' }], true)
    expect(s.state).toBe('running')
    expect(s.headline).toBe('1 workspace delivering images')
    expect(s.sub).toBe('lead-scorer')
  })
  it('plural noun + " · "-joined names for several gadgets', () => {
    const s = summarizeImageOwners([{ title: 'a' }, { title: 'b' }, { title: 'c' }], true)
    expect(s.headline).toBe('3 workspaces delivering images')
    expect(s.sub).toBe('a · b · c')
  })
  it('shows at most 4 names then "+N more" (never an unbounded wall of titles)', () => {
    const s = summarizeImageOwners(
      [{ title: 'a' }, { title: 'b' }, { title: 'c' }, { title: 'd' }, { title: 'e' }, { title: 'f' }], true,
    )
    expect(s.headline).toBe('6 workspaces delivering images')
    expect(s.sub).toBe('a · b · c · d +2 more')
  })
  it('falls back to a generic sub when every title is blank (never an empty line)', () => {
    const s = summarizeImageOwners([{ title: '' }, { title: '' }], true)
    expect(s.state).toBe('running')
    expect(s.sub).toBe('Your workspaces, each able to deliver images')
  })
})

describe('SAMPLE_IMAGES (the gallery data)', () => {
  it('covers every format (the per-format filter is never dead)', () => {
    const c = formatCounts(SAMPLE_IMAGES)
    for (const f of FORMATS) expect(c[f]).toBeGreaterThan(0)
  })
  it('every image has a positive size + dimensions + a known format', () => {
    for (const im of SAMPLE_IMAGES) {
      expect(im.sizeBytes).toBeGreaterThan(0)
      expect(im.width).toBeGreaterThan(0)
      expect(im.height).toBeGreaterThan(0)
      expect(FORMATS.includes(im.format)).toBe(true)
    }
  })
  it('the near-limit threshold is the shared SSOT (80%)', () => {
    expect(NEAR_LIMIT_PERCENT).toBe(80)
  })
})

describe('transformParams + transformUrl (URL-based flexible-variant transforms — the playground)', () => {
  it('serializes set options in a stable width,height,fit,quality,format order', () => {
    expect(transformParams({ width: 800, height: 600, fit: 'cover', quality: 80, format: 'webp' })).toBe(
      'width=800,height=600,fit=cover,quality=80,format=webp',
    )
  })
  it('omits unset / non-positive dimensions (height:null preserves aspect)', () => {
    expect(transformParams({ width: 400, height: null, fit: 'scale-down' })).toBe('width=400,fit=scale-down')
    expect(transformParams({ width: 0, height: -10, fit: 'cover' })).toBe('fit=cover')
  })
  it('emits format=auto explicitly (a real CF token — auto/responsive format)', () => {
    expect(transformParams({ format: 'auto' })).toBe('format=auto')
  })
  it('rounds fractional dimensions, clamps quality to 1..100, drops non-positive quality', () => {
    expect(transformParams({ width: 399.6, quality: 250 })).toBe('width=400,quality=100')
    expect(transformParams({ quality: 0 })).toBe('')
    expect(clampQuality(-5)).toBe(1)
    expect(clampQuality(1000)).toBe(100)
    expect(clampQuality(74.6)).toBe(75)
  })
  it('returns "" for an all-empty option set', () => {
    expect(transformParams({})).toBe('')
  })
  it('composes the imagedelivery.net flexible-variant URL (CF documented width=,fit=,quality=,format= form)', () => {
    expect(transformUrl('kQ8h2Lf0DEMOhashZ9', 'a1f3e7c9', { width: 800, fit: 'cover', quality: 80, format: 'auto' })).toBe(
      'https://imagedelivery.net/kQ8h2Lf0DEMOhashZ9/a1f3e7c9/width=800,fit=cover,quality=80,format=auto',
    )
  })
  it('falls back to the public named variant when no options are set (a valid URL, never a trailing slash)', () => {
    expect(transformUrl(ACCOUNT_HASH, 'b2048d61', {})).toBe(`https://imagedelivery.net/${ACCOUNT_HASH}/b2048d61/public`)
  })
})

describe('DEFAULT_TRANSFORM + describeTransform + option sets', () => {
  it('the default is a sane, deliverable starting point', () => {
    expect(transformUrl(ACCOUNT_HASH, 'x', DEFAULT_TRANSFORM)).toBe(
      `https://imagedelivery.net/${ACCOUNT_HASH}/x/width=800,fit=scale-down,quality=80,format=auto`,
    )
  })
  it('summarizes both-dimensions, single-dimension + original size', () => {
    expect(describeTransform({ width: 800, height: 600, fit: 'cover', format: 'webp' })).toBe('800×600 · cover · WEBP')
    expect(describeTransform({ width: 400, fit: 'scale-down', format: 'auto' })).toBe('400w · scale-down · auto format')
    expect(describeTransform({ fit: 'pad' })).toBe('original size · pad · auto format')
  })
  it('TRANSFORM_FITS align with the named-variant fit union; formats are non-empty + include auto', () => {
    const fits = new Set(['scale-down', 'contain', 'cover', 'crop', 'pad'])
    for (const f of TRANSFORM_FITS) expect(fits.has(f)).toBe(true)
    expect(TRANSFORM_FITS).toHaveLength(5)
    for (const f of TRANSFORM_FORMATS) expect(f.length).toBeGreaterThan(0)
    expect(TRANSFORM_FORMATS).toContain('auto')
  })
})
