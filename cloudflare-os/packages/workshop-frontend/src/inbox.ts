/**
 * Inbox data model + pure helpers (the CRM's conversations hub, ULTIMATE-REQUIREMENTS §42). The route
 * (routes/inbox.tsx) is a thin view over this; the derived logic (stats, sort, search) is pure + unit-
 * proven in inbox.test.ts so the demo surface can't drift. SAMPLE data is clearly labeled in the UI —
 * the live bridge (real email/chat/SMS ingestion → threads) is a later, prod-mutating slice.
 */

export type Channel = 'email' | 'chat' | 'sms'
export type ConversationStatus = 'unread' | 'open' | 'closed'

export const CHANNEL_LABEL: Record<Channel, string> = {
  email: 'Email',
  chat: 'Live chat',
  sms: 'SMS',
}

export const STATUS_META: Record<ConversationStatus, { label: string; dot: string }> = {
  // Accent lives on the DOT (graphical); labels render in neutral text (AA both themes).
  unread: { label: 'Unread', dot: 'bg-kumo-brand' },
  open: { label: 'Open', dot: 'bg-kumo-success' },
  closed: { label: 'Closed', dot: 'bg-kumo-inactive' },
}

export type Message = {
  id: string
  /** 'them' = the customer, 'us' = our team/agent. */
  from: 'them' | 'us'
  author: string
  text: string
  time: string
}

export type Conversation = {
  id: string
  name: string
  company?: string
  channel: Channel
  status: ConversationStatus
  /** Last-message preview for the list row. */
  preview: string
  time: string
  /** Whether the latest message is handled by an AI agent (shows an "Agent" chip). */
  agent?: string
  messages: Message[]
}

/** Open = unread + open (anything not closed). */
export function inboxStats(convs: Conversation[]): {
  total: number
  unread: number
  open: number
  closed: number
} {
  let unread = 0
  let closed = 0
  for (const c of convs) {
    if (c.status === 'unread') unread++
    else if (c.status === 'closed') closed++
  }
  return { total: convs.length, unread, open: convs.length - closed, closed }
}

/** Unread first, then by recency rank (lower rank = more recent). Pure + stable for snapshots. */
export function sortConversations(convs: Conversation[]): Conversation[] {
  const weight = (c: Conversation) => (c.status === 'unread' ? 0 : c.status === 'open' ? 1 : 2)
  return [...convs].sort((a, b) => weight(a) - weight(b))
}

export function searchText(c: Conversation): string {
  return `${c.name} ${c.company ?? ''} ${c.channel} ${c.preview}`.toLowerCase()
}

export const SAMPLE_CONVERSATIONS: Conversation[] = [
  {
    id: 'c1', name: 'Priya Nair', company: 'Northwind Studio', channel: 'email', status: 'unread',
    preview: 'Re: the enterprise plan — can we get SSO + a custom SLA?', time: '4m ago', agent: 'Inbox Triager',
    messages: [
      { id: 'm1', from: 'them', author: 'Priya Nair', text: 'Hi — we love the product. For the enterprise plan, can we get SSO (Okta) and a custom SLA?', time: '09:12 AM' },
      { id: 'm2', from: 'us', author: 'Inbox Triager (agent)', text: 'Absolutely — SSO via SAML/Okta is included on Enterprise, and we offer a 99.95% SLA. Want me to draft a quote?', time: '09:14 AM' },
      { id: 'm3', from: 'them', author: 'Priya Nair', text: 'Yes please, for 25 seats.', time: '09:16 AM' },
    ],
  },
  {
    id: 'c2', name: 'Marcus Webb', company: 'Webb & Co', channel: 'chat', status: 'unread',
    preview: 'The export button is spinning forever on the reports page.', time: '21m ago',
    messages: [
      { id: 'm1', from: 'them', author: 'Marcus Webb', text: 'Hey, the export button just spins forever on the reports page. Chrome, latest.', time: '08:55 AM' },
      { id: 'm2', from: 'us', author: 'Sam (support)', text: 'Sorry about that! Looking now — can you tell me which report?', time: '08:58 AM' },
    ],
  },
  {
    id: 'c3', name: 'Dana Lee', company: 'Lee Design', channel: 'sms', status: 'open',
    preview: 'Confirmed for Thursday 2pm, thanks!', time: '2h ago', agent: 'Booking Agent',
    messages: [
      { id: 'm1', from: 'us', author: 'Booking Agent (agent)', text: 'Hi Dana — confirming your onboarding call. Does Thursday 2pm PT work?', time: 'Yesterday' },
      { id: 'm2', from: 'them', author: 'Dana Lee', text: 'Confirmed for Thursday 2pm, thanks!', time: '2h ago' },
    ],
  },
  {
    id: 'c4', name: 'Tomás Rivera', company: 'Rivera Logistics', channel: 'email', status: 'open',
    preview: 'Invoice #4821 — can you resend a PDF copy?', time: '5h ago',
    messages: [
      { id: 'm1', from: 'them', author: 'Tomás Rivera', text: 'Could you resend a PDF of invoice #4821? Our AP team needs it.', time: '04:30 AM' },
      { id: 'm2', from: 'us', author: 'Billing Agent (agent)', text: 'Done — PDF for #4821 is on its way to your billing email.', time: '04:31 AM' },
    ],
  },
  {
    id: 'c5', name: 'Aisha Khan', company: 'Khan Ventures', channel: 'chat', status: 'closed',
    preview: 'Perfect, that solved it. Thank you!', time: '1d ago',
    messages: [
      { id: 'm1', from: 'them', author: 'Aisha Khan', text: 'How do I invite a teammate?', time: 'Yesterday' },
      { id: 'm2', from: 'us', author: 'Sam (support)', text: 'Settings → Members → Invite. Want me to send you the link?', time: 'Yesterday' },
      { id: 'm3', from: 'them', author: 'Aisha Khan', text: 'Perfect, that solved it. Thank you!', time: '1d ago' },
    ],
  },
]
