import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Check, ListChecks, MagnifyingGlass, Minus, Plus, ShieldCheck } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { useAuthenticatedApi } from '../AuthContext'
import { FilterPill } from '../components/SurfaceFilterPill'
import {
  CAPABILITIES,
  ROLES,
  ROLE_META,
  SAMPLE_MEMBERS,
  type AccessMeLike,
  type Member,
  type Role,
  canRole,
  filterMembers,
  makeInvite,
  pendingCount,
  roleCapabilityCount,
  roleCounts,
  summarizeAccess,
} from '../permissions'

/**
 * Permissions — who's on the workspace, their role, and what each role can do (promotes the /admin
 * "Permissions" mock tab to a real route). The signature interactions: a role filter + search narrow
 * the members list (pure `filterMembers`), "Invite member" adds a pending invite (pure `makeInvite`),
 * and a capability matrix shows the RBAC grid. Cross-links to Activity (who-did-what).
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE data; the live bridge (a members table + RBAC
 * enforcement) is a later slice. Derived logic unit-proven in permissions.test.ts.
 */
export const Route = createFileRoute('/permissions')({
  component: PermissionsPage,
})

function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('')
}

function PermissionsPage() {
  useDocumentTitle('Permissions')
  const navigate = useNavigate()
  const { authenticatedApi } = useAuthenticatedApi()
  const [role, setRole] = useState<Role | 'all'>('all')
  const [query, setQuery] = useState('')
  const [invited, setInvited] = useState<Member[]>([])
  const [composerOpen, setComposerOpen] = useState(false)
  const [draftEmail, setDraftEmail] = useState('')
  const [draftRole, setDraftRole] = useState<Role>('member')
  const [me, setMe] = useState<AccessMeLike | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false
    // LIVE: the REAL signed-in operator (whoami) shown as this workspace's Owner — each user owns their
    // own per-user workspace. Fail-soft; always non-empty (there's always a logged-in user on an authed
    // surface). The members list + capability matrix below stay sample (augment-not-replace, DEPTH template).
    authenticatedApi.whoami()
      .then((info) => { if (!cancelled) { setMe({ name: info.name, id: info.id }); setLoaded(true) } })
      .catch(() => { if (!cancelled) setLoaded(true) })
    return () => { cancelled = true }
  }, [authenticatedApi])

  const access = useMemo(() => summarizeAccess(me, loaded), [me, loaded])
  const ownerCaps = roleCapabilityCount('owner')

  const all = useMemo(() => [...invited, ...SAMPLE_MEMBERS], [invited])
  const counts = useMemo(() => roleCounts(all), [all])
  const visible = useMemo(() => filterMembers(all, role, query), [all, role, query])
  const filtered = role !== 'all' || query.trim() !== ''

  function invite() {
    const made = makeInvite(draftEmail, draftRole, `inv-${invited.length}-${draftEmail.length}`)
    if (!made) return
    setInvited((a) => [made, ...a])
    setDraftEmail(''); setComposerOpen(false); setRole('all'); setQuery('')
  }

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Members', value: String(all.length) },
    { label: 'Admins', value: String(counts.owner + counts.admin) },
    { label: 'Pending invites', value: String(pendingCount(all)), dot: pendingCount(all) > 0 ? 'bg-kumo-warning' : undefined },
    { label: 'Capabilities', value: String(CAPABILITIES.length) },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Permissions"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Permissions</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Who's on the workspace, the role each holds, and what every role can do.
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/activity' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <ListChecks size={13} weight="bold" className="text-kumo-brand" />
            View activity
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <ShieldCheck size={13} weight="bold" className="text-kumo-brand" />
            Live you · sample members
          </span>
        </div>
      </header>

      {/* LIVE "your access" — the REAL signed-in operator from whoami (always non-empty: there's always a
          logged-in user on an authed surface), shown as this workspace's Owner. The members list + capability
          matrix below are sample. */}
      <section aria-label="Live your access" className="rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          {/* brand DOT is graphical (AA-exempt); the "Live" word is a neutral token (per kumo-accent-text-not-aa). */}
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· your access</span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-[18px] font-semibold leading-none text-kumo-strong">{access.headline}</p>
          <p className="text-[12px] text-kumo-subtle">{access.sub}</p>
          {access.state === 'active' && (
            <p className="text-[12px] text-kumo-inactive">· full access · {ownerCaps} of {CAPABILITIES.length} capabilities</p>
          )}
        </div>
      </section>

      {/* Stat strip */}
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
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

      {/* Members controls */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by role">
          <FilterPill label="All" count={all.length} active={role === 'all'} onClick={() => setRole('all')} />
          {ROLES.map((r) => (
            <FilterPill key={r} label={ROLE_META[r].label} count={counts[r]} active={role === r} onClick={() => setRole(r)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or email…"
            aria-label="Search members"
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
          Invite member
        </button>
      </div>

      {/* Invite composer */}
      {composerOpen && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-kumo-line bg-kumo-fill/40 p-3">
          <label htmlFor="invite-email" className="sr-only">Invite email</label>
          <input
            id="invite-email"
            type="email"
            value={draftEmail}
            onChange={(e) => setDraftEmail(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') invite() }}
            placeholder="teammate@company.com"
            className="min-w-[200px] flex-1 rounded-lg border border-kumo-line bg-kumo-base px-3 py-1.5 text-[13px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
          <label htmlFor="invite-role" className="sr-only">Invite role</label>
          <select
            id="invite-role"
            value={draftRole}
            onChange={(e) => setDraftRole(e.target.value as Role)}
            className="rounded-lg border border-kumo-line bg-kumo-base px-2.5 py-1.5 text-[13px] text-kumo-default outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            {ROLES.filter((r) => r !== 'owner').map((r) => <option key={r} value={r}>{ROLE_META[r].label}</option>)}
          </select>
          <button
            type="button"
            onClick={invite}
            disabled={!makeInvite(draftEmail, draftRole, 'probe')}
            className="press inline-flex cursor-pointer items-center rounded-lg bg-kumo-brand px-3 py-1.5 text-[12px] font-semibold text-kumo-inverse outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:cursor-not-allowed disabled:opacity-40"
          >
            Invite
          </button>
          <button
            type="button"
            onClick={() => { setComposerOpen(false); setDraftEmail('') }}
            className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Members list */}
      <section aria-label="Members" className="mt-4 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
            <ShieldCheck size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No members match these filters.</p>
            <button type="button" onClick={() => { setRole('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          <ul className="divide-y divide-kumo-line/60">
            {visible.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-kumo-fill text-[12px] font-semibold text-kumo-strong">{initials(m.name)}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="truncate text-[13px] font-medium text-kumo-default">{m.name}</span>
                    {m.status === 'invited' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-default">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-kumo-warning" />
                        Invited
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate font-mono text-[11px] text-kumo-inactive">{m.email} · {m.lastActive}</span>
                </span>
                <span className="shrink-0 rounded-full bg-kumo-tint px-2 py-0.5 text-[11px] font-medium text-kumo-default">{ROLE_META[m.role].label}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="mt-2 px-1 text-[11px] text-kumo-inactive">
        {filtered ? <>Showing {visible.length} of {all.length} members · <button type="button" onClick={() => { setRole('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></> : <>{all.length} members · {counts.owner + counts.admin} can administer · {pendingCount(all)} pending.</>}
      </p>

      {/* Capability matrix */}
      <section aria-label="Capabilities by role" className="mt-5 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
        <div className="border-b border-kumo-line px-4 py-3">
          <h2 className="text-[14px] font-semibold text-kumo-strong">Capabilities by role</h2>
          <p className="mt-0.5 text-[12px] text-kumo-subtle">What each role is allowed to do.</p>
        </div>
        <div className="overflow-x-auto">
          <div className="min-w-[520px]">
            <div className="grid grid-cols-[minmax(0,1fr)_repeat(4,64px)] items-center gap-2 border-b border-kumo-line bg-kumo-fill/40 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-kumo-subtle">
              <span>Capability</span>
              {ROLES.map((r) => <span key={r} className="text-center">{ROLE_META[r].label}</span>)}
            </div>
            <ul>
              {CAPABILITIES.map((c) => (
                <li key={c.key} className="grid grid-cols-[minmax(0,1fr)_repeat(4,64px)] items-center gap-2 border-b border-kumo-line/60 px-4 py-2.5 last:border-b-0">
                  <span className="text-[12px] font-medium text-kumo-default">{c.label}</span>
                  {ROLES.map((r) => (
                    <span key={r} className="flex justify-center">
                      {canRole(c.key, r) ? (
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-kumo-success" title={`${ROLE_META[r].label} can ${c.label.toLowerCase()}`}>
                          <Check size={11} weight="bold" className="text-kumo-inverse" aria-label="allowed" />
                        </span>
                      ) : (
                        <Minus size={13} weight="bold" className="text-kumo-inactive" aria-label="not allowed" />
                      )}
                    </span>
                  ))}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  )
}
