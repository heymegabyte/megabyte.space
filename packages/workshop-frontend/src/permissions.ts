/**
 * Permissions data model + pure helpers (the access-governance surface — promotes the /admin
 * "Permissions" mock tab to a real route; North-Star § Governance). Who's on the workspace, what role
 * each has, and which capabilities each role grants. The route (routes/permissions.tsx) is a thin view
 * over this; the derived logic (role counts, capability lookup, invite parsing, filtering) is pure +
 * unit-proven in permissions.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE members + a representative capability matrix (clearly labeled "Preview ·
 * sample data"); the live bridge (a real members table + RBAC enforcement) is a later slice.
 */

export type Role = 'owner' | 'admin' | 'member' | 'viewer'

export const ROLE_META: Record<Role, { label: string; rank: number }> = {
  owner: { label: 'Owner', rank: 0 },
  admin: { label: 'Admin', rank: 1 },
  member: { label: 'Member', rank: 2 },
  viewer: { label: 'Viewer', rank: 3 },
}

export const ROLES: Role[] = ['owner', 'admin', 'member', 'viewer']

export type Capability = { key: string; label: string }

export const CAPABILITIES: Capability[] = [
  { key: 'view', label: 'View dashboards' },
  { key: 'edit', label: 'Edit gadgets' },
  { key: 'deploy', label: 'Deploy gadgets' },
  { key: 'invite', label: 'Invite members' },
  { key: 'secrets', label: 'Manage secrets' },
  { key: 'billing', label: 'Manage billing' },
  { key: 'delete', label: 'Delete workspace' },
]

// Which roles hold which capability. Owner = everything; admin = all but billing/delete; member =
// view/edit; viewer = view only.
export const CAPABILITY_MATRIX: Record<string, Record<Role, boolean>> = {
  view: { owner: true, admin: true, member: true, viewer: true },
  edit: { owner: true, admin: true, member: true, viewer: false },
  deploy: { owner: true, admin: true, member: false, viewer: false },
  invite: { owner: true, admin: true, member: false, viewer: false },
  secrets: { owner: true, admin: true, member: false, viewer: false },
  billing: { owner: true, admin: false, member: false, viewer: false },
  delete: { owner: true, admin: false, member: false, viewer: false },
}

export type MemberStatus = 'active' | 'invited'

export type Member = {
  id: string
  name: string
  email: string
  role: Role
  lastActive: string
  status: MemberStatus
}

/** Does a role hold a capability? Pure lookup (unknown key → false). */
export function canRole(capKey: string, role: Role): boolean {
  return CAPABILITY_MATRIX[capKey]?.[role] ?? false
}

/** Count members by role. Pure. */
export function roleCounts(members: Member[]): Record<Role, number> {
  const counts: Record<Role, number> = { owner: 0, admin: 0, member: 0, viewer: 0 }
  for (const m of members) counts[m.role]++
  return counts
}

/** Count pending (invited, not yet active) members. Pure. */
export function pendingCount(members: Member[]): number {
  return members.filter((m) => m.status === 'invited').length
}

/**
 * Build a pending invite from a typed email + role. Returns null for an invalid email (needs a local
 * part, an @, and a dotted domain). Pure + bounded (email trimmed + capped). The name is derived from
 * the local part so the row renders nicely before the invitee sets one.
 */
export function makeInvite(email: string, role: Role, id: string): Member | null {
  const e = email.trim().toLowerCase().slice(0, 254)
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return null
  const local = e.split('@')[0]
  const name = local.replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  return { id, name, email: e, role, lastActive: 'never', status: 'invited' }
}

/**
 * Filter by role ('all' = no role filter) + a free-text query (case-insensitive substring over name +
 * email). Order preserved. Pure — the interactive members list runs entirely through this.
 */
export function filterMembers(members: Member[], role: Role | 'all', query: string): Member[] {
  const q = query.trim().toLowerCase()
  return members.filter((m) => {
    if (role !== 'all' && m.role !== role) return false
    if (!q) return true
    return `${m.name} ${m.email}`.toLowerCase().includes(q)
  })
}

/** A minimal current-user shape — only what the live "your access" band reads (from whoami). */
export type AccessMeLike = { name: string; id: string }

export type AccessSummary = { headline: string; sub: string; state: 'loading' | 'unavailable' | 'active' }

/**
 * Summarize the REAL signed-in operator (from AuthenticatedApi.whoami) into the live "your access"
 * band: who you are + that you own this workspace (each user owns their own per-user workspace, so the
 * signed-in operator is its Owner). Fail-soft: loading / unavailable (the RPC failed) / active. Pure —
 * mirrors presence.ts summarizePresence. GUARANTEED non-empty: there is always a logged-in user on this
 * authed surface (unlike the fire-202 connected-accounts empty case). The login `id` (usually an email)
 * is shown beside the role only when it adds information.
 */
export function summarizeAccess(me: AccessMeLike | null, loaded: boolean): AccessSummary {
  if (!loaded) return { headline: 'Loading…', sub: 'Checking your access', state: 'loading' }
  if (!me) return { headline: 'Unavailable', sub: "Couldn't read your access right now", state: 'unavailable' }
  const id = me.id.trim()
  const name = me.name.trim() || id || 'You'
  const sub = id && id !== name ? `${id} · Owner` : 'Owner'
  return { headline: name, sub, state: 'active' }
}

/** How many of the known capabilities a role holds (pure; reuses the matrix). Owner = all. */
export function roleCapabilityCount(role: Role): number {
  return CAPABILITIES.filter((c) => canRole(c.key, role)).length
}

export const SAMPLE_MEMBERS: Member[] = [
  { id: 'u1', name: 'Brian Zalewski', email: 'brian@megabyte.space', role: 'owner', lastActive: 'now', status: 'active' },
  { id: 'u2', name: 'Ava Chen', email: 'ava@megabyte.space', role: 'admin', lastActive: '2h ago', status: 'active' },
  { id: 'u3', name: 'Marcus Reyes', email: 'marcus@globex.com', role: 'admin', lastActive: '1d ago', status: 'active' },
  { id: 'u4', name: 'Priya Natarajan', email: 'priya@acme.com', role: 'member', lastActive: '3h ago', status: 'active' },
  { id: 'u5', name: 'Tomás Ibarra', email: 'tomas@acme.com', role: 'member', lastActive: '5d ago', status: 'active' },
  { id: 'u6', name: 'Dana Lee', email: 'dana@contractor.io', role: 'viewer', lastActive: '1w ago', status: 'active' },
  { id: 'u7', name: 'Sam Okafor', email: 'sam@newhire.co', role: 'member', lastActive: 'never', status: 'invited' },
]
