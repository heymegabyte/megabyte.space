/**
 * Domains data model + pure helpers (the custom-routes surface — the ResourcesPanel "Domains" card:
 * "Custom routes this gadget serves · *.megabyte.space + custom"). Every published gadget can serve a
 * subdomain or a brought-your-own custom domain; this surface lists them with DNS + SSL + traffic
 * state. The route (routes/domains.tsx) is a thin view over this; the derived logic (status counts,
 * filtering, total traffic) is pure + unit-proven in domains.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE domains (clearly labeled "Preview · sample data"); the live bridge
 * (Cloudflare for SaaS custom hostnames + DNS/SSL provisioning via the API) is a later slice.
 */

import type { RowAccent } from './surfaceAccent'

export type DomainStatus = 'active' | 'pending' | 'error'

// Accent on the DOT + a per-status row LEFT-BORDER (both graphical) + a severity rank; labels render
// in neutral text (AA both themes — small colored text fails light-mode contrast, see memory
// kumo-accent-text-not-aa-in-light). active = healthy (quiet, no row accent); pending = warning;
// error = danger (the attention rows get the border so a broken DNS/SSL row pops at a glance).
export const STATUS_META: Record<DomainStatus, { label: string; dot: string; rank: number; accent: RowAccent }> = {
  active: { label: 'Active', dot: 'bg-kumo-success', rank: 0, accent: 'none' },
  pending: { label: 'Pending DNS', dot: 'bg-kumo-warning', rank: 1, accent: 'warning' },
  error: { label: 'Error', dot: 'bg-kumo-danger', rank: 2, accent: 'danger' },
}

export const STATUSES: DomainStatus[] = ['active', 'pending', 'error']

export type SslState = 'active' | 'provisioning' | 'none'
export const SSL_LABEL: Record<SslState, string> = {
  active: 'SSL active',
  provisioning: 'SSL provisioning',
  none: 'No SSL',
}

export type DomainEntry = {
  id: string
  host: string // the hostname served
  target: string // the gadget/workspace it routes to
  status: DomainStatus
  ssl: SslState
  dns: string // the DNS instruction/record (CNAME target), shown for pending/error
  added: string
  requests24h: number
}

/** Count domains by status (for the stat strip + per-status filter counts). Pure. */
export function statusCounts(domains: DomainEntry[]): Record<DomainStatus, number> {
  const counts: Record<DomainStatus, number> = { active: 0, pending: 0, error: 0 }
  for (const d of domains) counts[d.status]++
  return counts
}

/** Total 24h requests across all domains (for the traffic stat). Pure. */
export function totalRequests(domains: DomainEntry[]): number {
  return domains.reduce((n, d) => n + d.requests24h, 0)
}

/**
 * Filter by status ('all' = no status filter) + a free-text query (case-insensitive substring over
 * host + target). Order preserved. Pure — the interactive surface runs entirely through this.
 */
export function filterDomains(domains: DomainEntry[], status: DomainStatus | 'all', query: string): DomainEntry[] {
  const q = query.trim().toLowerCase()
  return domains.filter((d) => {
    if (status !== 'all' && d.status !== status) return false
    if (!q) return true
    return `${d.host} ${d.target}`.toLowerCase().includes(q)
  })
}

/**
 * Build a new (optimistic, pending) domain from a typed hostname — the "Add domain" composer. Returns
 * null for an empty/invalid host so the UI can no-op. Pure + bounded (host trimmed, capped) so it's
 * unit-testable without a backend (per the bound-client-supplied-keys lesson).
 */
export function makePendingDomain(host: string, id: string): DomainEntry | null {
  const h = host.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')
  if (!h || !h.includes('.') || h.length > 253) return null
  return {
    id,
    host: h,
    target: 'unassigned',
    status: 'pending',
    ssl: 'provisioning',
    dns: 'CNAME → gadgets.megabyte.space',
    added: 'just now',
    requests24h: 0,
  }
}

export const SAMPLE_DOMAINS: DomainEntry[] = [
  { id: 'd1', host: 'click-counter.megabyte.space', target: 'Click Counter', status: 'active', ssl: 'active', dns: 'CNAME → gadgets.megabyte.space', added: '2w ago', requests24h: 8420 },
  { id: 'd2', host: 'app.acme.com', target: 'Lead Scorer', status: 'active', ssl: 'active', dns: 'CNAME → gadgets.megabyte.space', added: '1mo ago', requests24h: 3110 },
  { id: 'd3', host: 'pricing.megabyte.space', target: 'Pricing Page', status: 'active', ssl: 'active', dns: 'CNAME → gadgets.megabyte.space', added: '3w ago', requests24h: 1270 },
  { id: 'd4', host: 'book.starlight-dental.com', target: 'Booking Agent', status: 'pending', ssl: 'provisioning', dns: 'CNAME book → gadgets.megabyte.space (not detected yet)', added: '2h ago', requests24h: 0 },
  { id: 'd5', host: 'status.megabyte.space', target: 'Status Page', status: 'active', ssl: 'active', dns: 'CNAME → gadgets.megabyte.space', added: '5d ago', requests24h: 640 },
  { id: 'd6', host: 'shop.oldrecords.co', target: 'Inbox Agent', status: 'error', ssl: 'none', dns: 'CNAME points to the wrong target (old-host.example.com)', added: '4d ago', requests24h: 0 },
  { id: 'd7', host: 'inbox.megabyte.space', target: 'Inbox Agent', status: 'active', ssl: 'active', dns: 'CNAME → gadgets.megabyte.space', added: '1w ago', requests24h: 2080 },
]
