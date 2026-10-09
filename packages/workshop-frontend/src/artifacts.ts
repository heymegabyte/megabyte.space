/**
 * Artifacts data model + pure helpers (a NEW Resources panel). Artifacts are a first-class NORTH-STAR
 * primitive — the "explorable artifact canvas" where the OS's generated outputs live WITH their VARIANTS:
 * "variants, explorable artifact canvas" (Replit), "everything selectable/inspectable/editable" (Figma),
 * "knowledge→many artifacts" (NotebookLM), "downloadable artifacts" (ULTIMATE-REQUIREMENTS primitive list
 * "Knowledge · Sources · Artifacts"). The DISTINCT angle vs /outputs (which is the flat list of "the
 * artifacts your gadgets produce"): here each artifact carries MULTIPLE candidate variants you step through
 * and select — the generate-variants-then-choose loop. DISTINCT from /outputs (produced-files list) +
 * /releases (versioned deploys). The route is a thin view; the derived logic (counts, filtering, sizes, the
 * variant stepper) is pure + unit-proven in artifacts.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE artifacts ("Preview · sample data"); the live binding (the account's real
 * generated artifacts + variants) is a later slice.
 */

export type ArtifactType = 'document' | 'image' | 'code' | 'dataset' | 'design'
export const TYPE_META: Record<ArtifactType, { label: string; dot: string }> = {
  // Accent on the DOT (graphical); labels render in neutral text (AA both themes).
  document: { label: 'Document', dot: 'bg-kumo-brand' },
  image: { label: 'Image', dot: 'bg-kumo-success' },
  code: { label: 'Code', dot: 'bg-kumo-warning' },
  dataset: { label: 'Dataset', dot: 'bg-kumo-inactive' },
  design: { label: 'Design', dot: 'bg-kumo-brand' },
}
export const TYPES: ArtifactType[] = ['document', 'image', 'code', 'dataset', 'design']

export type Artifact = {
  id: string
  name: string
  type: ArtifactType
  variants: number // how many candidate variants were generated (>= 1)
  selected: number // which variant is chosen (1-based)
  sizeKb: number
  producedBy: string // the agent / skill that produced it
  createdAgo: string
}

/** Count artifacts by type (per-type filter counts). Pure. */
export function typeCounts(artifacts: Artifact[]): Record<ArtifactType, number> {
  const c: Record<ArtifactType, number> = { document: 0, image: 0, code: 0, dataset: 0, design: 0 }
  for (const a of artifacts) c[a.type]++
  return c
}

/**
 * Filter by type ('all' = no type filter) + a free-text query (case-insensitive over name + producedBy).
 * Order preserved. Pure — the interactive list runs entirely through this.
 */
export function filterArtifacts(artifacts: Artifact[], type: ArtifactType | 'all', query: string): Artifact[] {
  const q = query.trim().toLowerCase()
  return artifacts.filter((a) => {
    if (type !== 'all' && a.type !== type) return false
    if (!q) return true
    return `${a.name} ${a.producedBy}`.toLowerCase().includes(q)
  })
}

/** Total candidate variants across all artifacts (stat strip). Pure. */
export function totalVariants(artifacts: Artifact[]): number {
  return artifacts.reduce((sum, a) => sum + a.variants, 0)
}

/** Count of distinct types present (stat strip "Types"). Pure. */
export function distinctTypes(artifacts: Artifact[]): number {
  return new Set(artifacts.map((a) => a.type)).size
}

/** Total size across all artifacts, in KB (stat strip, formatted by fmtSize). Pure. */
export function totalSizeKb(artifacts: Artifact[]): number {
  return artifacts.reduce((sum, a) => sum + a.sizeKb, 0)
}

/**
 * Step an artifact to its NEXT variant (1-based, wrapping): selected → (selected % variants) + 1. Safe for
 * single-variant artifacts (stays 1). Non-targeted artifacts untouched. Pure — the "Next variant" button
 * runs through this (the Replit generate-variants-then-choose loop).
 */
export function applyNextVariant(artifacts: Artifact[], id: string): Artifact[] {
  return artifacts.map((a) => (a.id === id ? { ...a, selected: (a.selected % a.variants) + 1 } : a))
}

/**
 * Select a SPECIFIC variant (1-based) for an artifact — the "Figma frame selector": jump straight to any
 * candidate from the thumbnail strip, not just step. Clamped to 1..variants + rounded, so an out-of-range
 * index can never produce an invalid `selected`. Non-targeted artifacts untouched. Pure.
 */
export function selectVariant(artifacts: Artifact[], id: string, index: number): Artifact[] {
  return artifacts.map((a) => {
    if (a.id !== id) return a
    const clamped = Math.max(1, Math.min(a.variants, Math.round(index)))
    return { ...a, selected: clamped }
  })
}

/** Format a size (KB): 840 → "840 KB" · 1_560 → "1.5 MB". Pure. */
export function fmtSize(kb: number): string {
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`
}

export const SAMPLE_ARTIFACTS: Artifact[] = [
  { id: 'a1', name: 'Homepage hero copy', type: 'document', variants: 3, selected: 1, sizeKb: 12, producedBy: 'Content Agent', createdAgo: '1h ago' },
  { id: 'a2', name: 'Product launch banner', type: 'image', variants: 4, selected: 1, sizeKb: 840, producedBy: 'Media Agent', createdAgo: '2h ago' },
  { id: 'a3', name: 'Pricing page component', type: 'code', variants: 2, selected: 1, sizeKb: 28, producedBy: 'Build Agent', createdAgo: '30m ago' },
  { id: 'a4', name: 'Q3 revenue dataset', type: 'dataset', variants: 1, selected: 1, sizeKb: 1560, producedBy: 'Data Agent', createdAgo: '5h ago' },
  { id: 'a5', name: 'Email nurture sequence', type: 'document', variants: 5, selected: 1, sizeKb: 18, producedBy: 'Writing Agent', createdAgo: '3h ago' },
  { id: 'a6', name: 'Logo refresh', type: 'design', variants: 6, selected: 1, sizeKb: 320, producedBy: 'Design Agent', createdAgo: '1d ago' },
  { id: 'a7', name: 'SQL migration script', type: 'code', variants: 2, selected: 1, sizeKb: 6, producedBy: 'Build Agent', createdAgo: '4h ago' },
  { id: 'a8', name: 'Competitor matrix', type: 'document', variants: 3, selected: 1, sizeKb: 44, producedBy: 'Research Agent', createdAgo: '6h ago' },
]
