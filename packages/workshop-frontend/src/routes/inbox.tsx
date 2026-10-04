import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import {
  ChatCircle,
  DeviceMobile,
  EnvelopeSimple,
  PaperPlaneRight,
  Robot,
  Tray,
  type Icon,
} from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  CHANNEL_LABEL,
  SAMPLE_CONVERSATIONS,
  STATUS_META,
  type Channel,
  inboxStats,
  sortConversations,
} from '../inbox'

/**
 * Inbox — the unified conversations hub of the Autonomous Business OS (ULTIMATE-REQUIREMENTS §42):
 * email · live-chat · SMS in ONE thread list, each with the AI agent that's handling it, so a human
 * can step in. Pairs with /customers (a conversation is a person) and /activity (an agent reply is an
 * action). Clicking a conversation opens its thread — the signature interaction.
 *
 * DEMO-LEVEL + HONEST: conversations + threads are clearly-labeled SAMPLE data (the "Preview · sample
 * data" chip); the live bridge (real inbound ingestion → threads → agent handoff) is a later, prod-
 * mutating slice. Derived logic (stats, sort, search) is unit-proven in inbox.test.ts.
 */
export const Route = createFileRoute('/inbox')({
  component: InboxPage,
})

const CHANNEL_ICON: Record<Channel, Icon> = {
  email: EnvelopeSimple,
  chat: ChatCircle,
  sms: DeviceMobile,
}

function InboxPage() {
  useDocumentTitle('Inbox')
  const convs = useMemo(() => sortConversations(SAMPLE_CONVERSATIONS), [])
  const stats = useMemo(() => inboxStats(SAMPLE_CONVERSATIONS), [])
  const [selectedId, setSelectedId] = useState(convs[0].id)
  const selected = useMemo(() => convs.find((c) => c.id === selectedId) ?? convs[0], [convs, selectedId])

  const headline: { label: string; value: number }[] = [
    { label: 'Open', value: stats.open },
    { label: 'Unread', value: stats.unread },
    { label: 'Closed', value: stats.closed },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Inbox"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Inbox</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Email, live chat, and SMS in one thread — each handled by an agent you can step into.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Tray size={13} weight="bold" className="text-kumo-brand" />
          Preview · sample data
        </span>
      </header>

      {/* Stat strip */}
      <ul className="grid grid-cols-3 gap-3">
        {headline.map((s) => (
          <li key={s.label} className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <p className="text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">{s.label}</p>
            <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.6px] text-kumo-strong">{s.value}</p>
          </li>
        ))}
      </ul>

      <div className="mt-5 grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* Conversation list */}
        <section aria-label="Conversations" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
          <ul>
            {convs.map((c) => {
              const ChannelIcon = CHANNEL_ICON[c.channel]
              const status = STATUS_META[c.status]
              const active = c.id === selected.id
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    aria-pressed={active}
                    aria-label={`Open conversation with ${c.name}`}
                    className={`flex w-full items-start gap-3 border-b border-kumo-line/70 px-4 py-3 text-left outline-none transition-colors last:border-b-0 focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                      active ? 'bg-kumo-fill' : 'hover:bg-kumo-fill/60'
                    }`}
                  >
                    <span className="relative mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-kumo-brand/10 text-kumo-brand">
                      <ChannelIcon size={15} weight="regular" />
                      {c.status === 'unread' && (
                        <span aria-hidden className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-kumo-base bg-kumo-brand" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className={`min-w-0 flex-1 truncate text-[13px] tracking-[-0.1px] ${c.status === 'unread' ? 'font-semibold text-kumo-strong' : 'font-medium text-kumo-default'}`}>
                          {c.name}
                        </span>
                        <span className="shrink-0 text-[11px] text-kumo-inactive">{c.time}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-[12px] leading-4 text-kumo-subtle">{c.preview}</span>
                      <span className="mt-1 flex items-center gap-1.5">
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${status.dot}`} />
                        <span className="text-[10px] font-medium uppercase tracking-wide text-kumo-inactive">{CHANNEL_LABEL[c.channel]}</span>
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Selected thread */}
        <aside aria-label={`Conversation with ${selected.name}`} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
          <header className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-kumo-line px-4 py-3">
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-[15px] font-semibold tracking-[-0.2px] text-kumo-strong">{selected.name}</h2>
              <p className="truncate text-[12px] text-kumo-subtle">
                {selected.company ? `${selected.company} · ` : ''}{CHANNEL_LABEL[selected.channel]}
              </p>
            </div>
            {selected.agent && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-kumo-brand/15 px-2 py-0.5 text-[10px] font-medium text-kumo-default">
                <Robot size={11} weight="bold" className="text-kumo-brand" />
                {selected.agent}
              </span>
            )}
          </header>

          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
            {selected.messages.map((m) => {
              const us = m.from === 'us'
              return (
                <div key={m.id} className={`flex flex-col ${us ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[13px] leading-[18px] tracking-[-0.1px] ${
                      us ? 'bg-kumo-brand text-kumo-inverse' : 'border border-kumo-line bg-kumo-elevated text-kumo-default'
                    }`}
                  >
                    {m.text}
                  </div>
                  <p className="mt-1 px-1 text-[10px] text-kumo-inactive">{m.author} · {m.time}</p>
                </div>
              )
            })}
          </div>

          {/* Composer (non-interactive preview) */}
          <div className="border-t border-kumo-line p-3">
            <div className="flex items-center gap-2 rounded-xl border border-kumo-line bg-kumo-elevated px-3 py-2">
              <span className="min-w-0 flex-1 truncate text-[13px] text-kumo-inactive">Reply to {selected.name}…</span>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-kumo-brand text-kumo-inverse">
                <PaperPlaneRight size={14} weight="fill" />
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
