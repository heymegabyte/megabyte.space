import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  AddressBook,
  ArrowsClockwise,
  Bell,
  Blueprint,
  BookOpen,
  Broadcast,
  Binoculars,
  Brain,
  Browser,
  CalendarCheck,
  Cards,
  ChartBar,
  ChartLineUp,
  ChartScatter,
  CircleHalf,
  ClipboardText,
  ClockCounterClockwise,
  CloudArrowDown,
  Code,
  Compass,
  Cpu,
  Cube,
  Database,
  EnvelopeSimple,
  Flask,
  FlowArrow,
  Gauge,
  Gavel,
  Globe,
  GraduationCap,
  GridFour,
  HardDrives,
  Images,
  Kanban,
  Key,
  Lightning,
  ListChecks,
  MagnifyingGlass,
  Megaphone,
  Plugs,
  PlugsConnected,
  Plus,
  Queue,
  Receipt,
  Wallet,
  RocketLaunch,
  SealCheck,
  Shapes,
  ShareNetwork,
  ShieldCheck,
  SignOut,
  Sparkle,
  SquaresFour,
  Stack,
  StackSimple,
  Target,
  Terminal,
  Tray,
  User,
  UsersThree,
  VideoCamera,
  Wrench,
} from '@phosphor-icons/react'
import { useKumoToastManager } from '@cloudflare/kumo'
import { useAuthenticatedApi } from '../../AuthContext'
import { useTheme } from '../../ThemeContext'
import type { ThemeMode } from '../../theme'
import { useUiFeatureFlag } from '../../FeatureFlagsContext'
import { useNativeOsMode } from '../../NativeOsModeContext'
import { isNativePaletteCommand } from '../../nativeRoutes'
import type { WorkspaceMetadataWithTimestamps, OutputFormatOffer } from '@gadgets/workshop-shared/api'
import { FormatGlyph } from '../format/FormatVisuals'
import { createFromFormat } from '../format/useOutputFormats'
import { isImeComposing } from '../../keyboardEvent'

// A ⌘K command palette: jump to a workspace/destination OR run a global action (theme, sign out) —
// the universal command-ACTION surface, not just navigation. Because it's keyboard-driven and opened
// many times a day, it deliberately has *no* open/close animation (instant feels faster than any
// transition here — see the Raycast example in our motion guidance). Results stream as gadgets load.

// Theme cycle for the "Switch theme" action (mirrors SidebarUtilityStrip's ThemeModeButton).
const THEME_SEQUENCE: ThemeMode[] = ['system', 'light', 'dark']
const nextThemeMode = (mode: ThemeMode): ThemeMode =>
  THEME_SEQUENCE[(THEME_SEQUENCE.indexOf(mode) + 1) % THEME_SEQUENCE.length]

type Command = {
  id: string
  label: string
  hint?: string
  icon: ReactNode
  run: () => void
}

type BlueprintEntry = { id: string; title: string; recency: number }
type PaletteData = {
  gadgets: WorkspaceMetadataWithTimestamps[]
  blueprints: BlueprintEntry[]
  formats: OutputFormatOffer[]
}

// Module-level cache shared across opens for the lifetime of the page. The palette serves this
// instantly on open and only refetches when it's older than the TTL (stale-while-revalidate), so
// hammering ⌘K doesn't spam RPCs while newly-created items still appear on the next open.
const PALETTE_CACHE_TTL_MS = 30_000
let paletteCache: { data: PaletteData; fetchedAt: number } | null = null

// Merge the user's published blueprints and their library into a single de-duplicated list, keyed
// by id and keeping the most-recent timestamp from either source.
function mergeBlueprints(
  own: { id: string; title: string; lastUpdated: Date }[],
  library: { id: string; metadata: { title: string }; addedAt: Date }[],
): BlueprintEntry[] {
  const map = new Map<string, BlueprintEntry>()
  for (const b of library) {
    map.set(b.id, {
      id: b.id,
      title: b.metadata.title || 'Untitled blueprint',
      recency: b.addedAt.getTime(),
    })
  }
  for (const b of own) {
    const prev = map.get(b.id)
    map.set(b.id, {
      id: b.id,
      title: b.title || prev?.title || 'Untitled blueprint',
      recency: Math.max(prev?.recency ?? 0, b.lastUpdated.getTime()),
    })
  }
  return Array.from(map.values())
}

// A command after fuzzy matching: carries the indices of the characters that matched the query so
// we can bold them in the label.
type ScoredCommand = Command & { indices: number[] }
type Group = { heading: string; items: ScoredCommand[] }

// Lightweight subsequence fuzzy matcher. Returns the matched character indices and a relevance
// score (higher is better), or null if the query isn't a subsequence of the text. Bonuses favor
// consecutive runs and word-boundary starts so "fin insg" ranks "Find insights" highly, and an
// earlier first match wins ties. Good enough for a few dozen rows; no dependency needed.
function fuzzyMatch(text: string, query: string): { score: number; indices: number[] } | null {
  if (!query) return { score: 0, indices: [] }
  const lowerText = text.toLowerCase()
  const lowerQuery = query.toLowerCase()
  const indices: number[] = []
  let score = 0
  let consecutive = 0
  let prevMatch = -2
  let from = 0
  for (const ch of lowerQuery) {
    const found = lowerText.indexOf(ch, from)
    if (found === -1) return null
    indices.push(found)
    if (found === prevMatch + 1) {
      consecutive += 1
      score += 5 + consecutive
    } else {
      consecutive = 0
      score += 1
    }
    if (found === 0 || /[\s\-_/]/.test(lowerText[found - 1])) score += 10
    prevMatch = found
    from = found + 1
  }
  // Prefer matches that start earlier in the string.
  score -= indices[0]
  return { score, indices }
}

// Render a label with the fuzzy-matched characters emphasized.
function highlight(label: string, indices: number[]): ReactNode {
  if (indices.length === 0) return label
  const matched = new Set(indices)
  const out: ReactNode[] = []
  let buf = ''
  let bufMatched = false
  const flush = () => {
    if (!buf) return
    out.push(
      bufMatched ? (
        <span key={out.length} className="font-semibold text-kumo-strong">
          {buf}
        </span>
      ) : (
        <span key={out.length}>{buf}</span>
      ),
    )
    buf = ''
  }
  for (let i = 0; i < label.length; i++) {
    const isMatch = matched.has(i)
    if (isMatch !== bufMatched) {
      flush()
      bufMatched = isMatch
    }
    buf += label[i]
  }
  flush()
  return out
}

export default function CommandPalette({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { authenticatedApi, logout } = useAuthenticatedApi()
  const navigate = useNavigate()
  const toasts = useKumoToastManager()
  const { themeMode, setThemeMode } = useTheme()

  // Gate the flag-controlled destinations exactly as the Sidebar does, so ⌘K never offers a
  // command for a route the sidebar is hiding (no doomed navigation).
  const { enabled: pulseEnabled } = useUiFeatureFlag('pulse')
  const { enabled: modelCatalogEnabled } = useUiFeatureFlag('model-catalog')
  const { enabled: gadgetsTableEnabled } = useUiFeatureFlag('gadgets-table')

  // "Native Cloudflare OS only" mode (shared with the sidebar toggle): when on, ⌘K drops every
  // custom nav destination too, so search never jumps to a surface the sidebar is hiding.
  const { nativeOsOnly } = useNativeOsMode()

  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [gadgets, setGadgets] = useState<WorkspaceMetadataWithTimestamps[]>(
    () => paletteCache?.data.gadgets ?? [],
  )
  const [blueprints, setBlueprints] = useState<BlueprintEntry[]>(
    () => paletteCache?.data.blueprints ?? [],
  )
  const [formats, setFormats] = useState<OutputFormatOffer[]>(
    () => paletteCache?.data.formats ?? [],
  )

  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  // Reset transient state and focus the input each time the palette opens. Serve cached results
  // instantly, then refetch in the background only when the cache is missing or stale. Nothing runs
  // while the palette is closed.
  useEffect(() => {
    if (!open) return
    setQuery('')
    setActiveIndex(0)
    // Defer focus until after the element is painted.
    const id = requestAnimationFrame(() => inputRef.current?.focus())

    if (paletteCache) {
      setGadgets(paletteCache.data.gadgets)
      setBlueprints(paletteCache.data.blueprints)
      setFormats(paletteCache.data.formats)
    }

    let cancelled = false
    const isFresh = paletteCache && Date.now() - paletteCache.fetchedAt < PALETTE_CACHE_TTL_MS
    if (!isFresh) {
      Promise.all([
        authenticatedApi.listWorkspaces(),
        authenticatedApi.listOwnBlueprints(),
        authenticatedApi.listLibraryBlueprints(),
        authenticatedApi.listOutputFormats(),
      ])
        .then(([gadgetList, own, library, formatList]) => {
          const data: PaletteData = {
            gadgets: gadgetList,
            blueprints: mergeBlueprints(own, library),
            formats: formatList,
          }
          paletteCache = { data, fetchedAt: Date.now() }
          if (cancelled) return
          setGadgets(data.gadgets)
          setBlueprints(data.blueprints)
          setFormats(data.formats)
        })
        .catch((err) => console.error('Command palette: failed to load items', err))
    }
    return () => {
      cancelled = true
      cancelAnimationFrame(id)
    }
  }, [open, authenticatedApi])

  const go = useCallback(
    (run: () => void) => {
      onClose()
      run()
    },
    [onClose],
  )

  // Picking a format here behaves as it does anywhere else; see createFromFormat.
  const createFormat = useCallback(
    (format: OutputFormatOffer) =>
      createFromFormat(authenticatedApi, navigate, toasts, format).catch(() => {}),
    [authenticatedApi, navigate, toasts],
  )

  const { groups, flat } = useMemo(() => {
    const needle = query.trim()
    const searching = needle.length > 0

    // One entry per standard format. "New workspace" remains the first action because it is the
    // general starting point; the format shortcuts follow it in the admin's configured order.
    const formatCommands: Command[] = formats.map((format) => ({
      id: `format-${format.blueprintId}`,
      label: `New ${format.output.noun}`,
      hint: 'Format',
      icon: <FormatGlyph output={format.output} size="md" />,
      run: () => { void createFormat(format) },
    }))

    // Primary destinations: the Sidebar's nav PLUS the connection surfaces reached from the Header +
    // user menu (Providers, Gatekeepers), so ⌘K reaches EVERY surface (the universal-command
    // principle), not just the sidebar's. Flag-gated entries appear only when their flag is on.
    const nav: Command[] = [
      {
        id: 'nav-new',
        label: 'New workspace',
        icon: <Plus size={15} weight="bold" />,
        run: () => navigate({ to: '/' }),
      },
      ...formatCommands,
      ...(pulseEnabled
        ? [
            {
              id: 'nav-pulse',
              label: 'Pulse',
              hint: 'Opportunities',
              icon: <Sparkle size={15} />,
              run: () => navigate({ to: '/pulse' }),
            },
          ]
        : []),
      {
        id: 'nav-goals',
        label: 'Goals',
        hint: 'Outcomes',
        icon: <Target size={15} />,
        run: () => navigate({ to: '/goals' }),
      },
      {
        id: 'nav-activity',
        label: 'Activity',
        hint: 'Actions & approvals',
        icon: <ListChecks size={15} />,
        run: () => navigate({ to: '/activity' }),
      },
      {
        id: 'nav-analytics',
        label: 'Analytics',
        hint: 'Traffic & vitals',
        icon: <ChartLineUp size={15} />,
        run: () => navigate({ to: '/analytics' }),
      },
      {
        id: 'nav-customers',
        label: 'Customers',
        hint: 'People & funnel',
        icon: <AddressBook size={15} />,
        run: () => navigate({ to: '/customers' }),
      },
      {
        id: 'nav-forms',
        label: 'Forms',
        hint: 'Lead capture',
        icon: <ClipboardText size={15} />,
        run: () => navigate({ to: '/forms' }),
      },
      {
        id: 'nav-inbox',
        label: 'Inbox',
        hint: 'Conversations',
        icon: <Tray size={15} />,
        run: () => navigate({ to: '/inbox' }),
      },
      {
        id: 'nav-booking',
        label: 'Booking',
        hint: 'Appointments',
        icon: <CalendarCheck size={15} />,
        run: () => navigate({ to: '/booking' }),
      },
      {
        id: 'nav-social',
        label: 'Social',
        hint: 'Post queue + scheduler',
        icon: <Megaphone size={15} />,
        run: () => navigate({ to: '/social' }),
      },
      {
        id: 'nav-search',
        label: 'Search',
        hint: 'Universal content search',
        icon: <MagnifyingGlass size={15} />,
        run: () => navigate({ to: '/search' }),
      },
      {
        id: 'nav-browser-runs',
        label: 'Browser Runs',
        hint: 'Agentic browser sessions',
        icon: <Browser size={15} />,
        run: () => navigate({ to: '/browser-runs' }),
      },
      {
        id: 'nav-experiments',
        label: 'Experiments',
        hint: 'A/B tests',
        icon: <Flask size={15} />,
        run: () => navigate({ to: '/experiments' }),
      },
      {
        id: 'nav-database',
        label: 'Database',
        hint: 'Schema & grids',
        icon: <Database size={15} />,
        run: () => navigate({ to: '/database' }),
      },
      {
        id: 'nav-workspaces',
        label: 'Workspaces',
        icon: <SquaresFour size={15} />,
        run: () => navigate({ to: '/workspaces' }),
      },
      {
        id: 'nav-blueprints',
        label: 'Blueprints',
        icon: <Blueprint size={15} />,
        run: () => navigate({ to: '/blueprints' }),
      },
      {
        id: 'nav-outputs',
        label: 'Outputs',
        icon: <Stack size={15} />,
        run: () => navigate({ to: '/outputs' }),
      },
      {
        id: 'nav-artifacts',
        label: 'Artifacts',
        hint: 'Explorable canvas · variants',
        icon: <Cards size={15} />,
        run: () => navigate({ to: '/artifacts' }),
      },
      {
        id: 'nav-releases',
        label: 'Releases',
        hint: 'Deploys & rollback',
        icon: <RocketLaunch size={15} />,
        run: () => navigate({ to: '/releases' }),
      },
      {
        id: 'nav-billing',
        label: 'Billing',
        hint: 'Usage & costs',
        icon: <Receipt size={15} />,
        run: () => navigate({ to: '/billing' }),
      },
      {
        id: 'nav-budgets',
        label: 'Budgets',
        hint: 'Spend caps + alerts',
        icon: <Wallet size={15} />,
        run: () => navigate({ to: '/budgets' }),
      },
      {
        id: 'nav-audit',
        label: 'Audit',
        hint: 'a11y · SEO · perf',
        icon: <SealCheck size={15} />,
        run: () => navigate({ to: '/audit' }),
      },
      {
        id: 'nav-logs',
        label: 'Logs',
        hint: 'Live runtime logs',
        icon: <Terminal size={15} />,
        run: () => navigate({ to: '/logs' }),
      },
      {
        id: 'nav-domains',
        label: 'Domains',
        hint: 'Custom routes + DNS/SSL',
        icon: <Globe size={15} />,
        run: () => navigate({ to: '/domains' }),
      },
      {
        id: 'nav-queues',
        label: 'Queues',
        hint: 'Async work + dead-letter',
        icon: <Queue size={15} />,
        run: () => navigate({ to: '/queues' }),
      },
      {
        id: 'nav-secrets',
        label: 'Secrets',
        hint: 'Encrypted env vars',
        icon: <Key size={15} />,
        run: () => navigate({ to: '/secrets' }),
      },
      {
        id: 'nav-storage',
        label: 'Storage',
        hint: 'D1 · KV · R2',
        icon: <HardDrives size={15} />,
        run: () => navigate({ to: '/storage' }),
      },
      {
        id: 'nav-compute',
        label: 'Compute',
        hint: 'Workers runtime + CPU',
        icon: <Cpu size={15} />,
        run: () => navigate({ to: '/compute' }),
      },
      {
        id: 'nav-metrics',
        label: 'Metrics',
        hint: 'Per-gadget activity + p95',
        icon: <ChartBar size={15} />,
        run: () => navigate({ to: '/metrics' }),
      },
      {
        id: 'nav-permissions',
        label: 'Permissions',
        hint: 'Roles, members + capabilities',
        icon: <ShieldCheck size={15} />,
        run: () => navigate({ to: '/permissions' }),
      },
      {
        id: 'nav-provenance',
        label: 'Provenance',
        hint: 'Audit trail — who changed what',
        icon: <ClockCounterClockwise size={15} />,
        run: () => navigate({ to: '/provenance' }),
      },
      {
        id: 'nav-workflows',
        label: 'Workflows',
        hint: 'Durable multi-step automation',
        icon: <FlowArrow size={15} />,
        run: () => navigate({ to: '/workflows' }),
      },
      {
        id: 'nav-ai-gateway',
        label: 'AI Gateway',
        hint: 'Cache · cost · provider routing',
        icon: <Gauge size={15} />,
        run: () => navigate({ to: '/ai-gateway' }),
      },
      {
        id: 'nav-vectorize',
        label: 'Vectorize',
        hint: 'Vector search + RAG indexes',
        icon: <ShareNetwork size={15} />,
        run: () => navigate({ to: '/vectorize' }),
      },
      {
        id: 'nav-autorag',
        label: 'AI Search',
        hint: 'Managed RAG · ask → cited answer',
        icon: <Sparkle size={15} />,
        run: () => navigate({ to: '/autorag' }),
      },
      {
        id: 'nav-durable-objects',
        label: 'Durable Objects',
        hint: 'Stateful coordination objects',
        icon: <Shapes size={15} />,
        run: () => navigate({ to: '/durable-objects' }),
      },
      {
        id: 'nav-email',
        label: 'Email',
        hint: 'SES deliverability + bounces',
        icon: <EnvelopeSimple size={15} />,
        run: () => navigate({ to: '/email' }),
      },
      {
        id: 'nav-notifications',
        label: 'Notifications',
        hint: 'Alerts across channels',
        icon: <Bell size={15} />,
        run: () => navigate({ to: '/notifications' }),
      },
      {
        id: 'nav-environments',
        label: 'Environments',
        hint: 'Governed workspaces · autostop + quota',
        icon: <StackSimple size={15} />,
        run: () => navigate({ to: '/environments' }),
      },
      {
        id: 'nav-approvals',
        label: 'Approvals',
        hint: 'Decisions agents are waiting on',
        icon: <Gavel size={15} />,
        run: () => navigate({ to: '/approvals' }),
      },
      {
        id: 'nav-tasks',
        label: 'Tasks',
        hint: 'Work tracker · running, failed + cost',
        icon: <Kanban size={15} />,
        run: () => navigate({ to: '/tasks' }),
      },
      {
        id: 'nav-tools',
        label: 'Tools',
        hint: 'Capability registry · built-in, connection + MCP',
        icon: <Wrench size={15} />,
        run: () => navigate({ to: '/tools' }),
      },
      {
        id: 'nav-presence',
        label: 'Presence',
        hint: 'Who + what is active right now',
        icon: <Broadcast size={15} />,
        run: () => navigate({ to: '/presence' }),
      },
      {
        id: 'nav-images',
        label: 'Images',
        hint: 'Cloudflare Images · store + deliver variants',
        icon: <Images size={15} />,
        run: () => navigate({ to: '/images' }),
      },
      {
        id: 'nav-stream',
        label: 'Stream',
        hint: 'Cloudflare Stream · video upload + delivery',
        icon: <VideoCamera size={15} />,
        run: () => navigate({ to: '/stream' }),
      },
      {
        id: 'nav-turnstile',
        label: 'Turnstile',
        hint: 'Cloudflare Turnstile · bot-protection widgets',
        icon: <ShieldCheck size={15} />,
        run: () => navigate({ to: '/turnstile' }),
      },
      {
        id: 'nav-analytics-engine',
        label: 'Analytics Engine',
        hint: 'Raw CF telemetry · datasets + SQL',
        icon: <ChartScatter size={15} />,
        run: () => navigate({ to: '/analytics-engine' }),
      },
      {
        id: 'nav-hyperdrive',
        label: 'Hyperdrive',
        hint: 'External Postgres/MySQL · pooled + cached',
        icon: <Lightning size={15} />,
        run: () => navigate({ to: '/hyperdrive' }),
      },
      {
        id: 'nav-realtime',
        label: 'Realtime',
        hint: 'WebRTC SFU · live audio/video rooms',
        icon: <VideoCamera size={15} />,
        run: () => navigate({ to: '/realtime' }),
      },
      {
        id: 'nav-sandboxes',
        label: 'Sandboxes',
        hint: 'Isolated code execution · T3',
        icon: <Code size={15} />,
        run: () => navigate({ to: '/sandboxes' }),
      },
      {
        id: 'nav-mcp',
        label: 'MCP Servers',
        hint: 'Protocol servers · tools/resources/prompts',
        icon: <Plugs size={15} />,
        run: () => navigate({ to: '/mcp' }),
      },
      {
        id: 'nav-skills',
        label: 'Agent Skills',
        hint: 'Reusable agent capabilities',
        icon: <GraduationCap size={15} />,
        run: () => navigate({ to: '/skills' }),
      },
      {
        id: 'nav-knowledge',
        label: 'Knowledge',
        hint: 'Live synced knowledge layer',
        icon: <Brain size={15} />,
        run: () => navigate({ to: '/knowledge' }),
      },
      {
        id: 'nav-sources',
        label: 'Sources',
        hint: 'Sync-connector manifest',
        icon: <CloudArrowDown size={15} />,
        run: () => navigate({ to: '/sources' }),
      },
      {
        id: 'nav-context',
        label: 'Context & Skills',
        icon: <BookOpen size={15} />,
        run: () => navigate({ to: '/context' }),
      },
      {
        id: 'nav-automations',
        label: 'Automations',
        hint: 'Scheduled work',
        icon: <ArrowsClockwise size={15} />,
        run: () => navigate({ to: '/automations' }),
      },
      {
        id: 'nav-agents',
        label: 'Agents',
        hint: 'Coworkers',
        icon: <UsersThree size={15} />,
        run: () => navigate({ to: '/agents' }),
      },
      {
        id: 'nav-research',
        label: 'Research',
        hint: 'Parallel research → findings',
        icon: <Binoculars size={15} />,
        run: () => navigate({ to: '/research' }),
      },
      {
        id: 'nav-explore',
        label: 'Explore',
        icon: <Compass size={15} />,
        run: () => navigate({ to: '/explore' }),
      },
      ...(modelCatalogEnabled
        ? [
            {
              id: 'nav-models',
              label: 'Models',
              hint: 'AI',
              icon: <Cube size={15} />,
              run: () => navigate({ to: '/models' }),
            },
          ]
        : []),
      ...(gadgetsTableEnabled
        ? [
            {
              id: 'nav-gadgets',
              label: 'Gadgets',
              hint: 'All',
              icon: <GridFour size={15} />,
              run: () => navigate({ to: '/gadgets' }),
            },
          ]
        : []),
      // Connection surfaces (reached elsewhere from the Header + user menu, not the sidebar) — added
      // so ⌘K still reaches EVERY surface per the universal-command principle. Searchable by their
      // label + the "Connections" hint, so typing "connect" / "integration" finds them too.
      {
        id: 'nav-connections',
        label: 'Connections',
        hint: 'All · inventory',
        icon: <ShareNetwork size={15} />,
        run: () => navigate({ to: '/connections' }),
      },
      {
        id: 'nav-providers',
        label: 'Providers',
        hint: 'AI · Connections',
        icon: <Lightning size={15} />,
        run: () => navigate({ to: '/providers' }),
      },
      {
        id: 'nav-gatekeepers',
        label: 'Gatekeepers',
        hint: 'Connections',
        icon: <PlugsConnected size={15} />,
        run: () => navigate({ to: '/gatekeepers' }),
      },
      // Global ACTIONS (the §44 command-actions primitive) — ⌘K is the universal action surface, not
      // just navigation. Profile is another menu-reached route (UserMenu); theme + sign-out lived only
      // in the sidebar strip / user menu. `themeMode` is read fresh each render (nav is a plain const),
      // so the cycle is never stale.
      {
        id: 'nav-profile',
        label: 'Profile',
        hint: 'Account',
        icon: <User size={15} />,
        run: () => navigate({ to: '/profile' }),
      },
      {
        id: 'action-theme',
        label: 'Switch theme',
        hint: `${themeMode} → ${nextThemeMode(themeMode)}`,
        icon: <CircleHalf size={15} />,
        run: () => setThemeMode(nextThemeMode(themeMode)),
      },
      {
        id: 'action-signout',
        label: 'Sign out',
        hint: 'Account',
        icon: <SignOut size={15} />,
        run: () => { void logout() },
      },
    ]

    // Native-OS-only mode: keep just the native nav destinations + global actions + workspace
    // creation (mirrors the sidebar filter), dropping every custom preview page from ⌘K too.
    const visibleNav = nativeOsOnly ? nav.filter((c) => isNativePaletteCommand(c.id)) : nav

    const wsBase: Command[] = gadgets
      .toSorted((a, b) => b.lastActive.getTime() - a.lastActive.getTime())
      .map((g) => ({
        id: `ws-${g.id}`,
        label: g.title || 'Untitled workspace',
        hint: 'Workspace',
        icon: <SquaresFour size={15} className="text-kumo-inactive" />,
        run: () => navigate({ to: '/workspace/$id', params: { id: g.id } }),
      }))

    const bpBase: Command[] = blueprints
      .toSorted((a, b) => b.recency - a.recency)
      .map((b) => ({
        id: `bp-${b.id}`,
        label: b.title,
        hint: 'Blueprint',
        icon: <Blueprint size={15} className="text-kumo-inactive" />,
        run: () => navigate({ to: '/blueprint/$id', params: { id: b.id } }),
      }))

    // Empty state shows a short, curated list (actions + a few recent workspaces). Once the user
    // types, we fuzzy-match across everything and rank by score, expanding the per-group limits.
    const refine = (cmds: Command[], limit: number): ScoredCommand[] => {
      if (!searching) return cmds.slice(0, limit).map((c) => ({ ...c, indices: [] }))
      const scored: (ScoredCommand & { score: number })[] = []
      for (const c of cmds) {
        const m = fuzzyMatch(c.label, needle)
        if (m) scored.push({ ...c, indices: m.indices, score: m.score })
      }
      scored.sort((a, b) => b.score - a.score)
      return scored.slice(0, limit)
    }

    const built: Group[] = searching
      ? [
          { heading: 'Actions', items: refine(visibleNav, visibleNav.length) },
          { heading: 'Workspaces', items: refine(wsBase, 8) },
          { heading: 'Blueprints', items: refine(bpBase, 8) },
        ]
      : [
          { heading: 'Actions', items: refine(visibleNav, visibleNav.length) },
          { heading: 'Recent workspaces', items: refine(wsBase, 4) },
        ]

    const groups = built.filter((g) => g.items.length > 0)
    const flat = groups.flatMap((g) => g.items)
    return { groups, flat }
  }, [
    query,
    gadgets,
    blueprints,
    formats,
    navigate,
    createFormat,
    pulseEnabled,
    modelCatalogEnabled,
    gadgetsTableEnabled,
    nativeOsOnly,
  ])

  // Keep the active index in range as the result set changes.
  useEffect(() => {
    setActiveIndex((i) => Math.min(i, Math.max(0, flat.length - 1)))
  }, [flat.length])

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (isImeComposing(e)) return
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIndex((i) => (flat.length ? (i + 1) % flat.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIndex((i) => (flat.length ? (i - 1 + flat.length) % flat.length : 0))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        const cmd = flat[activeIndex]
        if (cmd) go(cmd.run)
      } else if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    },
    [flat, activeIndex, go, onClose],
  )

  // Scroll the active row into view on keyboard navigation.
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[1500] flex items-start justify-center px-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="absolute inset-0 bg-black/20" aria-hidden="true" onMouseDown={onClose} />
      <div className="themed-floating-shadow-lg relative w-full max-w-xl overflow-hidden rounded-xl border border-kumo-line bg-kumo-base">
        <div className="flex items-center gap-2.5 border-b border-kumo-line px-3.5">
          <MagnifyingGlass size={16} className="shrink-0 text-kumo-inactive" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search workspaces and actions…"
            className="h-12 w-full bg-transparent text-[14px] leading-5 tracking-[-0.25px] text-kumo-default placeholder:text-kumo-inactive focus:outline-none"
          />
          <kbd className="shrink-0 rounded border border-kumo-line px-1.5 py-0.5 font-sans text-[10px] leading-none text-kumo-inactive">
            ESC
          </kbd>
        </div>

        <div ref={listRef} className="sidebar-scroll max-h-[min(60vh,420px)] overflow-y-auto p-1.5">
          {flat.length === 0 ? (
            <p className="px-3 py-6 text-center text-[13px] text-kumo-inactive">No results.</p>
          ) : (
            groups.map((group, gi) => {
              // Compute the flat index offset for this group so keyboard nav stays in sync.
              const start = groups.slice(0, gi).reduce((n, g) => n + g.items.length, 0)
              return (
                <div key={group.heading} className="mb-1 last:mb-0">
                  <p className="px-2.5 pt-1.5 pb-1 text-[11px] font-medium uppercase tracking-[0.4px] text-kumo-inactive">
                    {group.heading}
                  </p>
                  {group.items.map((cmd, j) => {
                    const i = start + j
                    return (
                      <button
                        key={cmd.id}
                        type="button"
                        data-index={i}
                        onMouseMove={() => setActiveIndex(i)}
                        onClick={() => go(cmd.run)}
                        className={[
                          'flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] leading-[18px] tracking-[-0.25px] transition-colors',
                          i === activeIndex ? 'bg-kumo-fill text-kumo-strong' : 'text-kumo-default',
                        ].join(' ')}
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center text-kumo-subtle">
                          {cmd.icon}
                        </span>
                        <span className="min-w-0 flex-1 truncate">{highlight(cmd.label, cmd.indices)}</span>
                        {cmd.hint && (
                          <span className="shrink-0 text-[11px] text-kumo-inactive">{cmd.hint}</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )
            })
          )}
        </div>

        {/* Footer hint strip — standard command-palette keyboard legend. */}
        <div className="flex items-center gap-3 border-t border-kumo-line px-3.5 py-2 text-[11px] text-kumo-inactive">
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-kumo-line px-1 py-0.5 font-sans leading-none">↑</kbd>
            <kbd className="rounded border border-kumo-line px-1 py-0.5 font-sans leading-none">↓</kbd>
            navigate
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-kumo-line px-1 py-0.5 font-sans leading-none">↵</kbd>
            open
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-kumo-line px-1 py-0.5 font-sans leading-none">esc</kbd>
            close
          </span>
        </div>
      </div>
    </div>
  )
}
