/**
 * Secrets data model + pure helpers (the encrypted env-vars surface — the ResourcesPanel "Secrets"
 * card: "Encrypted environment variables · Values never shown — set & rotate"). Gadgets read secrets
 * (API keys, tokens) at runtime; this surface lists them with masked values, scope, rotation age, and
 * which gadgets use each. The route (routes/secrets.tsx) is a thin view over this; the derived logic
 * (masking, staleness, filtering, counts) is pure + unit-proven in secrets.test.ts.
 *
 * DEMO-LEVEL + HONEST: values are NEVER shown (masked only — the real contract); SAMPLE secrets
 * clearly labeled "Preview · sample data". The live bridge (Workers secret bindings + a rotation API)
 * is a later slice.
 */

import type { RowAccent } from './surfaceAccent'

export type SecretScope = 'workspace' | 'account'
export const SCOPE_LABEL: Record<SecretScope, string> = {
  workspace: 'Workspace',
  account: 'Account',
}
export const SCOPES: SecretScope[] = ['workspace', 'account']

export const STALE_DAYS = 90 // rotation policy: a secret older than this wants rotating

export type SecretEntry = {
  id: string
  name: string // ENV_VAR_STYLE
  masked: string // the only thing ever displayed
  scope: SecretScope
  updatedAgo: string // human label
  daysAgo: number // for the staleness policy
  usedBy: string[] // gadgets referencing it
}

/**
 * Mask a secret value for display — values are NEVER shown in full. Keeps a short suffix so a human
 * can tell two keys apart; everything else is dots. Pure + bounded (used by the add-secret composer).
 */
export function maskValue(value: string): string {
  const v = value.trim()
  if (!v) return ''
  if (v.length <= 4) return '••••'
  return '••••' + v.slice(-4)
}

/** A secret is stale (wants rotation) once it's older than the policy window. Pure. */
export function isStale(daysAgo: number, maxAgeDays = STALE_DAYS): boolean {
  return daysAgo > maxAgeDays
}

/** Count secrets whose rotation age exceeds the policy. Pure. */
export function staleCount(secrets: SecretEntry[]): number {
  return secrets.filter((s) => isStale(s.daysAgo)).length
}

/**
 * Count secrets still WANTING rotation given the ids the user rotated this session. A secret counts
 * only when it is actually stale AND not yet rotated — rotating a NON-stale secret must never lower
 * the "Needs rotation" stat. This is the single source of truth for the stat strip; the per-row badge
 * uses the same `isStale(daysAgo) && !rotated` test, so the number and the dots can never disagree. Pure.
 */
export function pendingRotationCount(secrets: SecretEntry[], rotated: Record<string, boolean>): number {
  return secrets.filter((s) => isStale(s.daysAgo) && !rotated[s.id]).length
}

/**
 * The shared per-row LEFT-BORDER accent (surfaceAccent.ts) for a secret — 'warning' when it WANTS
 * rotation (stale AND not yet rotated this session), else 'none' (quiet). Keyed on the SAME
 * `isStale(daysAgo) && !rotated` test as pendingRotationCount + the "Needs rotation" badge, so the
 * border, the badge and the stat can never disagree. Rotation is a caution (nothing is broken) → never
 * 'danger'. GRAPHICAL only (AA both themes). Pure.
 */
export function secretAccent(secret: SecretEntry, rotated: Record<string, boolean>): RowAccent {
  return isStale(secret.daysAgo) && !rotated[secret.id] ? 'warning' : 'none'
}

/** Count secrets by scope (for the stat strip + per-scope filter counts). Pure. */
export function scopeCounts(secrets: SecretEntry[]): Record<SecretScope, number> {
  const counts: Record<SecretScope, number> = { workspace: 0, account: 0 }
  for (const s of secrets) counts[s.scope]++
  return counts
}

/**
 * Filter by scope ('all' = no scope filter) + a free-text query (case-insensitive substring over the
 * name + the gadgets that use it). Order preserved. Pure — the interactive list runs through this.
 */
export function filterSecrets(secrets: SecretEntry[], scope: SecretScope | 'all', query: string): SecretEntry[] {
  const q = query.trim().toLowerCase()
  return secrets.filter((s) => {
    if (scope !== 'all' && s.scope !== scope) return false
    if (!q) return true
    return `${s.name} ${s.usedBy.join(' ')}`.toLowerCase().includes(q)
  })
}

/**
 * Build a new secret row from a typed NAME + VALUE (the "Add secret" composer). The value is masked
 * immediately (never stored/shown in full here). Returns null for an empty name/value. Pure + bounded.
 */
export function makeSecret(name: string, value: string, id: string): SecretEntry | null {
  const n = name.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_').slice(0, 64)
  if (!n || !value.trim()) return null
  return { id, name: n, masked: maskValue(value), scope: 'workspace', updatedAgo: 'just now', daysAgo: 0, usedBy: [] }
}

export const SAMPLE_SECRETS: SecretEntry[] = [
  { id: 's1', name: 'ANTHROPIC_API_KEY', masked: '••••4821', scope: 'account', updatedAgo: '12d ago', daysAgo: 12, usedBy: ['Lead Scorer', 'Inbox Agent'] },
  { id: 's2', name: 'OPENAI_API_KEY', masked: '••••9f2a', scope: 'account', updatedAgo: '12d ago', daysAgo: 12, usedBy: ['Lead Scorer'] },
  { id: 's3', name: 'STRIPE_SECRET_KEY', masked: '••••live', scope: 'account', updatedAgo: '114d ago', daysAgo: 114, usedBy: ['Billing', 'Booking Agent'] },
  { id: 's4', name: 'RESEND_API_KEY', masked: '••••re_1', scope: 'workspace', updatedAgo: '3d ago', daysAgo: 3, usedBy: ['Inbox Agent'] },
  { id: 's5', name: 'CLEARBIT_TOKEN', masked: '••••cb44', scope: 'workspace', updatedAgo: '140d ago', daysAgo: 140, usedBy: ['Lead Scorer'] },
  { id: 's6', name: 'SLACK_WEBHOOK_URL', masked: '••••T0a9', scope: 'workspace', updatedAgo: '21d ago', daysAgo: 21, usedBy: ['Automations'] },
  { id: 's7', name: 'TWILIO_AUTH_TOKEN', masked: '••••a1b2', scope: 'account', updatedAgo: '6d ago', daysAgo: 6, usedBy: ['Booking Agent'] },
]
