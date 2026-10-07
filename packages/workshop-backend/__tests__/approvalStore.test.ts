// fire-230: locks the BOUNDS + validation on the per-user durable APPROVAL BUS. addApproval takes
// client-supplied input (title/detail/kind/risk from the browser), so the caps + enum validation here are
// a security boundary — tested deterministically (pure functions, no DO; id + time injected). Sibling of
// opportunityStore.test.ts (per the bound-client-supplied-keys-in-per-user-stores lesson).
import { describe, expect, it } from 'vitest'
import type { PendingApproval } from '@gadgets/workshop-shared/api'
import {
  MAX_APPROVAL_ID_LEN,
  MAX_APPROVAL_TITLE_LEN,
  MAX_APPROVAL_DETAIL_LEN,
  MAX_APPROVAL_REQUESTEDBY_LEN,
  MAX_STORED_APPROVALS,
  isValidApprovalKind,
  isValidApprovalRisk,
  isStorableApprovalId,
  sanitizeApprovalInput,
  makeApproval,
  addApproval,
  removeApproval,
  findApproval,
} from '../src/approvalStore.js'

const item = (id: string, over: Partial<PendingApproval> = {}): PendingApproval => ({
  id,
  title: `req ${id}`,
  detail: 'detail',
  requestedBy: 'Agent',
  kind: 'deploy',
  risk: 'medium',
  createdAt: 1000,
  ...over,
})

describe('enum + id validation — bounds client input', () => {
  it('accepts the 5 valid kinds and rejects anything else', () => {
    for (const k of ['deploy', 'spend', 'send', 'delete', 'publish']) expect(isValidApprovalKind(k)).toBe(true)
    expect(isValidApprovalKind('review')).toBe(false)
    expect(isValidApprovalKind('')).toBe(false)
    expect(isValidApprovalKind(1 as unknown)).toBe(false)
  })
  it('accepts the 3 valid risks and rejects anything else', () => {
    for (const r of ['low', 'medium', 'high']) expect(isValidApprovalRisk(r)).toBe(true)
    expect(isValidApprovalRisk('critical')).toBe(false)
    expect(isValidApprovalRisk(null as unknown)).toBe(false)
  })
  it('isStorableApprovalId bounds length + rejects non-strings', () => {
    expect(isStorableApprovalId('a1')).toBe(true)
    expect(isStorableApprovalId('')).toBe(false)
    expect(isStorableApprovalId('x'.repeat(MAX_APPROVAL_ID_LEN))).toBe(true) // exactly at cap is OK
    expect(isStorableApprovalId('x'.repeat(MAX_APPROVAL_ID_LEN + 1))).toBe(false)
    expect(isStorableApprovalId(42 as unknown)).toBe(false)
  })
})

describe('sanitizeApprovalInput — validate + bound client-supplied input', () => {
  it('returns a clean input for a well-formed request', () => {
    expect(sanitizeApprovalInput({ title: 'Promote v2', detail: 'ship it', kind: 'deploy', risk: 'high', requestedBy: 'Deploy Agent' })).toEqual({
      title: 'Promote v2',
      detail: 'ship it',
      requestedBy: 'Deploy Agent',
      kind: 'deploy',
      risk: 'high',
    })
  })
  it('rejects (null) an empty title, a bad kind, a bad risk, or a non-object', () => {
    expect(sanitizeApprovalInput({ title: '  ', kind: 'deploy', risk: 'low' })).toBeNull()
    expect(sanitizeApprovalInput({ title: 'x', kind: 'nope', risk: 'low' })).toBeNull()
    expect(sanitizeApprovalInput({ title: 'x', kind: 'deploy', risk: 'nope' })).toBeNull()
    expect(sanitizeApprovalInput(null)).toBeNull()
    expect(sanitizeApprovalInput('x')).toBeNull()
  })
  it('trims + hard-caps every free-text field to its max', () => {
    const clean = sanitizeApprovalInput({
      title: ' ' + 'T'.repeat(MAX_APPROVAL_TITLE_LEN + 50) + ' ',
      detail: 'D'.repeat(MAX_APPROVAL_DETAIL_LEN + 50),
      requestedBy: 'R'.repeat(MAX_APPROVAL_REQUESTEDBY_LEN + 50),
      kind: 'spend',
      risk: 'low',
    })!
    expect(clean.title.length).toBe(MAX_APPROVAL_TITLE_LEN)
    expect(clean.detail.length).toBe(MAX_APPROVAL_DETAIL_LEN)
    expect(clean.requestedBy.length).toBe(MAX_APPROVAL_REQUESTEDBY_LEN)
  })
  it('defaults requestedBy when missing/blank and omits an invalid amount', () => {
    const clean = sanitizeApprovalInput({ title: 'x', kind: 'send', risk: 'low' })!
    expect(clean.requestedBy).toBe('Agent')
    expect(clean.amount).toBeUndefined()
    expect(sanitizeApprovalInput({ title: 'x', kind: 'spend', risk: 'low', amount: -5 })!.amount).toBeUndefined()
    expect(sanitizeApprovalInput({ title: 'x', kind: 'spend', risk: 'low', amount: 'free' })!.amount).toBeUndefined()
  })
  it('keeps + clamps a valid amount', () => {
    expect(sanitizeApprovalInput({ title: 'x', kind: 'spend', risk: 'low', amount: 750 })!.amount).toBe(750)
    expect(sanitizeApprovalInput({ title: 'x', kind: 'spend', risk: 'low', amount: 9e12 })!.amount).toBe(1_000_000_000)
  })
})

describe('makeApproval — pure constructor (id + time injected)', () => {
  it('assembles a stored approval and only sets amount when present', () => {
    const clean = sanitizeApprovalInput({ title: 'Buy R2', detail: 'cache', kind: 'spend', risk: 'low', amount: 12 })!
    expect(makeApproval(clean, 'uuid-1', 5000)).toEqual({
      id: 'uuid-1', title: 'Buy R2', detail: 'cache', requestedBy: 'Agent', kind: 'spend', risk: 'low', createdAt: 5000, amount: 12,
    })
    const noAmount = sanitizeApprovalInput({ title: 'Deploy', kind: 'deploy', risk: 'high' })!
    expect('amount' in makeApproval(noAmount, 'uuid-2', 6000)).toBe(false)
  })
})

describe('addApproval — most-recent-first, deduped, capped', () => {
  it('prepends and dedupes by id (never grows on re-add)', () => {
    expect(addApproval([item('b')], item('a')).map((a) => a.id)).toEqual(['a', 'b'])
    expect(addApproval([item('a'), item('b')], item('a', { title: 'new' })).map((a) => a.id)).toEqual(['a', 'b'])
    expect(addApproval([item('a'), item('b')], item('a', { title: 'new' }))[0].title).toBe('new') // moved to front, refreshed
  })
  it('caps at MAX_STORED_APPROVALS, keeping the most-recent', () => {
    const many = Array.from({ length: MAX_STORED_APPROVALS + 20 }, (_, i) => item(`id-${i}`))
    const result = addApproval(many, item('newest'))
    expect(result.length).toBe(MAX_STORED_APPROVALS)
    expect(result[0].id).toBe('newest')
    expect(result.some((a) => a.id === `id-${MAX_STORED_APPROVALS + 19}`)).toBe(false) // oldest trimmed
  })
})

describe('removeApproval / findApproval — the decide + read paths', () => {
  it('removeApproval drops the decided id (idempotent for unknown)', () => {
    expect(removeApproval([item('a'), item('b')], 'a').map((a) => a.id)).toEqual(['b'])
    expect(removeApproval([item('a')], 'zzz').map((a) => a.id)).toEqual(['a'])
  })
  it('findApproval returns the match or null', () => {
    expect(findApproval([item('a'), item('b')], 'b')?.id).toBe('b')
    expect(findApproval([item('a')], 'zzz')).toBeNull()
  })
})
