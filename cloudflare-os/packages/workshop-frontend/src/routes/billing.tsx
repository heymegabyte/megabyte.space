import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { Cube, CurrencyDollar, Gauge, Lightning, Receipt } from '@phosphor-icons/react'
import type { CloudflareUsageInfo } from '@gadgets/workshop-shared/api'
import { useAuthenticatedApi } from '../AuthContext'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  SAMPLE_GADGET_COSTS,
  SPEND_SERIES,
  formatUsd,
  seriesMax,
  totalRequests,
  totalSpend,
} from '../billing'

/**
 * Billing — the cost/usage surface (the "Costs / governance everywhere" North-Star characteristic).
 * HYBRID + HONEST: the Usage card is LIVE (AuthenticatedApi.getCloudflareUsage — daily used/limit +
 * AI Gateway balance + connection, handling every account state fail-soft), while the per-gadget cost
 * breakdown + the 14-day spend trend are clearly-labeled SAMPLE (real per-gadget metering is a later
 * slice). Derived logic (totals, money, series max) is unit-proven in billing.test.ts.
 */
export const Route = createFileRoute('/billing')({
  component: BillingPage,
})

function UsageCard() {
  const { authenticatedApi } = useAuthenticatedApi()
  const [usage, setUsage] = useState<CloudflareUsageInfo | null>(null)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    let cancelled = false
    authenticatedApi.getCloudflareUsage()
      .then((u) => { if (!cancelled) { setUsage(u); setLoaded(true) } })
      .catch(() => { if (!cancelled) setLoaded(true) })
    return () => { cancelled = true }
  }, [authenticatedApi])

  // Resolve the real account state into a headline + sub + optional progress.
  let headline = 'Loading…'
  let sub = 'Reading your Cloudflare usage'
  let pct: number | null = null
  if (loaded) {
    if (!usage) {
      headline = 'Usage unavailable'
      sub = 'Could not read usage right now'
    } else if (usage.unlimited || !usage.cloudflareLimitsEnabled) {
      headline = 'Unlimited'
      sub = usage.connected && usage.accountName ? `Limits off · ${usage.accountName}` : 'Limits disabled for this workspace'
    } else {
      headline = `${usage.dailyUsed.toLocaleString('en-US')} / ${usage.dailyLimit.toLocaleString('en-US')}`
      sub = `${usage.remaining.toLocaleString('en-US')} left today${usage.connected && usage.accountName ? ` · ${usage.accountName}` : ''}`
      pct = usage.dailyLimit > 0 ? Math.min(100, Math.round((usage.dailyUsed / usage.dailyLimit) * 100)) : null
    }
  }
  const balance = loaded && usage && usage.balance !== null ? `$${usage.balance.toFixed(2)}` : null

  return (
    <li className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-kumo-subtle">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-kumo-brand/10 text-kumo-brand">
            <Gauge size={16} weight="regular" />
          </span>
          <span className="text-[12px] font-medium tracking-[-0.1px]">Usage today</span>
        </div>
        {/* This card is REAL (not sample) — mark it Live. */}
        <span className="shrink-0 rounded-full bg-kumo-brand px-2 py-0.5 text-[10px] font-medium leading-none text-kumo-inverse">Live</span>
      </div>
      <p className="mt-3 truncate text-[22px] font-semibold leading-none tracking-[-0.6px] text-kumo-strong">{headline}</p>
      <p className="mt-1.5 truncate text-[11px] leading-4 text-kumo-subtle">{sub}</p>
      {pct !== null && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-kumo-tint">
          <div className="h-full rounded-full bg-kumo-brand" style={{ width: `${pct}%` }} />
        </div>
      )}
      {balance && (
        <p className="mt-2 text-[11px] font-medium text-kumo-default">AI Gateway balance: {balance}</p>
      )}
    </li>
  )
}

function BillingPage() {
  useDocumentTitle('Billing')
  const spend = useMemo(() => totalSpend(SAMPLE_GADGET_COSTS), [])
  const requests = useMemo(() => totalRequests(SAMPLE_GADGET_COSTS), [])
  const seriesHi = useMemo(() => seriesMax(SPEND_SERIES), [])
  const topSpend = useMemo(() => Math.max(...SAMPLE_GADGET_COSTS.map((c) => c.spend)), [])

  return (
    <div
      tabIndex={0}
      aria-label="Billing"
      className="mx-auto flex h-full w-full max-w-5xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Billing</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Live Cloudflare usage, plus what each gadget costs you — so spend never surprises you.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Receipt size={13} weight="bold" className="text-kumo-brand" />
          Live usage · sample costs
        </span>
      </header>

      {/* Top row: REAL usage (Live) + sample month-to-date totals */}
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <UsageCard />
        <li className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
          <div className="flex items-center gap-2 text-kumo-subtle">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-kumo-brand/10 text-kumo-brand">
              <CurrencyDollar size={16} weight="regular" />
            </span>
            <span className="text-[12px] font-medium tracking-[-0.1px]">Spend · this month</span>
          </div>
          <p className="mt-3 text-[22px] font-semibold leading-none tracking-[-0.6px] text-kumo-strong">{formatUsd(spend)}</p>
          <p className="mt-1.5 text-[11px] text-kumo-subtle">across {SAMPLE_GADGET_COSTS.length} gadgets</p>
        </li>
        <li className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
          <div className="flex items-center gap-2 text-kumo-subtle">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-kumo-brand/10 text-kumo-brand">
              <Lightning size={16} weight="regular" />
            </span>
            <span className="text-[12px] font-medium tracking-[-0.1px]">Requests · this month</span>
          </div>
          <p className="mt-3 text-[22px] font-semibold leading-none tracking-[-0.6px] text-kumo-strong">{requests.toLocaleString('en-US')}</p>
          <p className="mt-1.5 text-[11px] text-kumo-subtle">model calls billed</p>
        </li>
      </ul>

      {/* Cost by gadget (sample) */}
      <section className="mt-4 rounded-2xl border border-kumo-line bg-kumo-base p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-semibold tracking-[-0.1px] text-kumo-strong">Cost by gadget</h2>
          <span className="text-[11px] font-medium text-kumo-inactive">sample data · this month</span>
        </div>
        <ul className="mt-3.5 flex flex-col gap-3">
          {SAMPLE_GADGET_COSTS.map((c) => (
            <li key={c.name}>
              <div className="flex items-center justify-between gap-3 text-[12px]">
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <Cube size={13} weight="regular" className="shrink-0 text-kumo-subtle" />
                  <span className="truncate font-medium text-kumo-default">{c.name}</span>
                  <span className="hidden shrink-0 truncate text-[11px] text-kumo-inactive sm:inline">{c.model}</span>
                </span>
                <span className="shrink-0 tabular-nums font-medium text-kumo-default">{formatUsd(c.spend)}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-kumo-tint">
                <div className="h-full rounded-full bg-kumo-brand/70" style={{ width: `${Math.round((c.spend / topSpend) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Spend trend (sample) */}
      <section className="mt-4 rounded-2xl border border-kumo-line bg-kumo-base p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-semibold tracking-[-0.1px] text-kumo-strong">Daily spend</h2>
          <span className="text-[11px] font-medium text-kumo-inactive">sample data · last 14 days</span>
        </div>
        <div className="mt-5" role="img" aria-label="Daily spend over the last 14 days (sample data)">
          <div className="flex h-32 items-end gap-1.5">
            {SPEND_SERIES.map((v, i) => (
              <div
                key={i}
                className="min-w-0 flex-1 rounded-t-md bg-gradient-to-t from-kumo-brand/40 to-kumo-brand"
                style={{ height: `${seriesHi > 0 ? Math.max(4, Math.round((v / seriesHi) * 100)) : 0}%` }}
                title={formatUsd(v)}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
