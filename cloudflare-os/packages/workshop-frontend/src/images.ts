/**
 * Images data model + pure helpers (the Cloudflare Images surface — the ResourcesPanel "Images" card:
 * "Store, transform + deliver images from the edge"). Cloudflare Images stores an original once and
 * serves many named VARIANTS (resize/fit) over the `imagedelivery.net` CDN. This surface lists the
 * stored images (filename · folder · format · dimensions · size · variants) with a format filter +
 * search, and a per-image detail showing every variant + a copyable delivery URL. The route
 * (routes/images.tsx) is a thin view over this; the derived logic (byte/ratio formatting, counts,
 * totals, filtering, URL composition) is pure + unit-proven in images.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE images (clearly labeled "Preview · sample data"); the live bridge (the
 * Cloudflare Images API for real uploads, variants + delivery) is a later slice.
 */

export type ImageFormat = 'webp' | 'avif' | 'png' | 'jpeg' | 'gif' | 'svg'

/** An image at/over this % of its plan image-count allotment flips the stat to "near limit". */
export const NEAR_LIMIT_PERCENT = 80

// Accent on the DOT (graphical); labels render in neutral text (AA both themes — small colored text
// fails light-mode contrast, see memory kumo-accent-text-not-aa-in-light).
export const FORMAT_META: Record<ImageFormat, { label: string; dot: string }> = {
  webp: { label: 'WebP', dot: 'bg-kumo-brand' },
  avif: { label: 'AVIF', dot: 'bg-kumo-success' },
  png: { label: 'PNG', dot: 'bg-kumo-brand' },
  jpeg: { label: 'JPEG', dot: 'bg-kumo-warning' },
  gif: { label: 'GIF', dot: 'bg-kumo-inactive' },
  svg: { label: 'SVG', dot: 'bg-kumo-success' },
}

export const FORMATS: ImageFormat[] = ['webp', 'avif', 'png', 'jpeg', 'gif', 'svg']

/** The account's image-delivery hash — the stable path segment in every `imagedelivery.net` URL. Sample. */
export const ACCOUNT_HASH = 'kQ8h2Lf0DEMOhashZ9'

export type CfImage = {
  id: string
  filename: string
  folder: string
  format: ImageFormat
  width: number
  height: number
  sizeBytes: number
  uploaded: string // relative, e.g. "2h ago"
  requireSignedURLs: boolean
  gadget: string // the gadget that uploaded it
}

/**
 * A named delivery VARIANT — Cloudflare Images serves the one stored original through these resize/fit
 * recipes. `height: null` = preserve aspect ratio from the width. The SSOT for the per-image variant
 * list + the "Variants" stat.
 */
export type ImageVariant = {
  name: string
  width: number
  height: number | null
  fit: 'scale-down' | 'contain' | 'cover' | 'crop' | 'pad'
}

export const CF_VARIANTS: ImageVariant[] = [
  { name: 'public', width: 1280, height: null, fit: 'scale-down' },
  { name: 'thumbnail', width: 128, height: 128, fit: 'cover' },
  { name: 'hero', width: 1600, height: 900, fit: 'cover' },
  { name: 'avatar', width: 256, height: 256, fit: 'crop' },
  { name: 'og', width: 1200, height: 630, fit: 'cover' },
]

/** Human-readable bytes (1024-based). Pure + deterministic (unit-tested). */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let v = bytes / 1024
  let i = 0
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++ }
  return `${v >= 100 ? Math.round(v) : v.toFixed(1)} ${units[i]}`
}

/** Greatest common divisor (for aspect-ratio reduction). Pure + total. */
function gcd(a: number, b: number): number {
  a = Math.abs(a); b = Math.abs(b)
  while (b) { [a, b] = [b, a % b] }
  return a || 1
}

/** Reduced aspect ratio like "16:9" / "1:1". Pure — 0-height falls back to "—" (never divide-by-zero). */
export function aspectRatio(width: number, height: number): string {
  if (width <= 0 || height <= 0) return '—'
  const d = gcd(width, height)
  return `${width / d}:${height / d}`
}

/** Count images by format (for the stat strip + per-format filter counts). Pure. */
export function formatCounts(images: CfImage[]): Record<ImageFormat, number> {
  const counts = { webp: 0, avif: 0, png: 0, jpeg: 0, gif: 0, svg: 0 } as Record<ImageFormat, number>
  for (const im of images) counts[im.format]++
  return counts
}

/** Total stored bytes across all images (the originals). Pure. */
export function totalSize(images: CfImage[]): number {
  return images.reduce((n, im) => n + im.sizeBytes, 0)
}

/** How many images require signed URLs (a security posture stat). Pure. */
export function signedCount(images: CfImage[]): number {
  return images.filter((im) => im.requireSignedURLs).length
}

/**
 * Filter by format ('all' = no format filter) + a free-text query (case-insensitive substring over
 * filename + folder + gadget). Order preserved. Pure — the interactive gallery runs entirely through this.
 */
export function filterImages(images: CfImage[], format: ImageFormat | 'all', query: string): CfImage[] {
  const q = query.trim().toLowerCase()
  return images.filter((im) => {
    if (format !== 'all' && im.format !== format) return false
    if (!q) return true
    return `${im.filename} ${im.folder} ${im.gadget}`.toLowerCase().includes(q)
  })
}

/**
 * The Cloudflare Images delivery URL for an image variant:
 * `https://imagedelivery.net/<accountHash>/<imageId>/<variant>`. Real + useful even on sample data
 * (the exact shape CF serves), so the copy action is genuinely meaningful. Pure.
 */
export function deliveryUrl(accountHash: string, imageId: string, variant: string): string {
  return `https://imagedelivery.net/${accountHash}/${imageId}/${variant}`
}

/**
 * URL-based (flexible-variant) transform options — Cloudflare Images' signature capability: instead of a
 * pre-defined named variant, compose the resize/convert recipe straight into the delivery path
 * (`imagedelivery.net/<hash>/<id>/width=800,fit=cover,quality=80,format=auto`) and CF transforms on the
 * fly. `fit` reuses the same union as a named variant; `format:'auto'` lets CF pick the best output
 * format per request. The playground on the detail view runs entirely through the pure helpers below.
 */
export type TransformFit = ImageVariant['fit']
export type TransformFormat = 'auto' | 'webp' | 'avif' | 'png' | 'jpeg'

export type TransformOptions = {
  width?: number | null
  height?: number | null
  fit?: TransformFit
  quality?: number | null
  format?: TransformFormat
}

export const TRANSFORM_FITS: TransformFit[] = ['scale-down', 'contain', 'cover', 'crop', 'pad']
export const TRANSFORM_FORMATS: TransformFormat[] = ['auto', 'webp', 'avif', 'png', 'jpeg']

/** The playground's starting point — mirrors the "public" named variant (lightly sized, auto format). */
export const DEFAULT_TRANSFORM: TransformOptions = { width: 800, height: null, fit: 'scale-down', quality: 80, format: 'auto' }

/** Clamp a quality value into Cloudflare's valid 1..100 range (rounded). Pure + total. */
export function clampQuality(q: number): number {
  return Math.max(1, Math.min(100, Math.round(q)))
}

/**
 * Serialize transform options into the Cloudflare Images flexible-variant path segment, using CF's
 * DOCUMENTED full-name parameters in a stable order: `width,height,fit,quality,format`. Only SET +
 * positive dimensions/quality are emitted (a null height preserves aspect ratio); `format:'auto'` is a
 * real CF token so it's always emitted when present. Returns '' when nothing is set. Pure + deterministic.
 */
export function transformParams(opts: TransformOptions): string {
  const parts: string[] = []
  if (opts.width && opts.width > 0) parts.push(`width=${Math.round(opts.width)}`)
  if (opts.height && opts.height > 0) parts.push(`height=${Math.round(opts.height)}`)
  if (opts.fit) parts.push(`fit=${opts.fit}`)
  if (opts.quality && opts.quality > 0) parts.push(`quality=${clampQuality(opts.quality)}`)
  if (opts.format) parts.push(`format=${opts.format}`)
  return parts.join(',')
}

/**
 * The flexible-variant delivery URL for live URL-based transforms:
 * `https://imagedelivery.net/<hash>/<id>/width=800,fit=cover,quality=80,format=auto`. When no options are
 * set it falls back to the `public` named variant (a valid, deliverable URL — never a dangling slash).
 * Pure — real + useful even on sample data (the exact shape CF serves), so the copy action is meaningful.
 */
export function transformUrl(accountHash: string, imageId: string, opts: TransformOptions): string {
  const params = transformParams(opts)
  return `https://imagedelivery.net/${accountHash}/${imageId}/${params || 'public'}`
}

/** A compact human summary of the active transform (playground readout + aria). Pure. */
export function describeTransform(opts: TransformOptions): string {
  const hasW = !!(opts.width && opts.width > 0)
  const hasH = !!(opts.height && opts.height > 0)
  const dim = hasW && hasH
    ? `${Math.round(opts.width as number)}×${Math.round(opts.height as number)}`
    : hasW
      ? `${Math.round(opts.width as number)}w`
      : hasH
        ? `${Math.round(opts.height as number)}h`
        : 'original size'
  const fmt = opts.format && opts.format !== 'auto' ? opts.format.toUpperCase() : 'auto format'
  return `${dim} · ${opts.fit ?? 'scale-down'} · ${fmt}`
}

/** A minimal gadget shape — only what the live DEPTH band reads (from listWorkspaces). */
export type GadgetLike = { title: string }

export type ImageOwnersSummary = {
  headline: string
  sub: string
  state: 'loading' | 'unavailable' | 'empty' | 'running'
}

/**
 * Summarize the user's REAL gadgets (AuthenticatedApi.listWorkspaces) into the live DEPTH band that
 * deepens this surface's own sample gallery: each gadget can store + deliver images, so these are the
 * workspaces whose images you'd actually see here (vs the SAMPLE images below). The IMAGE-DELIVERY lens
 * on the user's workspaces — DISTINCT from /storage's STORE lens + /compute's RUNTIME lens on the same
 * gadgets. Fail-soft: loading / unavailable (null after load — the RPC failed, never a misleading "0")
 * / empty (no gadgets yet) / running (N + up-to-4 names + "+N more"). Pure (same band shape as
 * summarizeStorageOwners); the sample images stay sample (augment-not-replace).
 */
export function summarizeImageOwners(gadgets: GadgetLike[] | null, loaded: boolean): ImageOwnersSummary {
  if (!loaded) return { headline: 'Checking your workspaces…', sub: 'Reading the gadgets that deliver images', state: 'loading' }
  if (!gadgets) return { headline: 'Image owners unavailable', sub: 'Could not read your workspaces right now', state: 'unavailable' }
  if (gadgets.length === 0) return { headline: 'No workspaces yet', sub: 'Build a gadget — it can store + deliver images', state: 'empty' }
  const names = gadgets.map((g) => g.title).filter(Boolean)
  const shown = names.slice(0, 4).join(' · ')
  const extra = names.length > 4 ? ` +${names.length - 4} more` : ''
  const noun = gadgets.length === 1 ? 'workspace' : 'workspaces'
  return { headline: `${gadgets.length} ${noun} delivering images`, sub: `${shown}${extra}` || 'Your workspaces, each able to deliver images', state: 'running' }
}

export const SAMPLE_IMAGES: CfImage[] = [
  { id: 'a1f3e7c9', filename: 'landing-nebula@2x.webp', folder: 'heroes', format: 'webp', width: 2560, height: 1440, sizeBytes: 842_000, uploaded: '2h ago', requireSignedURLs: false, gadget: 'Media Orchestrator' },
  { id: 'b2048d61', filename: 'og-card.png', folder: 'social', format: 'png', width: 1200, height: 630, sizeBytes: 318_400, uploaded: '2h ago', requireSignedURLs: false, gadget: 'Media Orchestrator' },
  { id: 'c9e1a4f2', filename: 'founder-portrait.jpeg', folder: 'avatars', format: 'jpeg', width: 1024, height: 1024, sizeBytes: 194_100, uploaded: '3d ago', requireSignedURLs: true, gadget: 'Inbox Agent' },
  { id: 'd77b0c3a', filename: 'product-hero.avif', folder: 'heroes', format: 'avif', width: 1920, height: 1080, sizeBytes: 211_900, uploaded: '1d ago', requireSignedURLs: false, gadget: 'Lead Scorer' },
  { id: 'e3c5f8b1', filename: 'logo-mark.svg', folder: 'brand', format: 'svg', width: 512, height: 512, sizeBytes: 8_200, uploaded: '2w ago', requireSignedURLs: false, gadget: 'Brand Kit' },
  { id: 'f1a9d2e4', filename: 'onboarding-step-1.webp', folder: 'docs', format: 'webp', width: 1440, height: 900, sizeBytes: 126_700, uploaded: '5d ago', requireSignedURLs: false, gadget: 'Docs Agent' },
  { id: '0b84c6a7', filename: 'receipt-scan-4471.jpeg', folder: 'uploads', format: 'jpeg', width: 1536, height: 2048, sizeBytes: 402_300, uploaded: '6h ago', requireSignedURLs: true, gadget: 'Billing' },
  { id: '1d6e9f08', filename: 'loading-spinner.gif', folder: 'ui', format: 'gif', width: 240, height: 240, sizeBytes: 54_900, uploaded: '1mo ago', requireSignedURLs: false, gadget: 'Click Counter' },
  { id: '2a7c3b59', filename: 'team-offsite.webp', folder: 'press', format: 'webp', width: 2048, height: 1365, sizeBytes: 388_500, uploaded: '1w ago', requireSignedURLs: false, gadget: 'Press Kit' },
  { id: '3f0d8e14', filename: 'avatar-u8842.png', folder: 'avatars', format: 'png', width: 400, height: 400, sizeBytes: 71_200, uploaded: '4d ago', requireSignedURLs: true, gadget: 'Inbox Agent' },
]
