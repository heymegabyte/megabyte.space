/**
 * Scoped local-machine bridge — the GRANT + OPERATION + JOB contract for giving an agent bounded,
 * revocable access to a paired desktop (folders / execution / network). One desktop pairs to one
 * account; pairing alone is NOT ambient access — the owner introduces individual grants, and a
 * revoke/disconnect fences any outstanding work.
 *
 * ABSORBED + ADAPTED from `packages/gatekeeper-localhost/src/protocol.ts` +
 * `plans/gatekeeper-localhost-api.md` in lucataco/cloudflare-bot (Apache-2.0). Ported to our stack as
 * framework-free TS types + the EXACT wire bounds + the path-traversal guard. (Runtime Zod validation
 * stays at the future cloud-gatekeeper + daemon boundary per zod-everywhere — the frontend GOVERNS
 * grants + renders jobs; it is not the trust boundary.)
 *
 * We adopt the Coder workspace *characteristics* — environment-as-code grants · provision→idle→revoke
 * lifecycle · bounded quotas · access-agnostic entry — WITHOUT running Coder itself (CF-native, ours).
 */

/** Exact wire bounds absorbed from the source protocol — surfaced in the UI as per-machine quotas. */
export const LOCAL_LIMITS = {
  maxFolders: 32,
  maxNetworkGrants: 32,
  maxOriginsPerGrant: 32,
  maxWriteBytes: 1_400_000,
  maxRequestBodyBytes: 1_048_576,
  maxExecArgs: 100,
  maxExecTimeoutMs: 30_000,
  maxListEntries: 1000,
  maxPathLength: 4096,
} as const

/** Grant / device id shape from the source: `^[a-zA-Z0-9_-]{1,100}$`. */
export type GrantId = string

/** A directory explicitly shared from a paired desktop. Real paths stay on the desktop; the agent
 * only ever sees relative paths under the grant root. */
export interface FolderGrant {
  id: GrantId
  label: string // 1..100 chars
}

/** An outbound-request capability limited to desktop-owner-selected origins. */
export interface NetworkGrant {
  id: GrantId
  origins: string[] // url[], ≤ maxOriginsPerGrant
}

/** Bounded desktop-owner grant metadata. Actual folder paths never cross the wire. */
export interface LocalGrants {
  folders: FolderGrant[] // ≤ maxFolders
  execution: boolean // machine-level process authority — separately enabled, approval-gated
  network: NetworkGrant[] // ≤ maxNetworkGrants
}

/** Untrusted wire operations. A desktop re-applies its own grant checks to every operation. */
export type LocalOperation =
  | { op: 'list'; grant: GrantId; path: string }
  | { op: 'read'; grant: GrantId; path: string }
  | { op: 'write'; grant: GrantId; path: string; data: string }
  | { op: 'copy'; grant: GrantId; source: string; destination: string }
  | { op: 'execute'; command: string; args: string[]; cwd?: string; timeoutMs?: number }
  | { op: 'request'; grant: GrantId; url: string; method: 'GET' | 'POST'; body?: string }

/** Asynchronous operation state. A failed job reports a SANITIZED error — never private credentials. */
export type LocalJob =
  | { state: 'scheduled' }
  | { state: 'running' }
  | { state: 'finished'; output: string; exitCode?: number }
  | { state: 'failed'; error: string }

export type JobState = LocalJob['state']

/**
 * Relative-path guard — the intent of the source `relativePath` refinement: reject absolute paths
 * (POSIX `/`, Windows `C:\`), NUL bytes, and any `..` segment. Symlinks + out-of-folder paths cannot
 * be followed (enforced desktop-side). Returns false for anything the daemon would refuse.
 */
export function isSafeRelativePath(value: string): boolean {
  if (typeof value !== 'string' || value.length === 0 || value.length > LOCAL_LIMITS.maxPathLength) return false
  if (/^(?:[\\/]|[A-Za-z]:)/.test(value)) return false
  if (value.includes('\0')) return false
  if (value.split(/[\\/]/).includes('..')) return false
  return true
}

/** Normalize a vetted relative path the way the source does (drop empty + `.` segments, unify `/`). */
export function normalizeRelativePath(value: string): string {
  return value
    .split(/[\\/]/)
    .filter((part) => part && part !== '.')
    .join('/')
}

/** A grant/device id matches the source charset + length. */
export function isValidGrantId(value: string): boolean {
  return /^[a-zA-Z0-9_-]{1,100}$/.test(value)
}
