import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowClockwise, Check, Key, MagnifyingGlass, Plus } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  SAMPLE_SECRETS,
  SCOPES,
  SCOPE_LABEL,
  type SecretEntry,
  type SecretScope,
  filterSecrets,
  isStale,
  makeSecret,
  scopeCounts,
  staleCount,
} from '../secrets'

/**
 * Secrets — the encrypted env-vars your gadgets read (the ResourcesPanel "Secrets" card). Values are
 * NEVER shown (masked only — the real contract); each row shows scope, rotation age, and which gadgets
 * use it. The signature interactions: a scope filter + search narrow the list (pure `filterSecrets`),
 * "Rotate" replaces a secret (clears its stale flag), and "Add secret" masks + adds a new one.
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE data; values masked; the live bridge (Workers secret
 * bindings + a rotation API) is a later slice. Derived logic unit-proven in secrets.test.ts.
 */
export const Route = createFileRoute('/secrets')({
  component: SecretsPage,
})

function SecretsPage() {
  useDocumentTitle('Secrets')
  const [scope, setScope] = useState<SecretScope | 'all'>('all')
  const [query, setQuery] = useState('')
  const [added, setAdded] = useState<SecretEntry[]>([])
  const [rotated, setRotated] = useState<Record<string, true>>({})
  const [composerOpen, setComposerOpen] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [draftValue, setDraftValue] = useState('')

  const all = useMemo(() => [...added, ...SAMPLE_SECRETS], [added])
  const counts = useMemo(() => scopeCounts(all), [all])
  const visible = useMemo(() => filterSecrets(all, scope, query), [all, scope, query])
  const filtered = scope !== 'all' || query.trim() !== ''
  const stale = Math.max(0, staleCount(all) - Object.keys(rotated).length)

  function addSecret() {
    const made = makeSecret(draftName, draftValue, `new-${added.length}-${draftName.length}`)
    if (!made) return
    setAdded((a) => [made, ...a])
    setDraftName(''); setDraftValue(''); setComposerOpen(false); setScope('all'); setQuery('')
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Secrets', value: String(all.length) },
    { label: 'Needs rotation', value: String(stale), dot: stale > 0 ? 'bg-kumo-warning' : undefined },
    { label: 'Workspace', value: String(counts.workspace) },
    { label: 'Account', value: String(counts.account) },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Secrets"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Secrets</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Encrypted environment variables your gadgets read at runtime. Values are never shown — set, rotate and audit usage.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Key size={13} weight="bold" className="text-kumo-brand" />
          Preview · sample data
        </span>
      </header>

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

      {/* Controls: scope filter + search + add */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by scope">
          <FilterPill label="All" count={all.length} active={scope === 'all'} onClick={() => setScope('all')} />
          {SCOPES.map((s) => (
            <FilterPill key={s} label={SCOPE_LABEL[s]} count={counts[s]} active={scope === s} onClick={() => setScope(s)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or gadget…"
            aria-label="Search secrets"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
        <button
          type="button"
          onClick={() => setComposerOpen((v) => !v)}
          aria-expanded={composerOpen}
          className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-kumo-brand px-3 py-1.5 text-[12px] font-semibold text-kumo-inverse outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-kumo-ring"
        >
          <Plus size={13} weight="bold" />
          Add secret
        </button>
      </div>

      {/* Add-secret composer */}
      {composerOpen && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-kumo-line bg-kumo-fill/40 p-3">
          <label htmlFor="new-secret-name" className="sr-only">Secret name</label>
          <input
            id="new-secret-name"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            placeholder="SECRET_NAME"
            className="min-w-[160px] flex-1 rounded-lg border border-kumo-line bg-kumo-base px-3 py-1.5 font-mono text-[13px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
          <label htmlFor="new-secret-value" className="sr-only">Secret value</label>
          <input
            id="new-secret-value"
            type="password"
            value={draftValue}
            onChange={(e) => setDraftValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addSecret() }}
            placeholder="value (masked on save)"
            className="min-w-[160px] flex-1 rounded-lg border border-kumo-line bg-kumo-base px-3 py-1.5 text-[13px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
          <button
            type="button"
            onClick={addSecret}
            disabled={!makeSecret(draftName, draftValue, 'probe')}
            className="press inline-flex cursor-pointer items-center rounded-lg bg-kumo-brand px-3 py-1.5 text-[12px] font-semibold text-kumo-inverse outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:cursor-not-allowed disabled:opacity-40"
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => { setComposerOpen(false); setDraftName(''); setDraftValue('') }}
            className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            Cancel
          </button>
          <p className="w-full text-[11px] text-kumo-inactive">The value is masked on save and never shown again — only the last 4 characters stay visible.</p>
        </div>
      )}

      {/* Secrets list */}
      <section aria-label="Secrets" className="mt-4 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <Key size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No secrets match these filters.</p>
            <button type="button" onClick={() => { setScope('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          <ul className="divide-y divide-kumo-line/60">
            {visible.map((s) => {
              const isRotated = !!rotated[s.id]
              const showStale = isStale(s.daysAgo) && !isRotated
              return (
                <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-kumo-brand/10 text-kumo-brand">
                    <Key size={15} weight="regular" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="truncate font-mono text-[13px] font-medium text-kumo-strong">{s.name}</span>
                      <span className="font-mono text-[12px] text-kumo-inactive">{s.masked}</span>
                      {showStale && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-default">
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-kumo-warning" />
                          Needs rotation
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-kumo-inactive">
                      <span className="rounded bg-kumo-tint px-1.5 py-0.5 font-medium text-kumo-subtle">{SCOPE_LABEL[s.scope]}</span>
                      <span>updated {isRotated ? 'just now' : s.updatedAgo}</span>
                      {s.usedBy.length > 0 && <span aria-hidden>·</span>}
                      {s.usedBy.length > 0 && <span className="truncate">used by {s.usedBy.join(', ')}</span>}
                    </span>
                  </span>
                  {isRotated ? (
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-kumo-subtle">
                      <Check size={13} weight="bold" className="text-kumo-success" />
                      Rotated
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRotated((r) => ({ ...r, [s.id]: true }))}
                      aria-label={`Rotate ${s.name}`}
                      className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
                    >
                      <ArrowClockwise size={13} weight="bold" />
                      Rotate
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <p className="mt-3 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {all.length} secrets <button type="button" onClick={() => { setScope('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">· clear</button></>
        ) : (
          <>{all.length} secrets · values never shown · {stale} want rotating (older than {90} days).</>
        )}
      </p>
    </div>
  )
}

function FilterPill({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${
        active ? 'border-kumo-line bg-kumo-fill text-kumo-strong' : 'border-transparent text-kumo-subtle hover:bg-kumo-tint hover:text-kumo-default'
      }`}
    >
      {label}
      <span className="tabular-nums text-kumo-inactive">{count}</span>
    </button>
  )
}
