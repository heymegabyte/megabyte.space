import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowSquareOut,
  Check,
  Copy,
  Crop,
  FrameCorners,
  Images as ImagesIcon,
  Lock,
  MagicWand,
  MagnifyingGlass,
} from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import { useAuthenticatedApi } from '../AuthContext'
import {
  ACCOUNT_HASH,
  CF_VARIANTS,
  DEFAULT_TRANSFORM,
  FORMATS,
  FORMAT_META,
  SAMPLE_IMAGES,
  TRANSFORM_FITS,
  TRANSFORM_FORMATS,
  type CfImage,
  type GadgetLike,
  type ImageFormat,
  type TransformOptions,
  aspectRatio,
  deliveryUrl,
  describeTransform,
  filterImages,
  formatBytes,
  formatCounts,
  signedCount,
  summarizeImageOwners,
  totalSize,
  transformUrl,
} from '../images'

/**
 * Images — the Cloudflare Images surface (the ResourcesPanel "Images" card): store an original once,
 * deliver many named VARIANTS over the `imagedelivery.net` CDN. Lists the stored images (filename ·
 * folder · format · dimensions · size · signed) with a format filter + search (pure `filterImages`);
 * selecting one opens its detail — every delivery VARIANT with a copyable CDN URL (the signature
 * interaction, real + useful even on sample data).
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE images; the live bridge (the Cloudflare Images API) is a
 * later slice. Derived logic (byte/ratio formatting, counts, filtering, URL composition) unit-proven in
 * images.test.ts.
 */
export const Route = createFileRoute('/images')({
  component: ImagesPage,
})

function ImagesPage() {
  useDocumentTitle('Images')
  const { authenticatedApi } = useAuthenticatedApi()
  const [format, setFormat] = useState<ImageFormat | 'all'>('all')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(SAMPLE_IMAGES[0].id)

  // DEPTH: the live "your workspaces delivering images" band — the user's REAL gadgets (listWorkspaces),
  // each able to store + deliver images, fail-soft. Deepens the sample gallery below (augment-not-replace).
  // Pure summary (summarizeImageOwners, unit-proven).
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
  const liveOwners = summarizeImageOwners(liveGadgets, gadgetsLoaded)

  const counts = useMemo(() => formatCounts(SAMPLE_IMAGES), [])
  const visible = useMemo(() => filterImages(SAMPLE_IMAGES, format, query), [format, query])
  const selected = useMemo(
    () => visible.find((i) => i.id === selectedId) ?? visible[0] ?? SAMPLE_IMAGES.find((i) => i.id === selectedId) ?? SAMPLE_IMAGES[0],
    [visible, selectedId],
  )

  const signed = signedCount(SAMPLE_IMAGES)
  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Images', value: String(SAMPLE_IMAGES.length) },
    { label: 'Stored', value: formatBytes(totalSize(SAMPLE_IMAGES)) },
    { label: 'Variants', value: `${CF_VARIANTS.length}/image` },
    { label: 'Signed', value: String(signed), dot: signed > 0 ? 'bg-kumo-brand' : undefined },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Images"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Images</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Store an original once and deliver resized variants from the edge — Cloudflare Images over the imagedelivery.net CDN.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <ImagesIcon size={13} weight="bold" className="text-kumo-brand" />
          Live workspaces · sample images
        </span>
      </header>

      {/* DEPTH: the LIVE band — the user's REAL gadgets (listWorkspaces), each able to deliver images,
          deepening the sample gallery below. AA-safe: the brand dot is graphical; "Live" is a neutral
          high-contrast token (per kumo-accent-text-not-aa). */}
      <section aria-label="Live image owners" className="mb-4 rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" aria-hidden />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· your workspaces delivering images · sample gallery below</span>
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

      {/* Controls: format filter + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by format">
          <FilterPill label="All" count={SAMPLE_IMAGES.length} active={format === 'all'} onClick={() => setFormat('all')} />
          {FORMATS.map((f) => (
            <FilterPill key={f} label={FORMAT_META[f].label} count={counts[f]} dot={FORMAT_META[f].dot} active={format === f} onClick={() => setFormat(f)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search image, folder or gadget…"
            aria-label="Search images"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Gallery */}
        <section aria-label="Image gallery" className="min-w-0">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-kumo-line bg-kumo-base px-6 py-16 text-center">
              <ImagesIcon size={24} weight="light" className="text-kumo-inactive" />
              <p className="text-[13px] text-kumo-subtle">No images match.</p>
              <button type="button" onClick={() => { setFormat('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {visible.map((im) => {
                const meta = FORMAT_META[im.format]
                const active = im.id === selected.id
                return (
                  <li key={im.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(im.id)}
                      aria-pressed={active}
                      aria-label={`Image: ${im.filename}`}
                      className={`press group flex w-full flex-col overflow-hidden rounded-xl border text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${active ? 'border-kumo-brand bg-kumo-fill' : 'border-kumo-line bg-kumo-base hover:bg-kumo-fill/60'}`}
                    >
                      {/* Honest placeholder — we never fetch/fake bytes for a sample image. A gradient
                          tile with the format glyph + a signed-URL lock when private. */}
                      <span className="relative flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-kumo-brand/15 via-kumo-base to-kumo-base">
                        <ImagesIcon size={26} weight="light" className="text-kumo-brand/70" />
                        {im.requireSignedURLs && (
                          <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-kumo-base/90 text-kumo-brand" aria-hidden>
                            <Lock size={11} weight="bold" />
                          </span>
                        )}
                        <span className="absolute bottom-1.5 left-1.5 rounded bg-kumo-base/90 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-kumo-default">
                          {meta.label}
                        </span>
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5 px-2.5 py-2">
                        <span className="truncate font-mono text-[11px] font-medium text-kumo-default">{im.filename}</span>
                        <span className="truncate text-[10px] text-kumo-inactive">{im.folder}/ · {im.width}×{im.height} · {formatBytes(im.sizeBytes)}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* Selected image detail */}
        <ImageDetail key={selected.id} image={selected} />
      </div>
    </div>
  )
}

/**
 * The selected-image detail — a large honest placeholder (sample · no bytes fetched), the metadata
 * (format · dimensions · aspect · size · folder · access) and the delivery VARIANT list. Each variant
 * row carries a copy button for its `imagedelivery.net` URL (the signature interaction — real + useful
 * even on sample data), with a transient cyan confirmation.
 */
function ImageDetail({ image }: { image: CfImage }) {
  const meta = FORMAT_META[image.format]
  const [copied, setCopied] = useState<string | null>(null)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Transform playground — Cloudflare Images' signature URL-based (flexible-variant) transforms. Resets
  // to the default per selected image (ImageDetail remounts via key={selected.id}). Pure composition
  // through transformUrl/describeTransform (unit-proven); the live URL is the real CF delivery shape.
  const [tx, setTx] = useState<TransformOptions>(DEFAULT_TRANSFORM)
  const setTxField = (patch: Partial<TransformOptions>) => setTx((p) => ({ ...p, ...patch }))
  const txUrl = transformUrl(ACCOUNT_HASH, image.id, tx)
  const txCopied = copied === '__transform__'

  useEffect(() => {
    setCopied(null)
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
    }
  }, [image])

  const copy = useCallback(async (variant: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(variant)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(null), 1800)
    } catch {
      // Clipboard can be unavailable (insecure context / denied) — fail quietly; the URL stays visible.
    }
  }, [])

  const stats = [
    { label: 'Format', value: meta.label },
    { label: 'Dimensions', value: `${image.width}×${image.height}` },
    { label: 'Aspect', value: aspectRatio(image.width, image.height) },
    { label: 'Size', value: formatBytes(image.sizeBytes) },
  ]

  return (
    <aside aria-label={`Image: ${image.filename}`} className="flex min-w-0 flex-col gap-4 self-start rounded-2xl border border-kumo-line bg-kumo-base p-5">
      <div className="min-w-0">
        <h2 className="truncate font-mono text-[15px] font-semibold tracking-[-0.2px] text-kumo-strong">{image.filename}</h2>
        <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-kumo-subtle">
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
          {image.folder}/ · uploaded by {image.gadget} · {image.uploaded}
        </p>
      </div>

      {/* Honest placeholder preview (a subtle brand-tint border marks a signed/private image). */}
      <div className={`flex items-center justify-center rounded-xl border bg-gradient-to-br from-kumo-brand/10 via-kumo-base to-kumo-base py-10 ${image.requireSignedURLs ? 'border-kumo-brand/40' : 'border-kumo-line'}`}>
        <div className="flex flex-col items-center gap-2 text-center">
          <ImagesIcon size={34} weight="light" className="text-kumo-brand" />
          <p className="text-[11px] text-kumo-inactive">Sample image · no bytes fetched</p>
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
        <Lock size={12} weight="bold" className={image.requireSignedURLs ? 'text-kumo-brand' : 'text-kumo-inactive'} />
        {image.requireSignedURLs ? 'Private — delivery requires a signed URL token.' : 'Public — served to anyone with the delivery URL.'}
      </div>

      {/* Delivery variants */}
      <div className="border-t border-kumo-line pt-3">
        <div className="flex items-center gap-1.5">
          <FrameCorners size={14} weight="bold" className="text-kumo-brand" />
          <h3 className="text-[13px] font-semibold text-kumo-strong">Delivery variants</h3>
          <span className="rounded-full border border-kumo-line bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">Preview · sample</span>
        </div>
        <ul className="mt-3 flex flex-col gap-1.5" aria-label={`Variants for ${image.filename}`}>
          {CF_VARIANTS.map((v) => {
            const url = deliveryUrl(ACCOUNT_HASH, image.id, v.name)
            const isCopied = copied === v.name
            return (
              <li key={v.name} className="flex items-center gap-2 rounded-lg border border-kumo-line/60 px-2.5 py-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-kumo-tint">
                  <Crop size={13} weight="bold" className="text-kumo-brand" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-mono text-[12px] font-medium text-kumo-default">{v.name}</span>
                  <span className="mt-0.5 block truncate text-[10px] text-kumo-inactive">
                    {v.width}{v.height ? `×${v.height}` : 'w'} · {v.fit}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => copy(v.name, url)}
                  aria-label={`Copy delivery URL for the ${v.name} variant`}
                  className={`press inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${isCopied ? 'bg-kumo-brand/15 text-kumo-brand' : 'bg-kumo-tint text-kumo-default hover:bg-kumo-line'}`}
                >
                  {isCopied ? <Check size={12} weight="bold" /> : <Copy size={12} weight="bold" />}
                  <span className="min-w-[5ch] text-left">{isCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <p className="mt-2.5 flex items-start gap-1.5 text-[11px] text-kumo-inactive">
          <ArrowSquareOut size={12} weight="bold" className="mt-0.5 shrink-0 text-kumo-inactive" />
          <span className="break-all font-mono">https://imagedelivery.net/{ACCOUNT_HASH}/{image.id}/&lt;variant&gt;</span>
        </p>
        <p className="mt-1 text-[11px] text-kumo-inactive">Sample image — the live Cloudflare Images upload + delivery bridge is a later slice.</p>
      </div>

      {/* Transform playground — Cloudflare Images' signature URL-based (flexible-variant) transforms:
          compose width/height/fit/quality/format straight into the delivery path and CF resizes +
          converts on the fly (no pre-made variant needed). Real CF URL shape (useful even on sample
          data). AA-safe: accents on borders/dots, every label + value in neutral high-contrast text. */}
      <div className="border-t border-kumo-line pt-3">
        <div className="flex items-center gap-1.5">
          <MagicWand size={14} weight="bold" className="text-kumo-brand" />
          <h3 className="text-[13px] font-semibold text-kumo-strong">Transform on delivery</h3>
          <span className="rounded-full border border-kumo-line bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">URL-based</span>
        </div>
        <p className="mt-1.5 text-[11px] leading-[15px] text-kumo-inactive">
          No pre-made variant needed — Cloudflare Images resizes + converts on the fly straight from the delivery URL.
        </p>

        {/* Width + Height (blank = auto / preserve aspect) */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-kumo-subtle">Width</span>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={tx.width ?? ''}
              onChange={(e) => setTxField({ width: e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0) })}
              placeholder="auto"
              aria-label="Transform width in pixels"
              className="w-full rounded-lg border border-kumo-line bg-kumo-base px-2.5 py-1.5 text-[12px] tabular-nums text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-kumo-subtle">Height</span>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={tx.height ?? ''}
              onChange={(e) => setTxField({ height: e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0) })}
              placeholder="auto"
              aria-label="Transform height in pixels"
              className="w-full rounded-lg border border-kumo-line bg-kumo-base px-2.5 py-1.5 text-[12px] tabular-nums text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
            />
          </label>
        </div>

        {/* Fit */}
        <div className="mt-3">
          <p className="mb-1.5 text-[11px] font-medium text-kumo-subtle">Fit</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Fit mode">
            {TRANSFORM_FITS.map((f) => (
              <TxToggle key={f} label={f} active={tx.fit === f} onClick={() => setTxField({ fit: f })} />
            ))}
          </div>
        </div>

        {/* Quality */}
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[11px] font-medium text-kumo-subtle">Quality</span>
            <span className="rounded border border-kumo-line bg-kumo-tint px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-kumo-strong">{tx.quality ?? 80}</span>
          </div>
          <input
            type="range"
            min={1}
            max={100}
            value={tx.quality ?? 80}
            onChange={(e) => setTxField({ quality: Number(e.target.value) })}
            aria-label="Transform quality, 1 to 100"
            className="w-full cursor-pointer accent-kumo-brand"
          />
        </div>

        {/* Format */}
        <div className="mt-3">
          <p className="mb-1.5 text-[11px] font-medium text-kumo-subtle">Format</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Output format">
            {TRANSFORM_FORMATS.map((f) => (
              <TxToggle key={f} label={f === 'auto' ? 'auto' : f.toUpperCase()} active={tx.format === f} onClick={() => setTxField({ format: f })} />
            ))}
          </div>
        </div>

        {/* Live flexible-variant URL + copy */}
        <div className="mt-3 rounded-lg border border-kumo-brand/30 bg-kumo-brand/5 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-kumo-strong">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-kumo-brand" aria-hidden />
              <span className="truncate">{describeTransform(tx)}</span>
            </span>
            <button
              type="button"
              onClick={() => copy('__transform__', txUrl)}
              aria-label="Copy the transform delivery URL"
              className={`press inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${txCopied ? 'bg-kumo-brand/15 text-kumo-brand' : 'bg-kumo-tint text-kumo-default hover:bg-kumo-line'}`}
            >
              {txCopied ? <Check size={12} weight="bold" /> : <Copy size={12} weight="bold" />}
              <span className="min-w-[5ch] text-left">{txCopied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <p data-testid="transform-url" className="mt-2 break-all font-mono text-[11px] leading-[16px] text-kumo-default">{txUrl}</p>
        </div>
      </div>
    </aside>
  )
}

/** A compact single-select toggle pill for the transform playground (fit / format). AA-safe: the active
 *  state is a brand border + tint fill with NEUTRAL strong text (never small colored text — see memory
 *  kumo-accent-text-not-aa-in-light); keyboard-operable with a focus ring + aria-pressed. */
function TxToggle({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`press cursor-pointer rounded-md border px-2 py-1 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${active ? 'border-kumo-brand bg-kumo-brand/10 text-kumo-strong' : 'border-kumo-line bg-kumo-base text-kumo-subtle hover:bg-kumo-tint'}`}
    >
      {label}
    </button>
  )
}
