/**
 * Native vs. custom surface classification for "Native Cloudflare OS only" mode.
 *
 * The sidebar + command palette carry dozens of surfaces we ADDED on top of stock Cloudflare OS.
 * When native-OS-only mode is on (see {@link ../NativeOsModeContext}), every custom entry is hidden
 * so the operator sees + uses ONLY the surfaces that ship with the original Workshop — no sidebar
 * rows leading to half-built preview pages, no ⌘K jumps to them either.
 *
 * Source of truth = git first-add dates of `routes/*.tsx`: everything added before the 2026-10-03
 * custom-surface expansion is native; everything added 2026-10-03+ is a custom preview page. This is
 * an ALLOW-set (native) rather than a deny-set so any FUTURE custom route is hidden automatically in
 * native mode — the intent is "stock OS only," not "hide this specific list." `SidebarItem` is used
 * only by the main nav + the (native) gatekeeper apps — the recent-workspaces rows use a different
 * component — so filtering by this set never hides a native workspace/blueprint/gadget row.
 */

/** Sidebar `to` paths that ship with the original Cloudflare OS Workshop. */
export const NATIVE_SIDEBAR_PATHS: ReadonlySet<string> = new Set([
  '/', // Home — the new-workspace launcher
  '/workspaces', // all workspaces
  '/outputs', // generated outputs
  '/blueprints', // blueprint library
  '/explore', // explore / gallery
  '/context', // Context & Skills
  '/gatekeepers', // Gatekeepers (utility strip)
  '/gatekeepers/$appId', // gatekeeper-served management apps (dynamic, native)
])

/**
 * True when a sidebar entry's raw `to` template is a native Cloudflare OS surface. Pass the RAW
 * template (`/gatekeepers/$appId`), never a param-substituted path.
 */
export function isNativeSidebarPath(to: string): boolean {
  return NATIVE_SIDEBAR_PATHS.has(to)
}

/**
 * Command-palette command ids that stay visible in native-OS-only mode: the native nav destinations
 * (mirroring {@link NATIVE_SIDEBAR_PATHS}), the native user-menu surfaces the palette also exposes
 * (Connections / Providers / Profile — all stock routes added 2026-04-08), and the global actions.
 * Workspace creation + the per-format "New …" commands are the native workshop entry points.
 * Keep in sync with NATIVE_SIDEBAR_PATHS when a native surface is added or removed.
 */
export const NATIVE_PALETTE_COMMAND_IDS: ReadonlySet<string> = new Set([
  'nav-new', // New workspace (Home)
  'nav-workspaces',
  'nav-outputs',
  'nav-blueprints',
  'nav-explore',
  'nav-context',
  'nav-connections', // native user-menu surface
  'nav-providers', // native user-menu surface
  'nav-gatekeepers',
  'nav-profile', // native user-menu surface
  'action-theme', // global action
  'action-signout', // global action
])

/**
 * True when a command palette command should remain available in native-OS-only mode. Covers the
 * fixed native nav/action ids above PLUS the dynamic native data commands by prefix: per-output
 * "New …" format commands (`format-*`), workspace rows (`ws-*`) and blueprint rows (`bp-*`).
 */
export function isNativePaletteCommand(id: string): boolean {
  return (
    NATIVE_PALETTE_COMMAND_IDS.has(id) ||
    id.startsWith('format-') ||
    id.startsWith('ws-') ||
    id.startsWith('bp-')
  )
}
