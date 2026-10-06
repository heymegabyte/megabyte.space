import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { Globe, MagnifyingGlass, Plus } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  SAMPLE_DOMAINS,
  SSL_LABEL,
  STATUSES,
  STATUS_META,
  type DomainEntry,
  type DomainStatus,
  filterDomains,
  makePendingDomain,
  statusCounts,
  totalRequests,
} from '../domains'

/**
 * Domains — the custom routes your gadgets serve (the ResourcesPanel "Domains" card). Each row is a
 * hostname (subdomain or brought-your-own custom domain) with its DNS + SSL + status + 24h traffic.
 * The signature interactions: a status filter + search narrow the list (pure `filterDomains`), and
 * "Add domain" opens a composer that provisions a new pending domain (pure `makePendingDomain`).
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE data; the live bridge (Cloudflare for SaaS custom
 * hostnames + DNS/SSL provisioning) is a later slice. Derived logic unit-proven in domains.test.ts.
 */
export const Route = createFileRoute('/domains')({
  component: DomainsPage,
})

function DomainsPage() {
  useDocumentTitle('Domains')
  const [status, setStatus] = useState<DomainStatus | 'all'>('all')
  const [query, setQuery] = useState('')
  const [added, setAdded] = useState<DomainEntry[]>([])
  const [composerOpen, setComposerOpen] = useState(false)
  const [draft, setDraft] = useState('')

  const all = useMemo(() => [...added, ...SAMPLE_DOMAINS], [added])
  const counts = useMemo(() => statusCounts(all), [all])
  const visible = useMemo(() => filterDomains(all, status, query), [all, status, query])
  const filtered = status !== 'all' || query.trim() !== ''

  function addDomain() {
    const made = makePendingDomain(draft, `new-${added.length}-${draft.length}`)
    if (!made) return
    setAdded((a) => [made, ...a])
    setDraft('')
    setComposerOpen(false)
    setStatus('all')
    setQuery('')
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Domains', value: String(all.length) },
    { label: 'Active', value: String(counts.active), dot: STATUS_META.active.dot },
    { label: 'Pending', value: String(counts.pending), dot: STATUS_META.pending.dot },
    { label: 'Requests 24h', value: totalRequests(all).toLocaleString() },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Domains"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Domains</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Custom routes your gadgets serve — subdomains and brought-your-own domains, with DNS, SSL and traffic.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Globe size={13} weight="bold" className="text-kumo-brand" />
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

      {/* Controls: status filter + search + add */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
          <FilterPill label="All" count={all.length} active={status === 'all'} onClick={() => setStatus('all')} />
          {STATUSES.map((s) => (
            <FilterPill
              key={s}
              label={STATUS_META[s].label}
              count={counts[s]}
              dot={STATUS_META[s].dot}
              active={status === s}
              onClick={() => setStatus(s)}
            />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search host or gadget…"
            aria-label="Search domains"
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
          Add domain
        </button>
      </div>

      {/* Add-domain composer */}
      {composerOpen && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-kumo-line bg-kumo-fill/40 p-3">
          <label htmlFor="new-domain" className="sr-only">New domain hostname</label>
          <input
            id="new-domain"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addDomain() }}
            placeholder="shop.yourbrand.com"
            className="min-w-[200px] flex-1 rounded-lg border border-kumo-line bg-kumo-base px-3 py-1.5 text-[13px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
          <button
            type="button"
            onClick={addDomain}
            disabled={!makePendingDomain(draft, 'probe')}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-kumo-brand px-3 py-1.5 text-[12px] font-semibold text-kumo-inverse outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:cursor-not-allowed disabled:opacity-40"
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => { setComposerOpen(false); setDraft('') }}
            className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            Cancel
          </button>
          <p className="w-full text-[11px] text-kumo-inactive">We’ll add it as <span className="font-medium text-kumo-subtle">Pending DNS</span> and provision SSL once the CNAME resolves.</p>
        </div>
      )}

      {/* Domain list */}
      <section aria-label="Domains" className="mt-4 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <Globe size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No domains match these filters.</p>
            <button
              type="button"
              onClick={() => { setStatus('all'); setQuery('') }}
              className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-kumo-line/60">
            {visible.map((d) => {
              const meta = STATUS_META[d.status]
              return (
                <li key={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-kumo-brand/10 text-kumo-brand">
                    <Globe size={16} weight="regular" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono text-[13px] font-medium text-kumo-strong">{d.host}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-kumo-inactive">
                      <span>→ {d.target}</span>
                      <span aria-hidden>·</span>
                      <span>{SSL_LABEL[d.ssl]}</span>
                      {d.status !== 'active' && <span className="font-mono text-kumo-inactive">· {d.dns}</span>}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-kumo-tint px-2 py-0.5 text-[11px] font-medium text-kumo-default">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                  <span className="w-20 shrink-0 text-right text-[12px] tabular-nums text-kumo-subtle">
                    {d.requests24h > 0 ? `${d.requests24h.toLocaleString()}` : '—'}
                    <span className="block text-[10px] text-kumo-inactive">req 24h</span>
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <p className="mt-3 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {all.length} domains <button type="button" onClick={() => { setStatus('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">· clear</button></>
        ) : (
          <>{all.length} domains across your gadgets · {counts.active} active, {counts.pending} pending, {counts.error} error.</>
        )}
      </p>
    </div>
  )
}

function FilterPill({ label, count, dot, active, onClick }: { label: string; count: number; dot?: string; active: boolean; onClick: () => void }) {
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
