/**
 * Storage data model + pure helpers (the durable-data surface — the ResourcesPanel "Storage" card:
 * "Durable data for this workspace · D1 · KV · R2, provisioned per gadget"). Each gadget provisions
 * D1 databases, KV namespaces and R2 buckets; this surface lists them with size, item count, owning
 * gadget and usage-vs-limit. The route (routes/storage.tsx) is a thin view over this; the derived
 * logic (byte formatting, counts, totals, filtering) is pure + unit-proven in storage.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE stores (clearly labeled "Preview · sample data"); the live bridge (the
 * D1 / KV / R2 APIs for real sizes + usage) is a later slice.
 */

import type { RowAccent } from './surfaceAccent'

export type StorageType = 'd1' | 'kv' | 'r2'

/** A store at/over this % of its plan limit is "near limit" — the single SSOT for the stat, the per-row warning dot, and the row accent. */
export const NEAR_LIMIT_PERCENT = 80

// Accent on the DOT (graphical); labels render in neutral text (AA both themes — small colored text
// fails light-mode contrast, see memory kumo-accent-text-not-aa-in-light). itemLabel = what one row is.
export const TYPE_META: Record<StorageType, { label: string; dot: string; itemLabel: string }> = {
  d1: { label: 'D1', dot: 'bg-kumo-brand', itemLabel: 'rows' },
  kv: { label: 'KV', dot: 'bg-kumo-success', itemLabel: 'keys' },
  r2: { label: 'R2', dot: 'bg-kumo-warning', itemLabel: 'objects' },
}

export const TYPES: StorageType[] = ['d1', 'kv', 'r2']

export type StorageResource = {
  id: string
  name: string
  type: StorageType
  sizeBytes: number
  items: number // rows (D1) / keys (KV) / objects (R2)
  gadget: string // the gadget that provisioned it
  region: string
  usagePercent: number // of the plan limit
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

/** Count stores by type (for the stat strip + per-type filter counts). Pure. */
export function typeCounts(resources: StorageResource[]): Record<StorageType, number> {
  const counts: Record<StorageType, number> = { d1: 0, kv: 0, r2: 0 }
  for (const r of resources) counts[r.type]++
  return counts
}

/** Total size across all stores (bytes). Pure. */
export function totalSize(resources: StorageResource[]): number {
  return resources.reduce((n, r) => n + r.sizeBytes, 0)
}

/** Count stores at/over a usage threshold (default `NEAR_LIMIT_PERCENT` = "near limit"). Pure. */
export function nearLimitCount(resources: StorageResource[], threshold = NEAR_LIMIT_PERCENT): number {
  return resources.filter((r) => r.usagePercent >= threshold).length
}

/**
 * The shared per-row LEFT-BORDER accent (surfaceAccent.ts) for a store — 'warning' once it's at/over
 * the near-limit threshold (writes start failing as a store approaches its plan cap), else 'none'
 * (quiet). Keyed on the SAME `NEAR_LIMIT_PERCENT` as nearLimitCount + the per-row warning dot, so the
 * border and the "near limit" signals can never disagree. Single caution tier; GRAPHICAL only (AA both
 * themes). Pure.
 */
export function storageAccent(usagePercent: number): RowAccent {
  return usagePercent >= NEAR_LIMIT_PERCENT ? 'warning' : 'none'
}

/**
 * Filter by type ('all' = no type filter) + a free-text query (case-insensitive substring over name +
 * gadget). Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterStorage(resources: StorageResource[], type: StorageType | 'all', query: string): StorageResource[] {
  const q = query.trim().toLowerCase()
  return resources.filter((r) => {
    if (type !== 'all' && r.type !== type) return false
    if (!q) return true
    return `${r.name} ${r.gadget}`.toLowerCase().includes(q)
  })
}

/** A minimal gadget shape — only what the live DEPTH band reads (from listWorkspaces). */
export type GadgetLike = { title: string }

export type StorageOwnersSummary = {
  headline: string
  sub: string
  state: 'loading' | 'unavailable' | 'empty' | 'running'
}

/**
 * Summarize the user's REAL gadgets (AuthenticatedApi.listWorkspaces) into the live DEPTH band that deepens
 * this surface's own "Stores" stat: each gadget provisions durable storage (D1 / KV / R2), so these are
 * the workspaces whose stores you'd actually see here (vs the SAMPLE D1/KV/R2 rows below). This is the
 * STORAGE-OWNER lens on the user's workspaces — DISTINCT from /compute's RUNTIME lens and /environments'
 * GOVERNANCE lens on the same gadgets. Fail-soft: loading (not yet resolved) / unavailable (null after
 * load — the RPC failed, never a misleading "0 workspaces") / empty (no gadgets yet) / running (N +
 * up-to-4 names + "+N more"). Pure (same band shape as summarizeComputeWorkers); the sample stores stay
 * sample (augment-not-replace).
 */
export function summarizeStorageOwners(gadgets: GadgetLike[] | null, loaded: boolean): StorageOwnersSummary {
  if (!loaded) return { headline: 'Checking your workspaces…', sub: 'Reading the gadgets that provision storage', state: 'loading' }
  if (!gadgets) return { headline: 'Storage owners unavailable', sub: 'Could not read your workspaces right now', state: 'unavailable' }
  if (gadgets.length === 0) return { headline: 'No workspaces yet', sub: 'Build a gadget — it provisions durable storage', state: 'empty' }
  const names = gadgets.map((g) => g.title).filter(Boolean)
  const shown = names.slice(0, 4).join(' · ')
  const extra = names.length > 4 ? ` +${names.length - 4} more` : ''
  const noun = gadgets.length === 1 ? 'workspace' : 'workspaces'
  return { headline: `${gadgets.length} ${noun} provisioning storage`, sub: `${shown}${extra}` || 'Your workspaces, each with durable data', state: 'running' }
}

export const SAMPLE_STORAGE: StorageResource[] = [
  { id: 'st1', name: 'click-counter-db', type: 'd1', sizeBytes: 2_310_000, items: 48_210, gadget: 'Click Counter', region: 'WNAM', usagePercent: 4, created: '2w ago' },
  { id: 'st2', name: 'leads', type: 'd1', sizeBytes: 94_600_000, items: 1_204_880, gadget: 'Lead Scorer', region: 'ENAM', usagePercent: 61, created: '1mo ago' },
  { id: 'st3', name: 'session-cache', type: 'kv', sizeBytes: 512_000, items: 8_904, gadget: 'Inbox Agent', region: 'global', usagePercent: 12, created: '3w ago' },
  { id: 'st4', name: 'feature-flags', type: 'kv', sizeBytes: 18_400, items: 142, gadget: 'Automations', region: 'global', usagePercent: 1, created: '2mo ago' },
  { id: 'st5', name: 'media-uploads', type: 'r2', sizeBytes: 4_820_000_000, items: 12_488, gadget: 'Media Orchestrator', region: 'auto', usagePercent: 83, created: '6w ago' },
  { id: 'st6', name: 'invoice-pdfs', type: 'r2', sizeBytes: 611_000_000, items: 3_204, gadget: 'Billing', region: 'auto', usagePercent: 27, created: '5w ago' },
  { id: 'st7', name: 'booking-db', type: 'd1', sizeBytes: 7_900_000, items: 61_002, gadget: 'Booking Agent', region: 'WEUR', usagePercent: 9, created: '2w ago' },
]

// ── R2 object browser — the bucket → objects drill-in ──────────────────────
// An R2 store (unlike D1, which links to the Database Studio) opens an OBJECT browser in its detail:
// list the keys inside the bucket (name · kind · size · modified), click one for its metadata + a
// copyable r2:// URI. DEMO-HONEST: SAMPLE objects (clearly labeled); the live R2 LIST/GET bridge is a
// later slice. Derivation is pure + unit-proven (storage.test.ts) per the pure-logic-unit-test lesson.

/** A single object in an R2 bucket (the browse-objects drill-in). Sample until the live R2 list bridge. */
export type R2Object = {
  key: string
  sizeBytes: number
  modified: string // relative, e.g. "2h ago"
  contentType: string // MIME
}

/** A coarse object class — drives the row icon-dot + whether the detail dialog can show a visual preview. */
export type ObjectKind = 'image' | 'video' | 'audio' | 'pdf' | 'archive' | 'data' | 'text' | 'binary'

// Accent on the DOT (graphical); the kind label renders in neutral text (AA both themes — small colored
// text fails light-mode contrast, see memory kumo-accent-text-not-aa-in-light).
export const OBJECT_KIND_META: Record<ObjectKind, { label: string; dot: string }> = {
  image: { label: 'Image', dot: 'bg-kumo-brand' },
  video: { label: 'Video', dot: 'bg-kumo-success' },
  audio: { label: 'Audio', dot: 'bg-kumo-success' },
  pdf: { label: 'PDF', dot: 'bg-kumo-warning' },
  archive: { label: 'Archive', dot: 'bg-kumo-inactive' },
  data: { label: 'Data', dot: 'bg-kumo-brand' },
  text: { label: 'Text', dot: 'bg-kumo-inactive' },
  binary: { label: 'Binary', dot: 'bg-kumo-inactive' },
}

/** Classify a MIME type into a coarse kind (icon + preview affordance). Pure + total — unknown → binary. */
export function objectKind(contentType: string): ObjectKind {
  const t = contentType.toLowerCase()
  if (t.startsWith('image/')) return 'image'
  if (t.startsWith('video/')) return 'video'
  if (t.startsWith('audio/')) return 'audio'
  if (t === 'application/pdf') return 'pdf'
  if (t.includes('zip') || t.includes('tar') || t.includes('gzip') || t.includes('7z') || t.includes('x-rar')) return 'archive'
  if (t.includes('json') || t.includes('csv') || t.includes('parquet') || t.includes('ndjson')) return 'data'
  if (t.startsWith('text/')) return 'text'
  return 'binary'
}

/** Only images render a visual preview in the detail dialog (honest — we never fake bytes for other types). */
export function canPreview(contentType: string): boolean {
  return objectKind(contentType) === 'image'
}

/** The S3-compatible URI for an object (`r2://<bucket>/<key>`) — copyable; real + useful even on sample data. */
export function r2Uri(bucketName: string, key: string): string {
  return `r2://${bucketName}/${key}`
}

/** Case-insensitive substring filter over the object key (prefix-style browse). Order preserved. Pure. */
export function filterObjects(objects: R2Object[], query: string): R2Object[] {
  const q = query.trim().toLowerCase()
  if (!q) return objects
  return objects.filter((o) => o.key.toLowerCase().includes(q))
}

export type ObjectsSummary = { count: number; totalBytes: number; kinds: number }

/** Summarize a bucket's objects for the browser header (count + total size + distinct kinds). Pure. */
export function summarizeObjects(objects: R2Object[]): ObjectsSummary {
  const kinds = new Set(objects.map((o) => objectKind(o.contentType)))
  return { count: objects.length, totalBytes: objects.reduce((n, o) => n + o.sizeBytes, 0), kinds: kinds.size }
}

/**
 * Sample objects per R2 bucket, keyed by the SAMPLE_STORAGE r2 store id. Every r2 store has a non-empty
 * set (storage.test.ts enforces this — a browsed bucket is never lying-empty). Honest sample until the
 * live R2 LIST bridge.
 */
export const SAMPLE_R2_OBJECTS: Record<string, R2Object[]> = {
  st5: [
    // media-uploads (Media Orchestrator)
    { key: 'heroes/landing-nebula@2x.webp', sizeBytes: 842_000, modified: '2h ago', contentType: 'image/webp' },
    { key: 'heroes/og-card-1200x630.png', sizeBytes: 318_400, modified: '2h ago', contentType: 'image/png' },
    { key: 'promos/launch-teaser.mp4', sizeBytes: 48_200_000, modified: '1d ago', contentType: 'video/mp4' },
    { key: 'avatars/u_8842.jpg', sizeBytes: 94_100, modified: '3d ago', contentType: 'image/jpeg' },
    { key: 'podcasts/ep-07-mixdown.mp3', sizeBytes: 22_800_000, modified: '5d ago', contentType: 'audio/mpeg' },
    { key: 'exports/media-manifest.json', sizeBytes: 12_400, modified: '6d ago', contentType: 'application/json' },
    { key: 'backups/2026-09-assets.tar.gz', sizeBytes: 1_940_000_000, modified: '1w ago', contentType: 'application/gzip' },
  ],
  st6: [
    // invoice-pdfs (Billing)
    { key: 'invoices/2026/10/INV-10422.pdf', sizeBytes: 186_000, modified: '4h ago', contentType: 'application/pdf' },
    { key: 'invoices/2026/10/INV-10421.pdf', sizeBytes: 172_900, modified: '6h ago', contentType: 'application/pdf' },
    { key: 'invoices/2026/09/INV-10388.pdf', sizeBytes: 203_500, modified: '1w ago', contentType: 'application/pdf' },
    { key: 'receipts/stripe-payout-sep.csv', sizeBytes: 44_200, modified: '1w ago', contentType: 'text/csv' },
    { key: 'statements/2026-Q3-summary.pdf', sizeBytes: 512_300, modified: '2w ago', contentType: 'application/pdf' },
  ],
}

/** The objects for a bucket (by store id) — `[]` for a non-r2 / unknown id (total, never throws). Pure. */
export function objectsForBucket(bucketId: string): R2Object[] {
  return SAMPLE_R2_OBJECTS[bucketId] ?? []
}
