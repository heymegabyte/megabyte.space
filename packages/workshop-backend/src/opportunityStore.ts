// Pure, BOUNDED helpers for the per-user Pulse opportunity stores (dismissed ids + snooze map).
//
// Security note: opportunity ids are CLIENT-SUPPLIED — dismissOpportunity()/snoozeOpportunity() take
// an id straight from the browser. Without bounds, a buggy or hostile client could grow the user's
// Durable Object storage without limit (a self-inflicted but real storage-growth vector). These
// helpers cap both the id LENGTH and the stored COUNT, and reject malformed ids. Pure + exported so
// the bounds are locked by a deterministic unit test (per the pure-logic-unit-test discipline).

/** Max accepted opportunity-id length. Real ids are short slugs ('unlock-models'); reject absurd ones. */
export const MAX_OPPORTUNITY_ID_LEN = 128

/** Max retained dismissed ids / active snoozes per user. Most-recent kept; older trimmed. */
export const MAX_STORED_OPPORTUNITIES = 200

/** True when `id` is a plausible, safe-to-store opportunity id (bounds + validates client input). */
export function isStorableOpportunityId(id: unknown): id is string {
  return typeof id === 'string' && id.length > 0 && id.length <= MAX_OPPORTUNITY_ID_LEN
}

/** Add `id` to the dismissed list: most-recent first, deduped, capped at MAX_STORED_OPPORTUNITIES. */
export function addDismissed(current: readonly string[], id: string): string[] {
  return [id, ...current.filter((existing) => existing !== id)].slice(0, MAX_STORED_OPPORTUNITIES)
}

/** Remove `id` from the dismissed list. */
export function removeDismissed(current: readonly string[], id: string): string[] {
  return current.filter((existing) => existing !== id)
}

/** Set a snooze (id → until-ms): `id` becomes most-recent, capped at MAX_STORED_OPPORTUNITIES entries. */
export function addSnooze(
  current: Readonly<Record<string, number>>,
  id: string,
  until: number,
): Record<string, number> {
  const next: Record<string, number> = {}
  // Re-insert every existing entry except `id`, so `id` lands LAST (most-recent in insertion order).
  for (const [k, v] of Object.entries(current)) if (k !== id) next[k] = v
  next[id] = until
  const keys = Object.keys(next)
  if (keys.length > MAX_STORED_OPPORTUNITIES) {
    // Over cap: drop the oldest-inserted, keep the most-recent MAX_STORED_OPPORTUNITIES.
    for (const k of keys.slice(0, keys.length - MAX_STORED_OPPORTUNITIES)) delete next[k]
  }
  return next
}

/** Remove a snooze by id. */
export function removeSnooze(
  current: Readonly<Record<string, number>>,
  id: string,
): Record<string, number> {
  const next: Record<string, number> = {}
  for (const [k, v] of Object.entries(current)) if (k !== id) next[k] = v
  return next
}

/** Drop expired snoozes (until <= now), returning the still-active map. */
export function pruneSnoozes(
  current: Readonly<Record<string, number>>,
  now: number,
): Record<string, number> {
  const active: Record<string, number> = {}
  for (const [k, v] of Object.entries(current)) if (v > now) active[k] = v
  return active
}
