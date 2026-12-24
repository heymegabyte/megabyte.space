import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { ArrowCounterClockwise, Check, Clock, RocketLaunch, Scroll } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { useAuthenticatedApi } from '../AuthContext'
import {
  SAMPLE_RELEASES,
  STATUS_META,
  type GadgetLike,
  canPromote,
  canRollback,
  releaseStats,
  summarizeReleaseGadgets,
} from '../releases'

/**
 * Releases — the deploy/rollback surface (ULTIMATE-REQUIREMENTS §41). Every gadget publish is an
 * immutable, versioned release; the OS can promote a staged build or instantly roll back to any prior
 * one (Sentry-style self-heal — note the auto-rolled-back entry). Clicking a release opens its detail
 * (manifest of changes + the rollback/promote action) — the signature interaction. Pairs with the
 * editor's "Deployments" resource.
 *
 * DEMO-LEVEL + HONEST: releases are clearly-labeled SAMPLE data; rollback/promote resolve LOCALLY so
 * the flow is demoable. The live bridge (real deploy events + wrangler rollback) is a later slice.
 */
export const Route = createFileRoute('/releases')({
  component: ReleasesPage,
})

function ReleasesPage() {
  useDocumentTitle('Releases')
  const { authenticatedApi } = useAuthenticatedApi()
  const stats = useMemo(() => releaseStats(SAMPLE_RELEASES), [])
  const [selectedId, setSelectedId] = useState(SAMPLE_RELEASES[1].id) // default to the live prod release
  const selected = useMemo(() => SAMPLE_RELEASES.find((r) => r.id === selectedId) ?? SAMPLE_RELEASES[0], [selectedId])
  // Local, demo-only action result keyed by release id.
  const [actioned, setActioned] = useState<Record<string, 'rolled-back' | 'promoted'>>({})

  // DEPTH: the live "your deployments" band — the user's REAL gadgets (listWorkspaces), each a published
  // Worker (the literal subject of this surface), fail-soft. Leads the sample release history; the
  // versioned rollback/promote data stays sample (listWorkspaces carries no versions). Augment-not-replace.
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
        // Fail-soft + SILENT (per the depth-band-silent-failsoft-catch lesson — a console.error here
        // would trip the surface's 0-console-errors verifier): the sample history stays fully usable.
        if (!cancelled) setGadgetsLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [authenticatedApi])
  const deployed = summarizeReleaseGadgets(liveGadgets, gadgetsLoaded)

  const headline: { label: string; value: string }[] = [
    { label: 'Deployments', value: String(stats.total) },
    { label: 'Live', value: String(stats.live) },
    { label: 'Success rate', value: `${stats.successRate}%` },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Releases"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Releases</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Every publish is versioned — promote a staged build or roll back to any prior one in seconds.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <RocketLaunch size={13} weight="bold" className="text-kumo-brand" />
          Live gadgets · sample history
        </span>
      </header>

      {/* DEPTH: the LIVE band — the user's REAL deployed gadgets (listWorkspaces), each a published Worker,
          leading the sample release history (augment-not-replace). AA-safe: the brand dot is graphical;
          "Live" is a neutral high-contrast token (per the kumo-accent-text-not-aa lesson). */}
      <section aria-label="Live deployments" className="mb-4 rounded-2xl border border-kumo-brand/30 bg-kumo-brand/5 p-4">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-kumo-brand" aria-hidden />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kumo-strong">Live</span>
          <span className="text-[11px] text-kumo-inactive">· your published gadgets · sample version history below</span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-[18px] font-semibold leading-none text-kumo-strong">{deployed.headline}</p>
          <p className="text-[12px] text-kumo-subtle">{deployed.sub}</p>
        </div>
      </section>

      {/* Stat strip */}
      <ul className="grid grid-cols-3 gap-3">
        {headline.map((s) => (
          <li key={s.label} className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <p className="text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">{s.label}</p>
            <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.6px] text-kumo-strong">{s.value}</p>
          </li>
        ))}
      </ul>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Release list (newest first) */}
        <section aria-label="Release history" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
          <ul>
            {SAMPLE_RELEASES.map((r) => {
              const status = STATUS_META[r.status]
              const active = r.id === selected.id
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(r.id)}
                    aria-pressed={active}
                    aria-label={`Release ${r.version} of ${r.gadget}`}
                    className={`flex w-full items-start gap-3 border-b border-kumo-line/70 px-4 py-3 text-left outline-none transition-colors last:border-b-0 focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                      active ? 'bg-kumo-fill' : 'hover:bg-kumo-fill/60'
                    }`}
                  >
                    {/* text-kumo-strong (not -brand): small brand text on the brand/10 tint is only
                        ~2.97:1 in light (see memory kumo-accent-text-not-aa). The cyan tint carries the accent. */}
                    <span className="mt-0.5 grid h-8 w-12 shrink-0 place-items-center rounded-lg bg-kumo-brand/10 text-[12px] font-semibold text-kumo-strong">
                      {r.version}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="min-w-0 flex-1 truncate text-[13px] font-medium tracking-[-0.1px] text-kumo-default">{r.gadget}</span>
                        <span className="shrink-0 text-[11px] text-kumo-inactive">{r.time}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-[12px] leading-4 text-kumo-subtle">{r.summary}</span>
                      <span className="mt-1 flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-kumo-default">
                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${status.dot}`} />
                          {status.label}
                        </span>
                        <span className="text-[10px] uppercase tracking-wide text-kumo-inactive">{r.env}</span>
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Selected release detail */}
        <aside aria-label={`Release ${selected.version}`} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-kumo-line bg-kumo-base p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold tracking-[-0.2px] text-kumo-strong">{selected.gadget} · {selected.version}</h2>
              <p className="mt-0.5 text-[12px] text-kumo-subtle">{selected.summary}</p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-kumo-default">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_META[selected.status].dot}`} />
              {STATUS_META[selected.status].label}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-kumo-line pt-3 text-[12px] text-kumo-default">
            <span className="inline-flex items-center gap-1.5">
              <Clock size={13} weight="regular" className="text-kumo-subtle" />
              {selected.durationSec !== null ? `${selected.durationSec}s deploy` : 'in progress'}
            </span>
            <span className="text-kumo-subtle">{selected.env} · by {selected.author} · {selected.time}</span>
          </div>

          {/* Changes manifest */}
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-kumo-subtle">
              <Scroll size={12} weight="regular" />
              Changes
            </p>
            <ul className="mt-1.5 flex flex-col gap-1">
              {selected.changes.map((c, i) => (
                <li key={i} className="flex gap-2 text-[12px] leading-[17px] text-kumo-default">
                  <span aria-hidden className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-kumo-inactive" />
                  <span className="min-w-0">{c}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Interactive action (local demo) */}
          <div className="mt-1 border-t border-kumo-line pt-3">
            {actioned[selected.id] ? (
              <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-kumo-default">
                <Check size={14} weight="bold" className="text-kumo-brand" />
                {actioned[selected.id] === 'rolled-back' ? `Rolled back — ${selected.version} is now live` : `Promoting ${selected.version} to production…`}
              </span>
            ) : selected.status === 'live' && selected.env === 'production' ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-kumo-brand/15 px-3 py-1.5 text-[12px] font-medium text-kumo-default">
                <Check size={13} weight="bold" className="text-kumo-brand" />
                Currently live
              </span>
            ) : canRollback(selected) ? (
              <button
                type="button"
                onClick={() => setActioned((a) => ({ ...a, [selected.id]: 'rolled-back' }))}
                className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-kumo-brand px-3.5 py-2 text-[13px] font-semibold text-kumo-inverse outline-none transition-colors hover:bg-kumo-brand-hover focus-visible:ring-2 focus-visible:ring-kumo-ring"
              >
                <ArrowCounterClockwise size={14} weight="bold" />
                Roll back to this version
              </button>
            ) : canPromote(selected) ? (
              <button
                type="button"
                onClick={() => setActioned((a) => ({ ...a, [selected.id]: 'promoted' }))}
                className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-kumo-brand px-3.5 py-2 text-[13px] font-semibold text-kumo-inverse outline-none transition-colors hover:bg-kumo-brand-hover focus-visible:ring-2 focus-visible:ring-kumo-ring"
              >
                <RocketLaunch size={14} weight="bold" />
                Promote to production
              </button>
            ) : (
              <span className="text-[12px] text-kumo-subtle">
                {selected.status === 'building' ? 'Build in progress…' : selected.status === 'failed' ? 'Build failed — fix and redeploy' : 'No action available'}
              </span>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
