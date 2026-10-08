import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ArrowRight, ArrowsClockwise, MagnifyingGlass, Megaphone, PaperPlaneTilt } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { FilterPill } from '../components/SurfaceFilterPill'
import { accentBorder } from '../surfaceAccent'
import {
  MAX_POST_LENGTH,
  PLATFORMS,
  PLATFORM_META,
  SAMPLE_POSTS,
  STATUS_META,
  type Platform,
  type SocialPost,
  filterPosts,
  makeScheduledPost,
  nextUp,
  platformCounts,
  statusCounts,
  totalEngagement,
} from '../social'

/**
 * Social — the social-media auto-scheduler as a POST-QUEUE board (a new Resources/Platform surface;
 * PROJECTSITES-ABSORPTION "social media auto-scheduler", Postiz-class). An agent drafts + schedules
 * posts across channels (X · LinkedIn · Instagram · Facebook · Bluesky · Mastodon); this board shows
 * the queue — scheduled / published (with engagement) / draft / failed. The signature interactions:
 * platform-chip filter + search narrow the board (pure `filterPosts`), a "Schedule a post" composer
 * queues a new post (pure `makeScheduledPost`), and each queued row can be published-now / a failed
 * one retried (optimistic local state — the board acting on its own work).
 *
 * DEMO-LEVEL + HONEST: clearly-labeled SAMPLE posts; the live bridge (channel OAuth + the scheduler
 * that publishes on time + webhook engagement sync) is a later slice. Derived logic unit-proven in
 * social.test.ts.
 */
export const Route = createFileRoute('/social')({
  component: SocialPage,
})

// The "schedule picker" — a few quick times the composer offers (demo-level; the live scheduler is a
// later slice). whenMs is the relative sort key the queue orders + `nextUp` reads.
const WHEN_OPTIONS: { label: string; ms: number }[] = [
  { label: 'In 1 hour', ms: 60 },
  { label: 'Tomorrow 9:00', ms: 1140 },
  { label: 'Next Mon 8:00', ms: 4800 },
]

function SocialPage() {
  useDocumentTitle('Social')
  const navigate = useNavigate()
  const [posts, setPosts] = useState<SocialPost[]>(() => SAMPLE_POSTS)
  const [platform, setPlatform] = useState<Platform | 'all'>('all')
  const [query, setQuery] = useState('')

  // Composer state.
  const [draft, setDraft] = useState('')
  const [composePlatform, setComposePlatform] = useState<Platform>('x')
  const [whenIdx, setWhenIdx] = useState(0)
  const [seq, setSeq] = useState(0) // monotonic id suffix for composed posts (no Date.now in render)

  const pCounts = useMemo(() => platformCounts(posts), [posts])
  const sCounts = useMemo(() => statusCounts(posts), [posts])
  const visible = useMemo(() => filterPosts(posts, platform, query), [posts, platform, query])
  const filtered = platform !== 'all' || query.trim() !== ''
  const engagement = useMemo(() => totalEngagement(posts), [posts])
  const upcoming = useMemo(() => nextUp(posts), [posts])

  const headline: { label: string; value: string; dot?: string }[] = [
    { label: 'Scheduled', value: String(sCounts.scheduled), dot: 'bg-kumo-info' },
    { label: 'Published', value: String(sCounts.published), dot: 'bg-kumo-success' },
    { label: 'Engagement', value: engagement.toLocaleString() },
    { label: 'Next up', value: upcoming },
  ]

  const schedule = () => {
    const when = WHEN_OPTIONS[whenIdx]
    const post = makeScheduledPost(draft, composePlatform, when.label, when.ms, `compose-${seq}`)
    if (!post) return
    setPosts((prev) => [post, ...prev])
    setSeq((n) => n + 1)
    setDraft('')
    // Reset the view so the just-queued post is visible (it may not match the active filter).
    setPlatform('all')
    setQuery('')
  }

  // Publish a scheduled post NOW (optimistic local) — the board acting on queued work. A failed post
  // can be re-queued ("Retry"). Both demo operating the queue, not a live bridge.
  const publishNow = (id: string) =>
    setPosts((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, status: 'published', when: 'just now', whenMs: -1, engagement: { likes: 0, reposts: 0, replies: 0 } }
          : p,
      ),
    )
  const retry = (id: string) =>
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, status: 'scheduled', when: 'in 1h', whenMs: 60 } : p)))

  return (
    <div
      tabIndex={0}
      aria-label="Social"
      className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-6 pb-12 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Social</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            The post queue your agents draft, schedule and publish across channels — scheduled, published, draft and failed in one board.
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ to: '/automations' })}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            <ArrowsClockwise size={13} weight="bold" className="text-kumo-brand" />
            Automations
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
            <Megaphone size={13} weight="bold" className="text-kumo-brand" />
            Preview · sample data
          </span>
        </div>
      </header>

      {/* Stat strip */}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {headline.map((s) => (
          <li key={s.label} className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <p className="flex items-center gap-1.5 text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">
              {s.dot && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${s.dot}`} />}
              {s.label}
            </p>
            <p className="mt-2 truncate text-[22px] font-semibold leading-none tracking-[-0.6px] tabular-nums text-kumo-strong">{s.value}</p>
          </li>
        ))}
      </ul>

      {/* Composer — "Schedule a post" (content + platform + time → queue it) */}
      <section aria-label="Schedule a post" className="mt-5 rounded-2xl border border-kumo-line bg-kumo-base p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <input
            type="text"
            value={draft}
            maxLength={MAX_POST_LENGTH}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') schedule() }}
            placeholder="Draft a post…"
            aria-label="Post content"
            className="min-w-0 flex-1 rounded-lg border border-kumo-line bg-kumo-elevated px-3 py-2 text-[13px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
          <select
            value={composePlatform}
            onChange={(e) => setComposePlatform(e.target.value as Platform)}
            aria-label="Platform"
            className="shrink-0 rounded-lg border border-kumo-line bg-kumo-elevated px-2.5 py-2 text-[12px] font-medium text-kumo-default outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>{PLATFORM_META[p].label}</option>
            ))}
          </select>
          <select
            value={whenIdx}
            onChange={(e) => setWhenIdx(Number(e.target.value))}
            aria-label="When"
            className="shrink-0 rounded-lg border border-kumo-line bg-kumo-elevated px-2.5 py-2 text-[12px] font-medium text-kumo-default outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            {WHEN_OPTIONS.map((w, i) => (
              <option key={w.label} value={i}>{w.label}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={schedule}
            disabled={draft.trim() === ''}
            className="press inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-kumo-brand px-3.5 py-2 text-[12px] font-semibold text-kumo-inverse outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:cursor-not-allowed disabled:opacity-40"
          >
            <PaperPlaneTilt size={14} weight="bold" />
            Schedule
          </button>
        </div>
      </section>

      {/* Controls: platform filter chips + search */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by platform">
          <FilterPill label="All" count={posts.length} active={platform === 'all'} onClick={() => setPlatform('all')} />
          {PLATFORMS.map((p) => (
            <FilterPill key={p} label={PLATFORM_META[p].label} count={pCounts[p]} dot={PLATFORM_META[p].dot} active={platform === p} onClick={() => setPlatform(p)} />
          ))}
        </div>
        <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-xs">
          <MagnifyingGlass size={14} weight="bold" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kumo-inactive" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search posts or agent…"
            aria-label="Search posts"
            className="w-full rounded-lg border border-kumo-line bg-kumo-base py-1.5 pl-8 pr-3 text-[12px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
          />
        </div>
      </div>

      {/* Post queue */}
      <section aria-label="Post queue" className="mt-4 overflow-hidden rounded-2xl border border-kumo-line bg-kumo-base">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <Megaphone size={26} weight="light" className="text-kumo-inactive" />
            <p className="text-[13px] text-kumo-subtle">No posts match these filters.</p>
            <button type="button" onClick={() => { setPlatform('all'); setQuery('') }} className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">Clear filters</button>
          </div>
        ) : (
          <ul className="divide-y divide-kumo-line/60">
            {visible.map((p) => {
              const meta = STATUS_META[p.status]
              const pm = PLATFORM_META[p.platform]
              return (
                <li key={p.id} className={`flex flex-wrap items-start gap-x-3 gap-y-2 border-l-2 ${accentBorder(meta.accent)} px-4 py-3`}>
                  <span className="mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-tint px-2 py-0.5 text-[11px] font-medium text-kumo-default">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${pm.dot}`} />
                    {pm.label}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] leading-[18px] text-kumo-default">{p.content}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-kumo-inactive">
                      <span>{p.gadget}</span>
                      <span aria-hidden>·</span>
                      <span>{p.when}</span>
                      {p.engagement && (
                        <>
                          <span aria-hidden>·</span>
                          <span className="tabular-nums">{p.engagement.likes.toLocaleString()} likes · {p.engagement.reposts.toLocaleString()} reposts · {p.engagement.replies.toLocaleString()} replies</span>
                        </>
                      )}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-kumo-tint px-2 py-0.5 text-[11px] font-medium text-kumo-default">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </span>
                    {p.status === 'scheduled' && (
                      <button
                        type="button"
                        onClick={() => publishNow(p.id)}
                        className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-2.5 py-1 text-[11px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
                      >
                        Publish now
                      </button>
                    )}
                    {p.status === 'failed' && (
                      <button
                        type="button"
                        onClick={() => retry(p.id)}
                        className="press inline-flex cursor-pointer items-center rounded-lg border border-kumo-line px-2.5 py-1 text-[11px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
                      >
                        Retry
                      </button>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <p className="mt-3 px-1 text-[11px] text-kumo-inactive">
        {filtered ? (
          <>Showing {visible.length} of {posts.length} posts · <button type="button" onClick={() => { setPlatform('all'); setQuery('') }} className="cursor-pointer font-medium text-kumo-default underline-offset-2 hover:underline">clear</button></>
        ) : (
          <>{posts.length} posts across {PLATFORMS.length} channels · scheduled, published, draft + failed — your agents keep the queue full.</>
        )}
      </p>
    </div>
  )
}
