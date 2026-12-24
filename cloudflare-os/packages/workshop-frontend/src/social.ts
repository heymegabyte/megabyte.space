/**
 * Social data model + pure helpers (the social-media auto-scheduler — a post-queue board). An agent
 * drafts + queues posts across channels (X · LinkedIn · Instagram · Facebook · Bluesky · Mastodon);
 * this surface is the QUEUE: what's scheduled, what published (with engagement), what's still a draft
 * and what failed to go out. The route (routes/social.tsx) is a thin view; the derived logic (counts,
 * filtering, the compose→schedule factory, engagement roll-up, next-up pick) is pure + unit-proven in
 * social.test.ts.
 *
 * DEMO-LEVEL + HONEST: SAMPLE posts (clearly labeled "Preview · sample data"); the live bridge (real
 * channel OAuth + the scheduler that publishes on time + webhook engagement sync) is a later slice.
 */

import type { RowAccent } from './surfaceAccent'

export type PostStatus = 'scheduled' | 'published' | 'draft' | 'failed'

// Accent on the DOT (graphical) + a per-status row LEFT-BORDER (the shared surfaceAccent used across
// the Operate surfaces) — both GRAPHICAL, never colored text, so AA holds in BOTH themes (small
// colored text fails light-mode contrast, see memory kumo-accent-text-not-aa-in-light). failed =
// danger (a publish that didn't go out needs you), draft = warning (it will NEVER post until you
// schedule it — a gentle nudge), scheduled = muted (in-flight in the queue), published = quiet (done —
// success never competes for attention, no row border).
export const STATUS_META: Record<PostStatus, { label: string; dot: string; rank: number; accent: RowAccent }> = {
  published: { label: 'Published', dot: 'bg-kumo-success', rank: 0, accent: 'none' },
  scheduled: { label: 'Scheduled', dot: 'bg-kumo-info', rank: 1, accent: 'muted' },
  draft: { label: 'Draft', dot: 'bg-kumo-warning', rank: 2, accent: 'warning' },
  failed: { label: 'Failed', dot: 'bg-kumo-danger', rank: 3, accent: 'danger' },
}

export const STATUSES: PostStatus[] = ['published', 'scheduled', 'draft', 'failed']

export type Platform = 'x' | 'linkedin' | 'instagram' | 'facebook' | 'bluesky' | 'mastodon'

// Per-platform label + a cool, on-brand graphical dot (black+cyan estate — never the real brand colors
// that would clash). Dots are graphical, so AA-exempt; the label carries the meaning in neutral text.
export const PLATFORM_META: Record<Platform, { label: string; dot: string }> = {
  x: { label: 'X', dot: 'bg-sky-400' },
  linkedin: { label: 'LinkedIn', dot: 'bg-blue-400' },
  instagram: { label: 'Instagram', dot: 'bg-violet-400' },
  facebook: { label: 'Facebook', dot: 'bg-indigo-400' },
  bluesky: { label: 'Bluesky', dot: 'bg-cyan-400' },
  mastodon: { label: 'Mastodon', dot: 'bg-teal-400' },
}

export const PLATFORMS: Platform[] = ['x', 'linkedin', 'instagram', 'facebook', 'bluesky', 'mastodon']

export type SocialPost = {
  id: string
  content: string
  platform: Platform
  status: PostStatus
  when: string // display label: "in 2h" · "Tomorrow 9:00" · "2h ago"
  whenMs: number // relative sort key in minutes: >0 future (scheduled), <0 past (published/failed)
  engagement?: { likes: number; reposts: number; replies: number } // published only
  gadget: string // the agent/automation that queued it
}

/** The longest a composed post body may be (bounded client input, per the bound-keys lesson). */
export const MAX_POST_LENGTH = 500

/** Count posts by status (for the stat strip). Pure. */
export function statusCounts(posts: SocialPost[]): Record<PostStatus, number> {
  const counts: Record<PostStatus, number> = { scheduled: 0, published: 0, draft: 0, failed: 0 }
  for (const p of posts) counts[p.status]++
  return counts
}

/** Count posts by platform (for the per-platform filter chip counts). Pure. */
export function platformCounts(posts: SocialPost[]): Record<Platform, number> {
  const counts = { x: 0, linkedin: 0, instagram: 0, facebook: 0, bluesky: 0, mastodon: 0 } as Record<Platform, number>
  for (const p of posts) counts[p.platform]++
  return counts
}

/**
 * Filter by platform ('all' = no platform filter) + a free-text query (case-insensitive substring over
 * content + gadget). Order preserved. Pure — the interactive board runs entirely through this.
 */
export function filterPosts(posts: SocialPost[], platform: Platform | 'all', query: string): SocialPost[] {
  const q = query.trim().toLowerCase()
  return posts.filter((p) => {
    if (platform !== 'all' && p.platform !== platform) return false
    if (!q) return true
    return `${p.content} ${p.gadget}`.toLowerCase().includes(q)
  })
}

/**
 * Build a new (scheduled) post from typed content + a chosen platform + a chosen time — the "Schedule
 * a post" composer. Returns null for empty content so the UI can no-op. Pure + bounded (trimmed,
 * capped) so it's unit-testable without a backend.
 */
export function makeScheduledPost(
  content: string,
  platform: Platform,
  when: string,
  whenMs: number,
  id: string,
): SocialPost | null {
  const body = content.trim().slice(0, MAX_POST_LENGTH)
  if (!body) return null
  return { id, content: body, platform, status: 'scheduled', when, whenMs, gadget: 'You' }
}

/** Sum of likes + reposts + replies across PUBLISHED posts (the engagement/reach stat). Pure. */
export function totalEngagement(posts: SocialPost[]): number {
  return posts.reduce((n, p) => {
    if (p.status !== 'published' || !p.engagement) return n
    return n + p.engagement.likes + p.engagement.reposts + p.engagement.replies
  }, 0)
}

/** The when-label of the soonest SCHEDULED post (min positive whenMs), or '—' if none. Pure. */
export function nextUp(posts: SocialPost[]): string {
  const scheduled = posts.filter((p) => p.status === 'scheduled' && p.whenMs > 0)
  if (scheduled.length === 0) return '—'
  return scheduled.reduce((soonest, p) => (p.whenMs < soonest.whenMs ? p : soonest)).when
}

export const SAMPLE_POSTS: SocialPost[] = [
  { id: 'sp1', content: 'We just shipped Megabyte OS — one human + a fleet of agents. Here’s the 60-second tour 🧵', platform: 'x', status: 'scheduled', when: 'in 35m', whenMs: 35, gadget: 'Launch Agent' },
  { id: 'sp2', content: 'How our autonomous business OS turns a goal into shipped work — a thread on the Opportunity Engine.', platform: 'linkedin', status: 'scheduled', when: 'in 2h', whenMs: 120, gadget: 'Content Agent' },
  { id: 'sp3', content: 'Behind the scenes: an agent drafting, scheduling and publishing this very post. Reel ↓', platform: 'instagram', status: 'scheduled', when: 'Tomorrow 9:00', whenMs: 1140, gadget: 'Content Agent' },
  { id: 'sp4', content: 'Edge-native, Cloudflare-native, agentic. The playground where UI evolution runs hottest.', platform: 'x', status: 'published', when: '2h ago', whenMs: -120, gadget: 'Content Agent', engagement: { likes: 342, reposts: 58, replies: 23 } },
  { id: 'sp5', content: 'We open-sourced our run-the-loop convergence engine. Read how the fleet self-improves every fire.', platform: 'linkedin', status: 'published', when: 'Yesterday', whenMs: -1440, gadget: 'Launch Agent', engagement: { likes: 1210, reposts: 184, replies: 76 } },
  { id: 'sp6', content: 'Friday ship log: 12 new surfaces, 0 regressions, all verified in prod by a real browser. 🚀', platform: 'bluesky', status: 'published', when: '3d ago', whenMs: -4320, gadget: 'Content Agent', engagement: { likes: 88, reposts: 14, replies: 6 } },
  { id: 'sp7', content: 'Draft: a deep-dive on durable workflows vs. queues — when to reach for each. (needs a diagram)', platform: 'x', status: 'draft', when: 'not scheduled', whenMs: 0, gadget: 'You' },
  { id: 'sp8', content: 'Draft: customer spotlight — Starlight Dental booked 40% more with an agent on the phones.', platform: 'facebook', status: 'draft', when: 'not scheduled', whenMs: 0, gadget: 'Content Agent' },
  { id: 'sp9', content: 'ICYMI: our WebGL homepage is now a component inside the OS. Enter the OS →', platform: 'mastodon', status: 'failed', when: 'Failed 1h ago', whenMs: -60, gadget: 'Launch Agent' },
]
