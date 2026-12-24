import { describe, expect, it } from 'vitest'
import {
  PLATFORMS,
  PLATFORM_META,
  SAMPLE_POSTS,
  STATUSES,
  STATUS_META,
  type SocialPost,
  filterPosts,
  makeScheduledPost,
  nextUp,
  platformCounts,
  statusCounts,
  totalEngagement,
} from './social'

/**
 * Social post-queue pure helpers — the derived logic behind the /social demo surface (the "social
 * media auto-scheduler" post-queue board). Extracted + unit-tested per the "pure-logic unit test beats
 * mutable-account verify" lesson: counts, filtering, the compose→schedule factory, engagement roll-up
 * and the next-up pick are deterministic + provable here; the live surface is covered by verify-social.
 */

const mk = (
  status: SocialPost['status'],
  platform: SocialPost['platform'] = 'x',
  content = 'hello world',
  whenMs = 60,
  gadget = 'Social Agent',
): SocialPost => ({
  id: Math.random().toString(36).slice(2),
  content,
  platform,
  status,
  when: 'in 1h',
  whenMs,
  gadget,
  ...(status === 'published' ? { engagement: { likes: 10, reposts: 2, replies: 1 } } : {}),
})

describe('statusCounts', () => {
  it('counts posts by status', () => {
    const p = [mk('scheduled'), mk('scheduled'), mk('published'), mk('draft'), mk('failed')]
    expect(statusCounts(p)).toEqual({ scheduled: 2, published: 1, draft: 1, failed: 1 })
  })
  it('SAMPLE_POSTS covers every status', () => {
    const c = statusCounts(SAMPLE_POSTS)
    for (const s of STATUSES) expect(c[s]).toBeGreaterThan(0)
  })
})

describe('platformCounts', () => {
  it('counts posts per platform', () => {
    const p = [mk('scheduled', 'x'), mk('published', 'linkedin'), mk('draft', 'x')]
    const c = platformCounts(p)
    expect(c.x).toBe(2)
    expect(c.linkedin).toBe(1)
    expect(c.instagram).toBe(0)
  })
})

describe('filterPosts', () => {
  const p = [
    mk('scheduled', 'x', 'Launch day thread 🚀'),
    mk('published', 'linkedin', 'We just shipped the OS'),
    mk('draft', 'x', 'Behind the scenes'),
    mk('failed', 'instagram', 'Reel: build in public'),
  ]
  it("platform 'all' + empty query returns everything, order preserved", () => {
    expect(filterPosts(p, 'all', '')).toHaveLength(4)
    expect(filterPosts(p, 'all', '')[0].content).toBe('Launch day thread 🚀')
  })
  it('filters by exact platform', () => {
    expect(filterPosts(p, 'x', '')).toHaveLength(2)
    expect(filterPosts(p, 'instagram', '').map((x) => x.platform)).toEqual(['instagram'])
  })
  it('query matches content + gadget case-insensitively', () => {
    expect(filterPosts(p, 'all', 'SHIPPED')).toHaveLength(1)
    expect(filterPosts(p, 'all', 'social agent')).toHaveLength(4)
  })
  it('combines platform + query (AND)', () => {
    expect(filterPosts(p, 'x', 'behind')).toHaveLength(1)
    expect(filterPosts(p, 'linkedin', 'reel')).toHaveLength(0)
  })
})

describe('makeScheduledPost', () => {
  it('builds a scheduled post from typed content + platform + time', () => {
    const post = makeScheduledPost('New feature drop', 'linkedin', 'Tomorrow 9:00', 1440, 's1')
    expect(post).not.toBeNull()
    expect(post).toMatchObject({ id: 's1', content: 'New feature drop', platform: 'linkedin', status: 'scheduled', when: 'Tomorrow 9:00', whenMs: 1440 })
    expect(post?.engagement).toBeUndefined() // a scheduled post has no engagement yet
  })
  it('returns null for empty/whitespace content (the UI no-ops)', () => {
    expect(makeScheduledPost('', 'x', 'in 1h', 60, 's2')).toBeNull()
    expect(makeScheduledPost('   ', 'x', 'in 1h', 60, 's3')).toBeNull()
  })
  it('trims + caps content length (bounded client input)', () => {
    const long = 'a'.repeat(600)
    const post = makeScheduledPost(`  ${long}  `, 'x', 'in 1h', 60, 's4')
    expect(post?.content.length).toBeLessThanOrEqual(500)
    expect(post?.content.startsWith('a')).toBe(true)
  })
})

describe('totalEngagement', () => {
  it('sums likes + reposts + replies across PUBLISHED posts only', () => {
    const p = [
      { ...mk('published'), engagement: { likes: 100, reposts: 20, replies: 5 } },
      { ...mk('published'), engagement: { likes: 50, reposts: 10, replies: 0 } },
      mk('scheduled'), // no engagement — ignored
    ]
    expect(totalEngagement(p)).toBe(185)
  })
  it('is 0 when nothing is published', () => {
    expect(totalEngagement([mk('scheduled'), mk('draft')])).toBe(0)
  })
})

describe('nextUp', () => {
  it('returns the when-label of the soonest SCHEDULED post (min positive whenMs)', () => {
    const p = [
      mk('scheduled', 'x', 'later', 240),
      { ...mk('scheduled', 'linkedin', 'soonest', 30), when: '30m' },
      mk('published', 'x', 'past', -60),
    ]
    expect(nextUp(p)).toBe('30m')
  })
  it("returns '—' when nothing is scheduled", () => {
    expect(nextUp([mk('published'), mk('draft')])).toBe('—')
  })
})

describe('metadata', () => {
  it('has a bg-kumo dot + label for every status, ranked ascending', () => {
    expect(STATUSES.map((s) => STATUS_META[s].rank)).toEqual([0, 1, 2, 3])
    for (const s of STATUSES) expect(STATUS_META[s].dot).toMatch(/^bg-/)
  })
  it('maps status → row accent (failed→danger, draft→warning, scheduled→muted, published→quiet)', () => {
    // Attention mirrors the six Operate surfaces (fire-246): a failed publish screams (danger), a draft
    // needs scheduling to ever go out (warning), a queued post is in-flight (muted), and a published
    // post is done (no border — success never competes for attention).
    expect(STATUS_META.failed.accent).toBe('danger')
    expect(STATUS_META.draft.accent).toBe('warning')
    expect(STATUS_META.scheduled.accent).toBe('muted')
    expect(STATUS_META.published.accent).toBe('none')
  })
  it('has a label + graphical dot for every platform', () => {
    expect(PLATFORMS.length).toBeGreaterThanOrEqual(5)
    for (const p of PLATFORMS) {
      expect(PLATFORM_META[p].label.length).toBeGreaterThan(0)
      expect(PLATFORM_META[p].dot).toMatch(/^bg-/)
    }
  })
})
