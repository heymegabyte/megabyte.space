import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { BookOpen, MagnifyingGlass, Plus, Sparkle, type Icon as PhosphorIcon } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'

/**
 * Context & Skills — the knowledge surface: agents read curated COLLECTIONS of documents and apply
 * reusable SKILLS. An INTERACTIVE demo: search the library live, and "Add collection" adds one — so
 * the concept is tangible, not just a frosted mock. Honest PREVIEW: added collections live in local
 * state only (sample data); real authoring + agent-wiring lands in a later slice.
 */
export const Route = createFileRoute('/context')({
  component: ContextPage,
})

type Kind = 'collection' | 'skill'

interface ContextItem {
  id: string
  name: string
  kind: Kind
  detail: string
  updated: string
}

const TYPE_META: Record<Kind, { label: string; Icon: PhosphorIcon }> = {
  collection: { label: 'Collection', Icon: BookOpen },
  skill: { label: 'Skill', Icon: Sparkle },
}

const MOCK_ITEMS: ContextItem[] = [
  { id: '1', name: 'Company Handbook', kind: 'collection', detail: '12 documents', updated: '2d ago' },
  { id: '2', name: 'Brand Voice & Style', kind: 'collection', detail: '5 documents', updated: '1w ago' },
  { id: '3', name: 'API Reference', kind: 'collection', detail: '28 documents', updated: '1w ago' },
  { id: '4', name: 'Summarize meeting notes', kind: 'skill', detail: 'Reusable skill', updated: '3d ago' },
  { id: '5', name: 'Sales Playbook', kind: 'collection', detail: '9 documents', updated: '2w ago' },
  { id: '6', name: 'Draft a customer email', kind: 'skill', detail: 'Reusable skill', updated: '2w ago' },
]

function ContextRow({ item }: { item: ContextItem }) {
  const { label, Icon } = TYPE_META[item.kind]
  return (
    <div className="flex items-center gap-3 rounded-lg border border-kumo-line/60 bg-kumo-base px-3 py-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-kumo-brand/10 text-kumo-brand">
        <Icon size={16} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium tracking-[-0.25px] text-kumo-default">{item.name}</p>
        <p className="mt-0.5 truncate text-[12px] leading-4 tracking-[-0.2px] text-kumo-subtle">
          {label} · {item.detail}
        </p>
      </div>
      <span className="hidden shrink-0 text-xs tracking-[-0.1px] text-kumo-inactive lg:block">
        {item.updated}
      </span>
    </div>
  )
}

function ContextPage() {
  useDocumentTitle('Context & Skills')
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState('')
  const [items, setItems] = useState<ContextItem[]>(MOCK_ITEMS)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? items.filter((i) => `${i.name} ${i.kind}`.toLowerCase().includes(q)) : items
  }, [items, query])

  const collections = items.filter((i) => i.kind === 'collection').length
  const skills = items.length - collections

  const add = () => {
    const name = draft.trim()
    if (!name) return
    setItems((it) => [{ id: `n${it.length}`, name, kind: 'collection', detail: '0 documents', updated: 'just now' }, ...it])
    setDraft('')
  }

  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col overflow-y-auto px-6 pb-12 sm:px-10">
      <header className="flex flex-wrap items-start justify-between gap-3 px-3 pb-4 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Context &amp; Skills</h1>
          <p className="mt-1 text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Curated collections of knowledge your agents read, plus reusable skills they can apply.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <BookOpen size={13} weight="bold" className="text-kumo-brand" />
          Preview · sample data
        </span>
      </header>

      {/* Search + add-collection composer */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <MagnifyingGlass size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search collections and skills"
            placeholder="Search collections & skills…"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-2 pl-9 pr-3 text-[13px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') add() }}
          aria-label="Name a collection"
          placeholder="New collection name…"
          className="min-w-0 flex-1 rounded-lg border border-kumo-line bg-kumo-base px-3 py-2 text-[13px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
        />
        <button
          type="button"
          onClick={add}
          disabled={!draft.trim()}
          className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-kumo-brand px-3 py-2 text-[13px] font-semibold text-kumo-inverse outline-none transition-colors hover:bg-kumo-brand-hover focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:cursor-default disabled:opacity-50"
        >
          <Plus size={14} weight="bold" />
          Add collection
        </button>
      </div>
      <p className="mt-2 px-1 text-[11px] text-kumo-inactive">{collections} collections · {skills} skills</p>

      {/* Library */}
      <div className="mt-3 flex flex-col gap-1.5">
        {filtered.length === 0 ? (
          <p className="rounded-lg border border-kumo-line/60 bg-kumo-base px-3 py-6 text-center text-[13px] text-kumo-subtle">
            No collections or skills match “{query}”.
          </p>
        ) : (
          filtered.map((item) => <ContextRow key={item.id} item={item} />)
        )}
      </div>
    </div>
  )
}
