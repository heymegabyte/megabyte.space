import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Archive,
  ArrowRight,
  Check,
  Code,
  Copy,
  Database,
  File as FileIcon,
  FilePdf,
  FileText,
  FilmSlate,
  FolderOpen,
  HardDrives,
  Image as ImageIcon,
  MagnifyingGlass,
  MusicNotes,
} from '@phosphor-icons/react'
import { Dialog } from '@cloudflare/kumo'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import { useAuthenticatedApi } from '../AuthContext'
import {
  OBJECT_KIND_META,
  SAMPLE_STORAGE,
  TYPES,
  TYPE_META,
  type GadgetLike,
  type ObjectKind,
  type R2Object,
  type StorageResource,
  type StorageType,
  canPreview,
  filterObjects,
  filterStorage,
  formatBytes,
  nearLimitCount,
  objectKind,
  objectsForBucket,
  r2Uri,
  storageAccent,
  summarizeObjects,
  summarizeStorageOwners,
  totalSize,
  typeCounts,
} from '../storage'
import { accentBorder } from '../surfaceAccent'

/** Per-kind icon for an R2 object (graphical; the kind label is neutral text — AA both themes). */
const KIND_ICON: Record<ObjectKind, typeof FileIcon> = {
  image: ImageIcon,
  video: FilmSlate,
  audio: MusicNotes,
  pdf: FilePdf,
  archive: Archive,
  data: Code,
  text: FileText,
  binary: FileIcon,
}

/**
 * Storage — the durable data your gadgets provision (the ResourcesPanel "Storage" card): D1 databases,
 * KV namespaces and R2 buckets, each with size, item count, owning gadget and usage-vs-limit. The
 * signature interactions: a type filter + search narrow the list (pure `filterStorage`), clicking a
 * store opens its detail, and a D1 store links to the Database Studio.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE data; the live bridge (the D1/KV/R2 APIs) is a later
 * slice. Derived logic (byte formatting, counts, totals) unit-proven in storage.test.ts.
 */
export const Route = createFileRoute('/storage')({
  component: StoragePage,
})

function StoragePage() {
  useDocumentTitle('Storage')
  const navigate = useNavigate()
  const { authenticatedApi } = useAuthenticatedApi()
  const [type, setType] = useState<StorageType | 'all'>('all')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(SAMPLE_STORAGE[0].id)

  // DEPTH: the live "your workspaces provisioning storage" band — the user's REAL gadgets (listWorkspaces),
  // each of which provisions durable D1/KV/R2, fail-soft. Deepens the sample "Stores" strip below; the
  // per-store detail stays sample (augment-not-replace). Pure summary (summarizeStorageOwners, unit-proven).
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
        // Fail-soft: the sample store view stays fully usable; the band just reads "unavailable".
        if (!cancelled) setGadgetsLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [authenticatedApi])
  const liveOwners = summarizeStorageOwners(liveGadgets, gadgetsLoaded)

  const counts = useMemo(() => typeCounts(SAMPLE_STORAGE), [])
  const visible = useMemo(() => filterStorage(SAMPLE_STORAGE, type, query), [type, query])
  const selected = useMemo(
    () => visible.find((r) => r.id === selectedId) ?? visible[0] ?? SAMPLE_STORAGE.find((r) => r.id === selectedId) ?? SAMPLE_STORAGE[0],
    [visible, selectedId],
  )

  const near = nearLimitCount(SAMPLE_STORAGE)
  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Stores', value: String(SAMPLE_STORAGE.length) },
    { label: 'Total size', value: formatBytes(totalSize(SAMPLE_STORAGE)) },
    { label: 'Databases', value: String(counts.d1), dot: TYPE_META.d1.dot },
    { label: 'Near limit', value: String(near), dot: near > 0 ? 'bg-kumo-warning' : undefined },
  ]

  const sMeta = TYPE_META[selected.type]
  const detailStats = [
    { label: 'Size', value: formatBytes(selected.sizeBytes) },
    { label: sMeta.itemLabel.charAt(0).toUpperCase() + sMeta.itemLabel.slice(1), value: selected.items.toLocaleString() },
    { label: 'Usage', value: `${selected.usagePercent}%` },
    { label: 'Region', value: selected.region },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Storage"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Storage</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Durable data your gadgets provision — D1 databases, KV namespaces and R2 buckets, with size and usage.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <HardDrives size={13} weight="bold" className="text-kumo-brand" />
          Live workspaces · sample stores
        </span>
      </header>

      {/* DEPTH: the LIVE band — the user's REAL gadgets (listWorkspaces), each provisioning durable storage,
          deepening the sample "Stores" strip below (augment-not-replace). AA-safe: the brand dot is graphical;
          "Live" is a neutral high-contrast token (per the kumo-accent-text-not-aa lesson). */}
      <section aria-label="Live storage owners" className="mb-4 rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" aria-hidden />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· your workspaces provisioning storage · sample stores below</span>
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
            <p className="flex items-center gap-1.5 text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">
              {s.dot && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${s.dot}`} />}
              {s.label}
            </p>
            <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.6px] tabular-nums text-kumo-strong">{s.value}</p>
          </li>
        ))}
      </ul>

      {/* Controls: type filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by type">
          <FilterPill label="All" count={SAMPLE_STORAGE.length} active={type === 'all'} onClick={() => setType('all')} />
          {TYPES.map((t) => (
            <FilterPill key={t} label={TYPE_META[t].label} count={counts[t]} dot={TYPE_META[t].dot} active={type === t} onClick={() => setType(t)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search store or gadget…"
            aria-label="Search storage"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Store list */}
        <section aria-label="Stores" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <HardDrives size={24} weight="light" className="text-kumo-inactive" />
              <p className="text-[13px] text-kumo-subtle">No stores match.</p>
              <button type="button" onClick={() => { setType('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
            </div>
          ) : (
            <ul>
              {visible.map((r) => {
                const meta = TYPE_META[r.type]
                const active = r.id === selected.id
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(r.id)}
                      aria-pressed={active}
                      aria-label={`Store: ${r.name}`}
                      className={`flex w-full items-center gap-3 border-b border-l-2 border-kumo-line/70 px-4 py-3 text-left outline-none transition-colors last:border-b-0 focus-visible:ring-2 focus-visible:ring-kumo-ring ${accentBorder(storageAccent(r.usagePercent))} ${active ? 'bg-kumo-fill' : 'hover:bg-kumo-fill/60'}`}
                    >
                      <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-mono text-[12px] font-medium text-kumo-default">{r.name}</span>
                        <span className="mt-0.5 block truncate text-[11px] text-kumo-inactive">{meta.label} · {formatBytes(r.sizeBytes)} · {r.gadget}</span>
                      </span>
                      {r.usagePercent >= 80 && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-kumo-warning" aria-hidden />}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* Selected store detail */}
        <aside aria-label={`Store: ${selected.name}`} className="flex min-w-0 flex-col gap-4 rounded-2xl border border-kumo-line bg-kumo-base p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate font-mono text-[15px] font-semibold tracking-[-0.2px] text-kumo-strong">{selected.name}</h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-kumo-subtle">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${sMeta.dot}`} />
                {sMeta.label} · provisioned by {selected.gadget} · {selected.created}
              </p>
            </div>
            {selected.type === 'd1' && (
              <button
                type="button"
                onClick={() => navigate({ to: '/database' })}
                className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
              >
                <Database size={13} weight="bold" className="text-kumo-brand" />
                Browse schema
                <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
              </button>
            )}
          </div>

          {/* Detail stats */}
          <ul className="grid grid-cols-4 gap-2 border-t border-kumo-line pt-3">
            {detailStats.map((s) => (
              <li key={s.label}>
                <p className="text-[11px] font-medium text-kumo-subtle">{s.label}</p>
                <p className="mt-1 text-[16px] font-semibold tabular-nums leading-none text-kumo-strong">{s.value}</p>
              </li>
            ))}
          </ul>

          {/* Usage bar */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-medium text-kumo-subtle">
              <span>Plan usage</span>
              <span className="tabular-nums text-kumo-default">{selected.usagePercent}%{selected.usagePercent >= 80 ? ' · near limit' : ''}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-kumo-tint">
              <div
                className={`h-full rounded-full ${selected.usagePercent >= 80 ? 'bg-kumo-warning' : 'bg-kumo-brand'}`}
                style={{ width: `${Math.min(100, selected.usagePercent)}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-kumo-inactive">
              {selected.items.toLocaleString()} {sMeta.itemLabel} · {formatBytes(selected.sizeBytes)} stored in {selected.region}.
            </p>
          </div>

          {/* R2 → object browser (an R2 store opens its objects; D1 instead links to the schema above). */}
          {selected.type === 'r2' && <R2ObjectBrowser key={selected.id} bucket={selected} />}
        </aside>
      </div>
    </div>
  )
}

/**
 * The R2 object browser — the drill-in an R2 store opens in its detail (a D1 store links to the Database
 * Studio instead). Lists the bucket's objects (key · kind · size · modified) with a key filter; clicking
 * an object opens its metadata dialog (copyable key + r2:// URI). Remounted per bucket (key={bucket.id})
 * so the filter + open object reset when you switch stores. DEMO-HONEST: SAMPLE objects, clearly labeled.
 */
function R2ObjectBrowser({ bucket }: { bucket: StorageResource }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<R2Object | null>(null)
  const all = useMemo(() => objectsForBucket(bucket.id), [bucket.id])
  const visible = useMemo(() => filterObjects(all, query), [all, query])
  const summary = useMemo(() => summarizeObjects(all), [all])

  return (
    <div className="border-t border-kumo-line pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <FolderOpen size={14} weight="bold" className="text-kumo-brand" />
          <h3 className="text-[13px] font-semibold text-kumo-strong">Objects</h3>
          <span className="rounded-full border border-kumo-line bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">Preview · sample</span>
        </div>
        <p className="text-[11px] tabular-nums text-kumo-subtle">
          {summary.count} objects · {formatBytes(summary.totalBytes)} · {summary.kinds} kinds
        </p>
      </div>

      <div className="relative mt-3">
        <MagnifyingGlass size={13} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by key…"
          aria-label={`Filter objects in ${bucket.name}`}
          className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
        />
      </div>

      <ul className="mt-3 flex flex-col gap-1" aria-label={`Objects in ${bucket.name}`}>
        {visible.length === 0 ? (
          <li className="rounded-lg border border-dashed border-kumo-line px-3 py-6 text-center text-[12px] text-kumo-subtle">
            No objects match “{query}”.
          </li>
        ) : (
          visible.map((o) => {
            const kind = objectKind(o.contentType)
            const meta = OBJECT_KIND_META[kind]
            const Icon = KIND_ICON[kind]
            return (
              <li key={o.key}>
                <button
                  type="button"
                  onClick={() => setOpen(o)}
                  aria-label={`Object: ${o.key}`}
                  className="group flex w-full items-center gap-3 rounded-lg border border-kumo-line/60 px-3 py-2 text-left outline-none transition-colors hover:bg-kumo-fill/60 focus-visible:ring-2 focus-visible:ring-kumo-ring"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-kumo-tint">
                    <Icon size={14} weight="bold" className="text-kumo-brand" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono text-[12px] text-kumo-default">{o.key}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-kumo-inactive">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} aria-hidden />
                      {meta.label} · {formatBytes(o.sizeBytes)} · {o.modified}
                    </span>
                  </span>
                  <ArrowRight size={12} weight="bold" className="shrink-0 text-kumo-inactive opacity-0 transition-opacity group-hover:opacity-100" />
                </button>
              </li>
            )
          })
        )}
      </ul>

      <ObjectDetailDialog bucket={bucket} object={open} onClose={() => setOpen(null)} />
    </div>
  )
}

/**
 * The object-detail overlay — a Kumo `Dialog` (portal, focus-trapped, Esc/backdrop-closable) showing an
 * object's metadata (bucket · content-type · size · modified · kind · storage class), a kind glyph tile
 * (an honest "image preview · sample object" caption for images; "no inline preview" otherwise — we never
 * fake bytes), and two copy actions: the object key and the S3-style `r2://` URI (both real + useful even
 * on sample data), each with a transient cyan confirmation.
 */
function ObjectDetailDialog({ bucket, object, onClose }: { bucket: StorageResource; object: R2Object | null; onClose: () => void }) {
  const [copied, setCopied] = useState<'key' | 'uri' | null>(null)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setCopied(null)
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
    }
  }, [object])

  const copy = useCallback(async (what: 'key' | 'uri', text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(what)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(null), 1800)
    } catch {
      // Clipboard can be unavailable (insecure context / denied) — fail quietly; the value stays visible.
    }
  }, [])

  const kind = object ? objectKind(object.contentType) : 'binary'
  const meta = OBJECT_KIND_META[kind]
  const Icon = KIND_ICON[kind]
  const uri = object ? r2Uri(bucket.name, object.key) : ''
  const fields = object
    ? [
        { label: 'Bucket', value: bucket.name, mono: true },
        { label: 'Content-Type', value: object.contentType, mono: true },
        { label: 'Size', value: formatBytes(object.sizeBytes), mono: false },
        { label: 'Modified', value: object.modified, mono: false },
        { label: 'Kind', value: meta.label, mono: false },
        { label: 'Storage class', value: 'Standard', mono: false },
      ]
    : []

  return (
    <Dialog.Root
      open={object !== null}
      onOpenChange={(o) => {
        if (!o) onClose()
      }}
    >
      <Dialog className="p-6" size="lg">
        {object && (
          <div className="flex min-w-0 flex-col gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-kumo-tint px-2 py-0.5 text-[12px] font-medium text-kumo-default">
                <Icon size={12} weight="fill" className="text-kumo-brand" />
                {meta.label}
              </span>
              <Dialog.Title className="mt-2 break-all font-mono text-[15px] font-semibold tracking-tight text-kumo-strong">
                {object.key.split('/').pop()}
              </Dialog.Title>
              <Dialog.Description className="mt-0.5 break-all font-mono text-[11px] text-kumo-inactive">
                {object.key}
              </Dialog.Description>
            </div>

            <div className="flex items-center justify-center rounded-xl border border-kumo-line bg-gradient-to-br from-kumo-brand/10 via-kumo-base to-kumo-base py-8">
              <div className="flex flex-col items-center gap-2 text-center">
                <Icon size={34} weight="light" className="text-kumo-brand" />
                <p className="text-[11px] text-kumo-inactive">
                  {canPreview(object.contentType) ? 'Image preview · sample object (no bytes fetched)' : 'No inline preview for this type'}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
              {fields.map((f) => (
                <div key={f.label} className="min-w-0">
                  <dt className="text-[11px] font-medium text-kumo-subtle">{f.label}</dt>
                  <dd className={`mt-0.5 truncate text-[12px] text-kumo-default ${f.mono ? 'font-mono' : ''}`}>{f.value}</dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-wrap gap-2 border-t border-kumo-line pt-3">
              <button
                type="button"
                onClick={() => copy('key', object.key)}
                className={`press inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${copied === 'key' ? 'bg-kumo-brand/15 text-kumo-brand' : 'bg-kumo-tint text-kumo-default hover:bg-kumo-line'}`}
              >
                {copied === 'key' ? <Check size={13} weight="bold" /> : <Copy size={13} weight="bold" />}
                <span className="min-w-[8ch] text-left">{copied === 'key' ? 'Copied!' : 'Copy key'}</span>
              </button>
              <button
                type="button"
                onClick={() => copy('uri', uri)}
                className={`press inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${copied === 'uri' ? 'bg-kumo-brand/15 text-kumo-brand' : 'bg-kumo-tint text-kumo-default hover:bg-kumo-line'}`}
              >
                {copied === 'uri' ? <Check size={13} weight="bold" /> : <Copy size={13} weight="bold" />}
                <span className="min-w-[11ch] text-left">{copied === 'uri' ? 'Copied!' : 'Copy r2:// URI'}</span>
              </button>
            </div>
            <p className="text-[11px] text-kumo-inactive">Sample object — the live R2 GET/download bridge is a later slice.</p>
          </div>
        )}
      </Dialog>
    </Dialog.Root>
  )
}
