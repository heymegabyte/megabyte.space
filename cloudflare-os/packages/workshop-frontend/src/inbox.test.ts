import { describe, expect, it } from 'vitest'
import {
  CHANNEL_LABEL,
  SAMPLE_CONVERSATIONS,
  STATUS_META,
  type Conversation,
  inboxStats,
  searchText,
  sortConversations,
} from './inbox'

/**
 * Inbox pure helpers — the derived logic behind the /inbox demo surface. Extracted + unit-tested per
 * the "pure-logic unit test beats mutable-account verify" lesson: stats, sort order, and row search
 * are deterministic + provable here; the live surface is covered by verify-inbox against prod.
 */

const mk = (id: string, status: Conversation['status'], channel: Conversation['channel'] = 'email'): Conversation => ({
  id, name: id, channel, status, preview: `preview ${id}`, time: '1m', messages: [],
})

describe('inboxStats', () => {
  it('counts unread / open / closed; open excludes closed', () => {
    const convs = [mk('a', 'unread'), mk('b', 'open'), mk('c', 'closed'), mk('d', 'unread')]
    expect(inboxStats(convs)).toEqual({ total: 4, unread: 2, open: 3, closed: 1 })
  })

  it('handles an empty inbox', () => {
    expect(inboxStats([])).toEqual({ total: 0, unread: 0, open: 0, closed: 0 })
  })

  it('matches the sample data (2 unread, 1 closed, 4 open)', () => {
    const s = inboxStats(SAMPLE_CONVERSATIONS)
    expect(s.total).toBe(5)
    expect(s.unread).toBe(2)
    expect(s.closed).toBe(1)
    expect(s.open).toBe(4)
  })
})

describe('sortConversations', () => {
  it('orders unread → open → closed, and does not mutate the input', () => {
    const input = [mk('closed', 'closed'), mk('open', 'open'), mk('unread', 'unread')]
    const sorted = sortConversations(input)
    expect(sorted.map((c) => c.status)).toEqual(['unread', 'open', 'closed'])
    // input untouched
    expect(input.map((c) => c.id)).toEqual(['closed', 'open', 'unread'])
  })

  it('is stable within the same status bucket', () => {
    const input = [mk('a', 'open'), mk('b', 'open'), mk('c', 'open')]
    expect(sortConversations(input).map((c) => c.id)).toEqual(['a', 'b', 'c'])
  })
})

describe('searchText', () => {
  it('includes name, company, channel + preview, lowercased', () => {
    const c = { ...mk('x', 'open', 'sms'), name: 'Priya', company: 'Northwind', preview: 'SSO please' }
    const t = searchText(c)
    expect(t).toContain('priya')
    expect(t).toContain('northwind')
    expect(t).toContain('sms')
    expect(t).toContain('sso please')
  })

  it('tolerates a missing company', () => {
    const c = { ...mk('y', 'open'), company: undefined }
    expect(() => searchText(c)).not.toThrow()
  })
})

describe('metadata tables', () => {
  it('has a label for every channel + status', () => {
    expect(Object.keys(CHANNEL_LABEL)).toEqual(['email', 'chat', 'sms'])
    expect(Object.keys(STATUS_META)).toEqual(['unread', 'open', 'closed'])
    for (const m of Object.values(STATUS_META)) expect(m.dot).toMatch(/^bg-kumo-/)
  })
})
