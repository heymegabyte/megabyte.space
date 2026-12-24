import { Hexagon, FileText, Presentation, GridNine } from '@phosphor-icons/react'
import { getGradient } from './BlueprintCard'

export function BlueprintPreviewImage({
  blueprintId,
  title,
  screenshotUrl,
  className,
}: {
  blueprintId: string
  title: string
  screenshotUrl?: string
  className?: string
}) {
  return (
    <div className={`overflow-hidden rounded-xl border border-kumo-line bg-kumo-tint ${className ?? ''}`}>
      {screenshotUrl ? (
        <img
          src={screenshotUrl}
          alt={`Screenshot of ${title}`}
          className="aspect-[16/9] w-full object-cover"
          loading="lazy"
        />
      ) : (
        <BlueprintPreviewPlaceholder id={blueprintId} title={title} />
      )}
    </div>
  )
}

/** The blueprint's type icon, inferred from its title (Docs / Slides / Sheets); default Hexagon. */
function iconForTitle(title?: string): typeof Hexagon {
  const t = (title ?? '').toLowerCase()
  if (t.includes('slide') || t.includes('deck') || t.includes('present')) return Presentation
  if (t.includes('sheet') || t.includes('table') || t.includes('spreadsheet')) return GridNine
  if (t.includes('doc') || t.includes('text') || t.includes('note') || t.includes('write')) return FileText
  return Hexagon
}

/**
 * A gorgeous, BRANDED cover for a blueprint without a screenshot: a per-blueprint cyan/violet gradient
 * wash + soft cyan glows + a fine dot-grid, with a centered glass chip holding the blueprint's TYPE
 * icon. Replaces the old flat-gray document mockup, which read as a perpetual loading skeleton.
 */
export function BlueprintPreviewPlaceholder({ id, title }: { id: string; title?: string }) {
  const Icon = iconForTitle(title)
  return (
    <div className="relative aspect-[16/9] overflow-hidden bg-kumo-base">
      {/* Per-blueprint brand gradient wash (cyan/sky/violet variety, deterministic by id). */}
      <div className={`absolute inset-0 bg-gradient-to-br ${getGradient(id)} opacity-[0.28]`} />
      {/* Soft cyan glows for depth. */}
      <div className="absolute -left-10 -top-6 h-32 w-32 rounded-full bg-kumo-brand/25 blur-3xl" />
      <div className="absolute -right-12 -bottom-8 h-36 w-36 rounded-full bg-kumo-brand/10 blur-3xl" />
      {/* Fine dot-grid texture. */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.15]"
        style={{
          backgroundImage: 'radial-gradient(circle, var(--color-kumo-line) 1px, transparent 1px)',
          backgroundSize: '15px 15px',
        }}
      />
      {/* Bottom scrim for depth. */}
      <div className="absolute inset-0 bg-gradient-to-t from-kumo-base/55 via-transparent to-transparent" />
      {/* Centered glass chip with the type icon. */}
      <div className="absolute inset-0 grid place-items-center">
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-kumo-base/60 text-kumo-brand shadow-[0_2px_12px_rgba(0,0,0,0.25)] ring-1 ring-kumo-line backdrop-blur-sm">
          <Icon size={26} weight="bold" />
        </div>
      </div>
    </div>
  )
}
