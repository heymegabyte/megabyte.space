/**
 * Agent attention + tool-call governance model — ABSORBED + ADAPTED from
 * `packages/workshop-backend/src/{attention,tool-call-audit}.ts` in lucataco/cloudflare-bot
 * (Apache-2.0). Ported framework-free for the /agents governance view.
 *
 * Two faithful invariants carried over:
 *  • Attention is a VERSIONED, BOUNDED projection of what each agent is doing — no prompts/titles/
 *    stubs, at most WORKSPACE_ATTENTION_LIMIT retained (overflow is retention, never deletion).
 *  • The tool-call audit is APPEND-ONLY PRE-DISPATCH evidence: a record's admission is NOT evidence
 *    the tool ran or succeeded, and it DELIBERATELY excludes arguments, outputs, prompts,
 *    credentials, and error bodies — only the tool-call id + name are kept.
 */

/** The 5 attention states an agent/source can be in (from the source AttentionItem.state). */
export type AttentionState = 'working' | 'waiting' | 'blocked' | 'idle' | 'done'

/** A bounded projection of one agent's current attention — no prompts/titles/capability stubs. */
export interface AttentionProjection {
  sourceId: string
  state: AttentionState
  /** Workspace-monotonic revision — bumped on every change, including removals + privacy changes. */
  version: number
  updatedAt: number
  /** Short owner-facing reason it's in this state. */
  reason?: string
}

/** Append-only PRE-DISPATCH evidence. Admission is NOT evidence a tool ran or succeeded; the record
 *  deliberately excludes arguments, outputs, prompts, credentials, and error bodies. */
export interface ToolCallAuditRecord {
  id: string
  /** Per-conversation sequence allocated at write time. */
  seq: number
  recordedAt: number
  agent: string
  modelId: string
  /** ONLY the tool-call id + name — never args/outputs/creds. */
  calls: { toolCallId: string; toolName: string }[]
}

/** Absorbed bounds — surfaced so the roster/audit are visibly capped (retention, not deletion). */
export const WORKSPACE_ATTENTION_LIMIT = 100
export const OWNER_ATTENTION_LIMIT = 500

/** Display order: the states that need attention first, resolved/idle last. */
export const ATTENTION_ORDER: readonly AttentionState[] = ['blocked', 'waiting', 'working', 'idle', 'done'] as const
