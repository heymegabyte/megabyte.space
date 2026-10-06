/**
 * SurfaceFilterPill — the shared filter-pill button used across the demo "Resources" surfaces' filter
 * rows (/notifications · /approvals · /tasks · /tools · /presence · /environments · /ai-gateway · /logs ·
 * /domains · /queues · /secrets · /storage · /compute · /metrics · /permissions · /provenance · /workflows
 * · /vectorize · /durable-objects · /email). Extracted (fire-189 compression) from 19 byte-identical local
 * copies — a single source of truth for the pill's look + a11y contract.
 *
 * `dot` is OPTIONAL: surfaces whose filter carries a category color pass a `bg-kumo-*` dot (graphical, so
 * AA-exempt per [[kumo-accent-text-not-aa-in-light]]); surfaces without a per-option color omit it. The
 * active pill uses the neutral fill/strong tokens; inactive is subtle. Output is byte-identical to the
 * originals, so migrating a route to this is a zero-visual-change refactor.
 */
export function FilterPill({ label, count, dot, active, onClick }: { label: string; count: number; dot?: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${
        active ? 'border-kumo-line bg-kumo-fill text-kumo-strong' : 'border-transparent text-kumo-subtle hover:bg-kumo-tint hover:text-kumo-default'
      }`}
    >
      {dot && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />}
      {label}
      <span className="tabular-nums text-kumo-inactive">{count}</span>
    </button>
  )
}
