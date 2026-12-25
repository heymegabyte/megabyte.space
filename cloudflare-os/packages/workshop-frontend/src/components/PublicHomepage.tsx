// The PUBLIC apex homepage — what an ANONYMOUS visitor to megabyte.space sees (an authenticated
// visitor gets the OS shell instead; see routes/__root.tsx). A gorgeous, theme.tools-composed
// marketing surface: WebGL hero, the Megabyte Labs story + features, the incubating-brands grid, a
// LIVE searchable/filterable masonry of every managed property (home.megabyte.space/api/catalog,
// rendered through a json-render component catalog), a mega menu (with the blog), a top-right login
// button, and a contact CTA to brian@megabyte.space. Composes @theme-tools/ui primitives + the
// estate WebGL field; styles live in the linked stylesheet (src/styles.css, `.mbh-*`).
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { SiteNavbar, type ShellNavigationItem } from '@theme-tools/ui/platform-shell'
import { Card } from '@theme-tools/ui/primitives'
import {
  List,
  X,
  MagnifyingGlass,
  ArrowRight,
  ArrowUpRight,
  Sparkle,
  Lightning,
  Globe,
  Cube,
  Envelope,
  Copy,
  Check,
  Hexagon,
} from '@phosphor-icons/react'
import { mountHeroField } from './landing-webgl'
import {
  fetchCatalog,
  catalogFacets,
  CATALOG_SNAPSHOT,
  type Catalog,
  type CatalogItem,
} from '../data/catalog'
import { BRAND_ICONS } from '../data/brandIcons'
import {
  JsonRender,
  type JsonRenderCatalogEntry,
  type JsonRenderNode,
  type JsonRenderRegistry,
} from './jsonRender'

const BLOG_URL = 'https://blog.megabyte.space'
const CONTACT_EMAIL = 'brian@megabyte.space'
const DIRECTORY_HOME = 'https://home.megabyte.space'

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function smoothScrollTo(id: string): void {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
}

// ───────────────────────────── content ─────────────────────────────

interface MegaColumn {
  readonly heading: string
  readonly links: readonly { readonly label: string; readonly href: string; readonly note?: string; readonly external?: boolean }[]
}

const MEGA_MENU: readonly MegaColumn[] = [
  {
    heading: 'Product',
    links: [
      { label: 'Megabyte OS', href: '/login', note: 'The autonomous business OS' },
      { label: 'Features', href: '#features', note: 'What the lab builds' },
      { label: 'The directory', href: '#directory', note: 'Every live property' },
    ],
  },
  {
    heading: 'Brands',
    links: [
      { label: 'Incubating brands', href: '#brands', note: 'What we’re building now' },
      { label: 'All properties', href: DIRECTORY_HOME, note: 'home.megabyte.space', external: true },
    ],
  },
  {
    heading: 'Resources',
    links: [
      { label: 'Blog', href: BLOG_URL, note: 'Field notes & releases', external: true },
      { label: 'Service directory', href: DIRECTORY_HOME, note: 'Status of everything', external: true },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'About Megabyte Labs', href: '#about' },
      { label: 'Contact', href: '#contact', note: 'brian@megabyte.space' },
    ],
  },
]

interface Feature {
  readonly icon: ReactNode
  readonly title: string
  readonly body: string
}

const FEATURES: readonly Feature[] = [
  {
    icon: <Sparkle size={22} weight="duotone" />,
    title: 'AI-native by default',
    body: 'Every product is designed around agents — drafting, deciding, and operating so the human does taste and judgment, not busywork.',
  },
  {
    icon: <Lightning size={22} weight="duotone" />,
    title: 'Edge-native on Cloudflare',
    body: 'Workers, D1, R2, Durable Objects, Queues and Workflows — globally distributed, scale-to-zero, and fast everywhere.',
  },
  {
    icon: <Cube size={22} weight="duotone" />,
    title: 'One design system',
    body: 'Every surface is composed from the shared theme.tools catalog, so the whole estate moves — and improves — together.',
  },
  {
    icon: <Globe size={22} weight="duotone" />,
    title: 'Autonomous operations',
    body: 'Build, verify, deploy and self-heal in one relentless loop. Products ship, monitor themselves, and keep getting better.',
  },
]

const PRINCIPLES: readonly string[] = [
  'AI-native',
  'Edge-native',
  'Autonomous',
  'Realtime',
  'Observable',
  'Globally distributed',
  'Scale-to-zero',
  'Open by default',
]

// Every brand with a crowned icon on home.megabyte.space (/icons/<host-with-dashes>.png) — the
// "incubating" grid features ALL of them, each card showing that curated icon via the same same-origin
// /api/app-icon proxy the directory uses. Hero consumer brands first, then the rest. Resolved by host
// against the live catalog so copy + links are always real; a host absent from the catalog is skipped
// (never fabricated). Keep this list in sync with the curated set served at home.megabyte.space/icons.
const CURATED_BRAND_HOSTS: readonly string[] = [
  // Hero consumer brands (shown first)
  'voice.build', 'qubes.cloud', 'publish.engineer', 'post.vision', 'browse.tools', 'apply.help',
  'gitl.ink', 'pdf.kitchen', 'questionl.ink', 'give.place', 'oneprompt.site', 'dial.engineer',
  // The rest of the crowned estate brands + platforms
  'browse.company', 'deskl.ink', 'desktop.company', 'desktop.tools', 'inbox.vision', 'radiant.website',
  'status.charity', 'template.company', 'crawl.cheap', 'ghost.claims', 'bz.rocks', 'install.doctor', 'theme.tools',
]

// ───────────────────────────── json-render catalog (the directory) ─────────────────────────────

const DIRECTORY_CATALOG: readonly JsonRenderCatalogEntry[] = [
  { component: 'Grid', allowChildren: true },
  {
    component: 'SiteCard',
    props: {
      title: { type: 'string', required: true },
      url: { type: 'string', required: true },
      description: { type: 'string' },
      source: { type: 'string' },
      access: { type: 'string' },
      tags: { type: 'array' },
    },
  },
]

/** Each app's icon. Prefers the VENDORED copy of home.megabyte.space's own icon — downloaded into this
 *  repo's source (public/brand-icons/, generated map src/data/brandIcons.ts via scripts/sync-brand-icons.mjs)
 *  and served SAME-ORIGIN as a static asset, so the homepage shows the exact same icon home.megabyte.space
 *  does with zero runtime dependency on it or any CDN. For a catalog host with no home icon (claw/comfy/
 *  vllm), falls back to the router's /api/app-icon proxy (favicon → monogram); the client monogram is the
 *  final backstop. All paths are same-origin, so the ~70-card burst is HTTP/2-multiplexed + edge-cached. */
function AppIcon({ host, title }: { host: string; title: string }): ReactNode {
  const [failed, setFailed] = useState(false)
  const vendored = BRAND_ICONS[host]
  const src = vendored ?? (host.includes('.') ? `/api/app-icon?host=${encodeURIComponent(host)}` : undefined)
  if (failed || !src) {
    return (
      <span className="mbh-card-icon mbh-card-icon--fallback" aria-hidden="true">
        {(title.trim()[0] ?? '?').toUpperCase()}
      </span>
    )
  }
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      width={40}
      height={40}
      className="mbh-card-icon"
      onError={() => setFailed(true)}
    />
  )
}

function SiteCardView(props: Record<string, unknown>): ReactNode {
  const title = String(props.title ?? '')
  const url = String(props.url ?? '#')
  const description = String(props.description ?? '')
  const source = String(props.source ?? '')
  const access = String(props.access ?? '')
  const tags = (Array.isArray(props.tags) ? props.tags : []) as string[]
  let host = url
  try {
    host = new URL(url).host.replace(/^www\./, '')
  } catch {
    /* keep raw */
  }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="mbh-card group" aria-label={`${title} — open ${host}`}>
      <Card className="mbh-card-inner h-full rounded-2xl border border-kumo-line bg-kumo-base/60 p-5 transition-colors">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <AppIcon host={host} title={title} />
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-kumo-default">{title}</h3>
              <p className="mt-0.5 truncate font-mono text-[11px] uppercase tracking-wider text-kumo-subtle">{host}</p>
            </div>
          </div>
          <span className="mbh-card-arrow shrink-0 text-kumo-subtle transition-transform group-hover:text-kumo-brand">
            <ArrowUpRight size={18} weight="bold" />
          </span>
        </div>
        {description ? <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-kumo-subtle">{description}</p> : null}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className={`mbh-pill ${access === 'public' ? 'mbh-pill--live' : 'mbh-pill--sso'}`}>
            {access === 'public' ? 'Public' : 'Members'}
          </span>
          {tags.slice(0, 3).map((t) => (
            <span key={t} className="mbh-pill mbh-pill--muted">
              {t}
            </span>
          ))}
          {source ? <span className="ml-auto font-mono text-[10px] uppercase tracking-wider text-kumo-subtle/70">{source}</span> : null}
        </div>
      </Card>
    </a>
  )
}

const DIRECTORY_REGISTRY: JsonRenderRegistry = {
  Grid: ({ children }) => <div className="mbh-masonry">{children}</div>,
  SiteCard: (props) => <SiteCardView {...props} />,
}

function buildDirectoryTree(items: readonly CatalogItem[]): JsonRenderNode {
  return {
    component: 'Grid',
    children: items.map((it) => ({
      component: 'SiteCard',
      props: {
        title: it.title,
        url: it.url,
        description: it.description ?? '',
        source: it.source ?? '',
        access: it.access ?? 'public',
        tags: [...(it.tags ?? [])],
      },
    })),
  }
}

// ───────────────────────────── hooks ─────────────────────────────

/** Fetch the live catalog once, failing soft to the bundled snapshot; expose a loading flag. */
function useCatalog(): { catalog: Catalog; live: boolean; loading: boolean } {
  const [catalog, setCatalog] = useState<Catalog>(CATALOG_SNAPSHOT)
  const [live, setLive] = useState(false)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    fetchCatalog()
      .then((c) => {
        if (!active) return
        setCatalog(c)
        setLive(c !== CATALOG_SNAPSHOT)
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])
  return { catalog, live, loading }
}

/** Reveal-on-scroll: adds `.is-in` to `[data-reveal]` as they enter view (reduced-motion safe). */
function useScrollReveal(): void {
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'))
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      nodes.forEach((n) => n.classList.add('is-in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.08 },
    )
    nodes.forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [])
}

// ───────────────────────────── the page ─────────────────────────────

export default function PublicHomepage(
  { previewMode = false, onExit }: { previewMode?: boolean; onExit?: () => void } = {},
): ReactNode {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState<string | null>(null)
  const [access, setAccess] = useState<'all' | 'public' | 'sso'>('all')
  const [copied, setCopied] = useState(false)
  const { catalog, live } = useCatalog()
  useScrollReveal()

  // WebGL hero — lazily mount the estate field; reduced-motion keeps the CSS-gradient fallback only.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || prefersReducedMotion()) return
    let cleanup: (() => void) | undefined
    try {
      cleanup = mountHeroField(canvas)
    } catch {
      /* gradient fallback remains */
    }
    return () => cleanup?.()
  }, [])

  // Esc closes the mega menu; lock scroll while open.
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  // Preview mode (an authed user double-clicked the OS logo): Esc returns to the OS shell.
  useEffect(() => {
    if (!previewMode || !onExit) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !menuOpen) onExit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [previewMode, onExit, menuOpen])

  const items = catalog.items
  const facets = useMemo(() => catalogFacets(items), [items])
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((it) => {
      if (access !== 'all' && it.access !== access) return false
      if (tag && !(it.tags ?? []).includes(tag)) return false
      if (!q) return true
      return (
        it.title.toLowerCase().includes(q) ||
        (it.description ?? '').toLowerCase().includes(q) ||
        (it.tags ?? []).some((t) => t.toLowerCase().includes(q))
      )
    })
  }, [items, query, tag, access])

  const flagships = useMemo(() => {
    const hostOf = (u: string): string => {
      try {
        return new URL(u).host.replace(/^www\./, '').toLowerCase()
      } catch {
        return ''
      }
    }
    const byHost = new Map<string, CatalogItem>()
    for (const it of items) {
      const h = hostOf(it.url)
      if (h && !byHost.has(h)) byHost.set(h, it)
    }
    // Every curated brand (home.megabyte.space/icons) in priority order; skip any host missing from the
    // live catalog so copy + links stay real (never fabricated). No cap — the whole crowned set shows.
    return CURATED_BRAND_HOSTS.map((h) => byHost.get(h)).filter((x): x is CatalogItem => Boolean(x))
  }, [items])

  const navItems: ShellNavigationItem[] = [
    { id: 'features', label: 'Features', href: '#features' },
    { id: 'directory', label: 'Directory', href: '#directory' },
    { id: 'brands', label: 'Brands', href: '#brands' },
    { id: 'contact', label: 'Contact', href: '#contact' },
  ]

  const onNavClick = (href: string) => (e: React.MouseEvent) => {
    if (href.startsWith('#')) {
      e.preventDefault()
      setMenuOpen(false)
      smoothScrollTo(href.slice(1))
    }
  }

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard blocked — the mailto link still works */
    }
  }

  const mailto = (subject: string) => `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`

  const totals = catalog.totals ?? {}
  const siteCount = items.length
  const stats: readonly { readonly value: string; readonly label: string }[] = [
    { value: `${siteCount}`, label: 'Live properties' },
    { value: `${totals.zones ?? 59}`, label: 'Cloudflare zones' },
    { value: `${totals.proxied ?? totals.hosts ?? 60}`, label: 'Edge hosts' },
    { value: '1', label: 'Builder + a swarm' },
  ]

  return (
    <div className="mbh-root min-h-full bg-kumo-base text-kumo-default">
      {previewMode && onExit && (
        <button
          type="button"
          onClick={onExit}
          className="mbh-preview-exit fixed right-4 top-4 z-[60] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold"
        >
          <X size={15} weight="bold" />
          Exit preview
        </button>
      )}
      <SiteNavbar
        className="app-header mbh-nav sticky top-0 z-50 min-h-14 px-4 sm:px-6 backdrop-blur-md border-b border-kumo-line"
        headerProps={{ style: { backgroundColor: 'color-mix(in srgb, var(--color-kumo-base) 72%, transparent)' } }}
        brand={
          <a href="#top" onClick={onNavClick('#top')} className="flex items-center gap-2">
            <Hexagon size={30} weight="bold" className="mbh-hex shrink-0" aria-hidden="true" />
            <span className="mbh-wordmark text-[15px] tracking-tight">MEGABYTE&nbsp;LABS</span>
          </a>
        }
        primaryItems={navItems}
        renderNavigationItem={(item) => (
          <a href={item.href} onClick={onNavClick(item.href)} className="mbh-navlink rounded-md px-3 py-1.5 text-sm transition-colors">
            {item.label}
          </a>
        )}
        utilityContent={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-haspopup="true"
              className="mbh-menu-btn hidden items-center gap-1.5 rounded-lg border border-kumo-line px-3 py-1.5 text-sm font-bold text-kumo-default transition-colors hover:border-kumo-brand/50 sm:flex"
            >
              {menuOpen ? <X size={16} weight="bold" /> : <List size={16} weight="bold" />}
              Menu
            </button>
            <a href="/login" className="mbh-login-btn inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-bold">
              Log in
              <ArrowRight size={15} weight="bold" />
            </a>
          </div>
        }
        mobileUtilityContent={
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="w-full rounded-md px-3 py-2 text-left text-sm font-bold text-kumo-default hover:bg-kumo-tint"
          >
            Open menu
          </button>
        }
      />

      {/* Mega menu overlay */}
      {menuOpen ? (
        <>
          <button type="button" aria-label="Close menu" className="mbh-mega-scrim" onClick={() => setMenuOpen(false)} />
          <div className="mbh-mega" role="dialog" aria-label="Site menu">
            <div className="mbh-mega-grid">
              {MEGA_MENU.map((col) => (
                <div key={col.heading} className="mbh-mega-col">
                  <p className="mbh-mega-head">{col.heading}</p>
                  <ul>
                    {col.links.map((l) => (
                      <li key={l.label}>
                        <a
                          href={l.href}
                          onClick={onNavClick(l.href)}
                          target={l.external ? '_blank' : undefined}
                          rel={l.external ? 'noopener noreferrer' : undefined}
                          className="mbh-mega-link"
                        >
                          <span className="flex items-center gap-1.5">
                            {l.label}
                            {l.external ? <ArrowUpRight size={13} weight="bold" className="opacity-60" /> : null}
                          </span>
                          {l.note ? <span className="mbh-mega-note">{l.note}</span> : null}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : null}

      {/* Hero */}
      <header id="top" className="mbh-hero relative overflow-hidden">
        <canvas ref={canvasRef} className="mbh-hero-canvas" aria-hidden="true" />
        <div className="mbh-hero-veil" aria-hidden="true" />
        <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center px-5 pb-28 pt-24 text-center sm:pt-32">
          <span data-reveal className="mbh-eyebrow">
            <span className="mbh-eyebrow-dot" /> MEGABYTE LABS · megabyte.space
          </span>
          <h1 data-reveal className="mbh-h1 mt-6">
            One builder.
            <br />
            <span className="mbh-h1-accent">The output of twenty.</span>
          </h1>
          <p data-reveal className="mbh-lede mt-6 max-w-2xl">
            Megabyte Labs is an AI-native, edge-native product studio — dozens of apps designed, built, and
            operated on Cloudflare’s edge, autonomously. This is home base: the lab, the directory, and the
            autonomous OS behind the login.
          </p>
          <div data-reveal className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={() => smoothScrollTo('directory')} className="mbh-cta mbh-cta--primary">
              Explore the directory
              <ArrowRight size={17} weight="bold" />
            </button>
            <button type="button" onClick={() => smoothScrollTo('contact')} className="mbh-cta mbh-cta--ghost">
              Get in touch
            </button>
            <a href="/login" className="mbh-cta mbh-cta--ghost">
              Log in
            </a>
          </div>
          <div data-reveal className="mbh-stats mt-16">
            {stats.map((s) => (
              <div key={s.label} className="mbh-stat">
                <div className="mbh-stat-value">{s.value}</div>
                <div className="mbh-stat-label">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </header>

      <main>
        {/* About */}
        <section id="about" className="mx-auto max-w-6xl px-5 py-20 sm:py-28">
          <div data-reveal className="max-w-3xl">
            <p className="mbh-section-eyebrow">What is Megabyte Labs</p>
            <h2 className="mbh-h2 mt-3">A software company that runs itself.</h2>
            <p className="mt-5 text-lg leading-relaxed text-kumo-subtle">
              One person plus a swarm of AI agents, building and operating a growing portfolio of products on
              Cloudflare. The barrier between an idea and a shipped, self-operating product is gone — what’s left
              is taste, judgment, and the willingness to do the complete thing.
            </p>
          </div>
          <div data-reveal className="mt-10 flex flex-wrap gap-2">
            {PRINCIPLES.map((p) => (
              <span key={p} className="mbh-pill mbh-pill--outline">
                {p}
              </span>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-6xl px-5 py-16">
          <div data-reveal>
            <p className="mbh-section-eyebrow">How it works</p>
            <h2 className="mbh-h2 mt-3">Built on four convictions.</h2>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => (
              <div data-reveal key={f.title} style={{ transitionDelay: `${i * 70}ms` }}>
                <Card className="mbh-feature h-full rounded-2xl border border-kumo-line bg-kumo-base/50 p-6">
                  <span className="mbh-feature-icon">{f.icon}</span>
                  <h3 className="mt-4 text-base font-semibold text-kumo-default">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-kumo-subtle">{f.body}</p>
                </Card>
              </div>
            ))}
          </div>
        </section>

        {/* Incubating brands */}
        {flagships.length > 0 ? (
          <section id="brands" className="mx-auto max-w-6xl px-5 py-16">
            <div data-reveal className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="mbh-section-eyebrow">In the lab</p>
                <h2 className="mbh-h2 mt-3">Brands we’re incubating.</h2>
              </div>
              <button type="button" onClick={() => smoothScrollTo('directory')} className="mbh-textlink">
                See all {siteCount} properties <ArrowRight size={15} weight="bold" />
              </button>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {flagships.map((b, i) => {
                let host = b.url
                try {
                  host = new URL(b.url).host.replace(/^www\./, '')
                } catch {
                  /* keep raw */
                }
                return (
                  <a
                    data-reveal
                    key={b.id}
                    href={b.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ transitionDelay: `${Math.min(i, 11) * 55}ms` }}
                    className="mbh-brand group"
                  >
                    <Card className="h-full rounded-2xl border border-kumo-line bg-kumo-base/50 p-5 transition-colors">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <AppIcon host={host} title={b.title} />
                          <h3 className="truncate text-[15px] font-semibold text-kumo-default">{b.title}</h3>
                        </div>
                        <ArrowUpRight size={16} weight="bold" className="shrink-0 text-kumo-subtle transition-transform group-hover:-translate-y-0.5 group-hover:text-kumo-brand" />
                      </div>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-kumo-subtle">{b.description}</p>
                    </Card>
                  </a>
                )
              })}
            </div>
          </section>
        ) : null}

        {/* The directory — live, searchable, filterable masonry (json-render) */}
        <section id="directory" className="mx-auto max-w-6xl px-5 py-16">
          <div data-reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mbh-section-eyebrow">{live ? 'Live directory' : 'Directory'}</p>
              <h2 className="mbh-h2 mt-3">Everything we manage.</h2>
              <p className="mt-3 max-w-xl text-sm text-kumo-subtle">
                Every site, app, and service in the estate — streamed from{' '}
                <a href={DIRECTORY_HOME} target="_blank" rel="noopener noreferrer" className="mbh-inlinelink">
                  home.megabyte.space
                </a>
                . Search and filter {siteCount} properties.
              </p>
            </div>
          </div>

          <div data-reveal className="mbh-toolbar mt-8">
            <label className="mbh-search">
              <MagnifyingGlass size={17} weight="bold" className="text-kumo-subtle" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search properties…"
                aria-label="Search the directory"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-kumo-subtle/70"
              />
              {query ? (
                <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="text-kumo-subtle hover:text-kumo-default">
                  <X size={15} weight="bold" />
                </button>
              ) : null}
            </label>
            <div className="mbh-access">
              {(['all', 'public', 'sso'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAccess(a)}
                  aria-pressed={access === a}
                  className={`mbh-seg ${access === a ? 'mbh-seg--on' : ''}`}
                >
                  {a === 'all' ? 'All' : a === 'public' ? 'Public' : 'Members'}
                </button>
              ))}
            </div>
          </div>

          <div data-reveal className="mbh-chips mt-3">
            <button type="button" onClick={() => setTag(null)} aria-pressed={tag === null} className={`mbh-chip ${tag === null ? 'mbh-chip--on' : ''}`}>
              All
            </button>
            {facets.tags.slice(0, 14).map((t) => (
              <button key={t} type="button" onClick={() => setTag(tag === t ? null : t)} aria-pressed={tag === t} className={`mbh-chip ${tag === t ? 'mbh-chip--on' : ''}`}>
                {t}
              </button>
            ))}
          </div>

          <p className="mt-5 font-mono text-xs uppercase tracking-wider text-kumo-subtle" aria-live="polite">
            {filtered.length} of {siteCount} shown
          </p>

          <div className="mt-5">
            {filtered.length > 0 ? (
              <JsonRender tree={buildDirectoryTree(filtered)} catalog={DIRECTORY_CATALOG} registry={DIRECTORY_REGISTRY} />
            ) : (
              <div className="mbh-empty">
                <p className="text-sm text-kumo-subtle">No properties match “{query}”.</p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setTag(null)
                    setAccess('all')
                  }}
                  className="mbh-textlink mt-3"
                >
                  Reset filters <ArrowRight size={15} weight="bold" />
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Contact CTA */}
        <section id="contact" className="mx-auto max-w-6xl px-5 py-24">
          <div data-reveal className="mbh-contact">
            <div className="relative z-10 mx-auto max-w-2xl px-6 py-16 text-center sm:py-20">
              <span className="mbh-contact-icon">
                <Envelope size={24} weight="duotone" />
              </span>
              <h2 className="mbh-h2 mt-6">Let’s build something.</h2>
              <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-kumo-subtle">
                Have a product in mind, a brand to incubate, or just want to talk shop? Reach out — it goes
                straight to Brian.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <a href={mailto('Hello from megabyte.space')} className="mbh-cta mbh-cta--primary">
                  <Envelope size={17} weight="bold" />
                  Email {CONTACT_EMAIL}
                </a>
                <button type="button" onClick={copyEmail} className="mbh-cta mbh-cta--ghost">
                  {copied ? <Check size={16} weight="bold" /> : <Copy size={16} weight="bold" />}
                  {copied ? 'Copied' : 'Copy address'}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="mbh-footer">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Hexagon size={22} weight="bold" className="mbh-hex shrink-0" aria-hidden="true" />
            <span className="mbh-wordmark text-sm tracking-tight">MEGABYTE LABS</span>
          </div>
          <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-kumo-subtle">
            <a href={BLOG_URL} target="_blank" rel="noopener noreferrer" className="hover:text-kumo-default">Blog</a>
            <a href={DIRECTORY_HOME} target="_blank" rel="noopener noreferrer" className="hover:text-kumo-default">Directory</a>
            <a href="#features" onClick={onNavClick('#features')} className="hover:text-kumo-default">Features</a>
            <a href="#contact" onClick={onNavClick('#contact')} className="hover:text-kumo-default">Contact</a>
            <a href="/login" className="hover:text-kumo-default">Log in</a>
          </nav>
          <p className="font-mono text-xs text-kumo-subtle/70">© Megabyte Labs · megabyte.space</p>
        </div>
      </footer>
    </div>
  )
}
