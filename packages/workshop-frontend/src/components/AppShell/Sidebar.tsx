import { Link } from '@tanstack/react-router'
import {
  AddressBook,
  ArrowsClockwise,
  Bell,
  Blueprint,
  BookOpen,
  Brain,
  Broadcast,
  Browser,
  Binoculars,
  CalendarCheck,
  Cards,
  ChartBar,
  ChartLineUp,
  ChartScatter,
  ClipboardText,
  ClockCounterClockwise,
  CloudArrowDown,
  Code,
  Compass,
  Cpu,
  Cube,
  Database,
  Desktop,
  EnvelopeSimple,
  Flask,
  FlowArrow,
  Gauge,
  Gavel,
  Globe,
  GraduationCap,
  GridFour,
  HardDrives,
  Hexagon,
  House,
  Images,
  Kanban,
  Key,
  Lightning,
  ListChecks,
  MagnifyingGlass,
  Megaphone,
  Plugs,
  Queue,
  Receipt,
  Wallet,
  RocketLaunch,
  SealCheck,
  Shapes,
  ShareNetwork,
  ShieldCheck,
  SidebarSimple,
  Sparkle,
  SquaresFour,
  Stack,
  StackSimple,
  Target,
  Terminal,
  Tray,
  UsersThree,
  VideoCamera,
  Wrench,
} from '@phosphor-icons/react'
import { useSiteName } from '../../ServerConfigContext'
import SiteLogo from '../SiteLogo'
import { useGatekeeperApps } from '../../useGatekeeperApps'
import { useUiFeatureFlag } from '../../FeatureFlagsContext'
import { useNativeOsMode } from '../../NativeOsModeContext'
import { openCommandPalette } from './commandPaletteBus'
import SidebarItem from './SidebarItem'
import SidebarSection from './SidebarSection'
import {
  SidebarWorkspacesProvider,
  SidebarWorkspacesTools,
  SidebarWorkspacesLists,
} from './SidebarWorkspaces'
import SidebarUtilityStrip from './SidebarUtilityStrip'
import SidebarNativeModeToggle from './SidebarNativeModeToggle'

/**
 * The persistent left rail. Three pinned regions sandwich a single scrolling region of lists, so
 * the user can always reach Search, primary nav, and the bottom utility strip no matter how many
 * workspaces they have.
 *
 * Layout (top → bottom):
 *   • brand row                            pinned
 *   • primary nav (Home, Workspaces, …)    pinned
 *   • workspace tools (⌘K search)          pinned
 *   • Favorites / Recent workspaces        SCROLLS
 *   • utility strip (plug, avatar)         pinned
 */
export default function Sidebar({
  collapsed,
  onToggleCollapsed,
}: {
  collapsed: boolean
  onToggleCollapsed: () => void
}) {
  const siteName = useSiteName()
  // Gatekeeper-served management apps the user can reach now (one per gatekeeper that provides a UI
  // and is connected / enabled for everyone). Disabled or not-yet-connected ones aren't returned, so
  // they simply don't appear. The set is fully dynamic — no gatekeeper is hardcoded.
  const gatekeeperApps = useGatekeeperApps()
  // The Models catalog nav row only appears when its flag is on — never a dead link to a route that
  // would render "not available" (per the embarrassingly-easy-to-use never-doomed-control rule).
  const { enabled: modelCatalogEnabled } = useUiFeatureFlag('model-catalog')
  // Same gate for the Gadgets table row — no dead link when the flag is off.
  const { enabled: gadgetsTableEnabled } = useUiFeatureFlag('gadgets-table')
  // Pulse (the Opportunity Engine) is the proactive entry point, so its row sits FIRST in the nav
  // (above Home). Same gate — no dead link to a "not available" route when the flag is off.
  const { enabled: pulseEnabled } = useUiFeatureFlag('pulse')
  // "Native Cloudflare OS only" mode: SidebarItem hides every custom row; here we also hide the
  // "Operate" section header, which is entirely custom surfaces and would otherwise orphan.
  const { nativeOsOnly } = useNativeOsMode()

  return (
    <aside
      aria-label="Primary"
      className={[
        // Sidebar is the app chrome: a hair greyer than the (lighter) content canvas so the two
        // surfaces read as distinct without a heavy divider.
        'flex h-screen flex-col border-r border-kumo-line bg-kumo-elevated',
        collapsed ? 'w-[56px]' : 'w-[260px]',
        'shrink-0 transition-[width] duration-200 ease-out',
      ].join(' ')}
    >
      {/* Brand row */}
      <div
        className={[
          'flex h-14 shrink-0 items-center border-b border-kumo-line',
          collapsed ? 'justify-center px-1.5' : 'justify-between gap-2 px-3',
        ].join(' ')}
      >
        <Link to="/" aria-label={siteName} className="flex min-w-0 items-center gap-2">
          <SiteLogo size={20} className="shrink-0">
            <Hexagon size={20} weight="bold" className="text-kumo-brand shrink-0" />
          </SiteLogo>
          {!collapsed && (
            <span className="truncate text-[14px] leading-5 font-semibold tracking-[-0.25px] text-kumo-default">
              {siteName}
            </span>
          )}
        </Link>
        {!collapsed && (
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => openCommandPalette()}
              aria-label="Search"
              title="Search (⌘K)"
              className="press flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-kumo-inactive transition-colors hover:bg-kumo-tint hover:text-kumo-default"
            >
              <MagnifyingGlass size={15} />
            </button>
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-kumo-inactive transition-colors hover:bg-kumo-tint hover:text-kumo-default"
            >
              <SidebarSimple size={15} />
            </button>
          </div>
        )}
      </div>

      {/* Expand affordance when collapsed — placed just under the logo for discoverability. */}
      {collapsed && (
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label="Expand sidebar"
          title="Expand sidebar"
          className="mx-auto mt-2 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-kumo-inactive transition-colors hover:bg-kumo-tint hover:text-kumo-default"
        >
          <SidebarSimple size={15} className="rotate-180" />
        </button>
      )}

      <SidebarWorkspacesProvider>
        {/* Single scrolling region: the primary nav + workspace tools + workspace lists all scroll
            TOGETHER (flex-1 + min-h-0 + overflow-y-auto), so a long nav's bottom rows stay reachable
            on any viewport height. The brand row above and the native-mode toggle + utility strip
            below stay pinned. */}
        <div className="sidebar-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pt-3 pb-2">
          {/* Primary nav — grouped into sections (Operate / Build / Library) so the growing rail
              stays scannable. Section headers hide when the sidebar is collapsed (icon-only). */}
          <nav className="flex flex-col gap-0.5 px-2">
            {/* ── Operate: the proactive, outcome-driven surfaces (all custom — hidden in native mode).
                showHeader={!nativeOsOnly} → in native mode the rows all null out via SidebarItem and
                the section renders nothing (no orphan header), exactly as before. ── */}
            <SidebarSection id="operate" title="Operate" collapsed={collapsed} showHeader={!nativeOsOnly}>
            {pulseEnabled && (
              <SidebarItem
                to="/pulse"
                label="Pulse"
                icon={<Sparkle size={14} weight="regular" />}
                collapsed={collapsed}
              />
            )}
            <SidebarItem
              to="/goals"
              label="Goals"
              icon={<Target size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/automations"
              label="Automations"
              icon={<ArrowsClockwise size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/agents"
              label="Agents"
              icon={<UsersThree size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/research"
              label="Research"
              icon={<Binoculars size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/activity"
              label="Activity"
              icon={<ListChecks size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/approvals"
              label="Approvals"
              icon={<Gavel size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/tasks"
              label="Tasks"
              icon={<Kanban size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/presence"
              label="Presence"
              icon={<Broadcast size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/analytics"
              label="Analytics"
              icon={<ChartLineUp size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/customers"
              label="Customers"
              icon={<AddressBook size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/forms"
              label="Forms"
              icon={<ClipboardText size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/inbox"
              label="Inbox"
              icon={<Tray size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/booking"
              label="Booking"
              icon={<CalendarCheck size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/social"
              label="Social"
              icon={<Megaphone size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/search"
              label="Search"
              icon={<MagnifyingGlass size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/browser-runs"
              label="Browser Runs"
              icon={<Browser size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/machines"
              label="Machines"
              icon={<Desktop size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/experiments"
              label="Experiments"
              icon={<Flask size={14} weight="regular" />}
              collapsed={collapsed}
            />

            </SidebarSection>

            {/* ── Build: where you make + manage your gadgets ── */}
            <SidebarSection id="build" title="Build" collapsed={collapsed}>
            <SidebarItem
              to="/"
              label="Home"
              icon={<House size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/workspaces"
              label="Workspaces"
              icon={<SquaresFour size={14} weight="regular" />}
              collapsed={collapsed}
            />
            {gadgetsTableEnabled && (
              <SidebarItem
                to="/gadgets"
                label="Gadgets"
                icon={<GridFour size={14} weight="regular" />}
                collapsed={collapsed}
              />
            )}
            <SidebarItem
              to="/database"
              label="Database"
              icon={<Database size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/outputs"
              label="Outputs"
              icon={<Stack size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/artifacts"
              label="Artifacts"
              icon={<Cards size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/releases"
              label="Releases"
              icon={<RocketLaunch size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/billing"
              label="Billing"
              icon={<Receipt size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/budgets"
              label="Budgets"
              icon={<Wallet size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/audit"
              label="Audit"
              icon={<SealCheck size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/logs"
              label="Logs"
              icon={<Terminal size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/domains"
              label="Domains"
              icon={<Globe size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/queues"
              label="Queues"
              icon={<Queue size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/secrets"
              label="Secrets"
              icon={<Key size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/storage"
              label="Storage"
              icon={<HardDrives size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/images"
              label="Images"
              icon={<Images size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/stream"
              label="Stream"
              icon={<VideoCamera size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/turnstile"
              label="Turnstile"
              icon={<ShieldCheck size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/hyperdrive"
              label="Hyperdrive"
              icon={<Lightning size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/compute"
              label="Compute"
              icon={<Cpu size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/sandboxes"
              label="Sandboxes"
              icon={<Code size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/environments"
              label="Environments"
              icon={<StackSimple size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/metrics"
              label="Metrics"
              icon={<ChartBar size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/analytics-engine"
              label="Analytics Engine"
              icon={<ChartScatter size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/permissions"
              label="Permissions"
              icon={<ShieldCheck size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/provenance"
              label="Provenance"
              icon={<ClockCounterClockwise size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/workflows"
              label="Workflows"
              icon={<FlowArrow size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/ai-gateway"
              label="AI Gateway"
              icon={<Gauge size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/vectorize"
              label="Vectorize"
              icon={<ShareNetwork size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/autorag"
              label="AI Search"
              icon={<Sparkle size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/durable-objects"
              label="Durable Objects"
              icon={<Shapes size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/realtime"
              label="Realtime"
              icon={<VideoCamera size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/email"
              label="Email"
              icon={<EnvelopeSimple size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/notifications"
              label="Notifications"
              icon={<Bell size={14} weight="regular" />}
              collapsed={collapsed}
            />

            </SidebarSection>

            {/* ── Library: resources your gadgets draw on ── */}
            <SidebarSection id="library" title="Library" collapsed={collapsed}>
            <SidebarItem
              to="/blueprints"
              label="Blueprints"
              icon={<Blueprint size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/explore"
              label="Explore"
              icon={<Compass size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/knowledge"
              label="Knowledge"
              icon={<Brain size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/sources"
              label="Sources"
              icon={<CloudArrowDown size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/context"
              label="Context & Skills"
              icon={<BookOpen size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/tools"
              label="Tools"
              icon={<Wrench size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/mcp"
              label="MCP Servers"
              icon={<Plugs size={14} weight="regular" />}
              collapsed={collapsed}
            />
            <SidebarItem
              to="/skills"
              label="Agent Skills"
              icon={<GraduationCap size={14} weight="regular" />}
              collapsed={collapsed}
            />
            {modelCatalogEnabled && (
              <SidebarItem
                to="/models"
                label="Models"
                icon={<Cube size={14} weight="regular" />}
                collapsed={collapsed}
              />
            )}
            {/* Gatekeeper management apps (e.g. the Context Library), listed dynamically. */}
            {gatekeeperApps.map((app) => {
              // Escape the icon URL for safe interpolation into a CSS url("…") string.
              const maskUrl = app.icon
                ? `url("${app.icon.url.replace(/[\\"]/g, '\\$&')}")`
                : undefined
              return (
              <SidebarItem
                key={app.id}
                to="/gatekeepers/$appId"
                params={{ appId: app.id }}
                label={app.title}
                icon={
                  maskUrl ? (
                    // Render the (monochrome) app icon as a CSS mask filled with the row's current
                    // text color, so it tints like the Phosphor icons — subtle by default, accent
                    // when active, darker on hover.
                    <span
                      aria-hidden
                      className="h-3.5 w-3.5 bg-current"
                      style={{
                        maskImage: maskUrl,
                        WebkitMaskImage: maskUrl,
                        maskRepeat: 'no-repeat',
                        WebkitMaskRepeat: 'no-repeat',
                        maskPosition: 'center',
                        WebkitMaskPosition: 'center',
                        maskSize: 'contain',
                        WebkitMaskSize: 'contain',
                      }}
                    />
                  ) : (
                    <BookOpen size={14} weight="regular" />
                  )
                }
                collapsed={collapsed}
              />
              )
            })}
            </SidebarSection>
          </nav>

          {/* Workspace tools: search (collapsed-only — expanded search lives in the brand row). */}
          <SidebarWorkspacesTools collapsed={collapsed} />

          {/* Favorites / Recent workspaces lists — scroll TOGETHER with the nav above in this one
              region, so the whole rail is reachable; the toggle + utility strip below stay pinned. */}
          <SidebarWorkspacesLists collapsed={collapsed} />
        </div>
      </SidebarWorkspacesProvider>

      <SidebarNativeModeToggle collapsed={collapsed} />
      <SidebarUtilityStrip collapsed={collapsed} />
    </aside>
  )
}
