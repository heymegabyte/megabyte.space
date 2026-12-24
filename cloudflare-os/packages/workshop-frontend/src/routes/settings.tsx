import { createFileRoute } from '@tanstack/react-router'
import { Link } from '@tanstack/react-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowSquareOut,
  Bell,
  CaretRight,
  Check,
  CircleHalf,
  Cpu,
  Desktop,
  Faders,
  Gauge,
  Key,
  LinkSimple,
  LockKey,
  Moon,
  Pencil,
  PlugsConnected,
  ShieldCheck,
  SignOut,
  Sun,
  Trash,
  User,
  Warning,
  X,
} from '@phosphor-icons/react'
import { useKumoToastManager } from '@cloudflare/kumo'
import { Card, SettingsSurface } from '@theme-tools/ui/primitives'
import { useAuthenticatedApi } from '../AuthContext'
import { useTheme } from '../ThemeContext'
import { useDocumentTitle } from '../useDocumentTitle'
import {
  applyStoredDensity,
  readDensity,
  writeDensity,
  type DensityMode,
  type ThemeChoice,
  clampDisplayName,
} from '../settings'

/**
 * Settings — the OS preferences HUB. Distinct from /profile (the full account editor with avatar +
 * password): this is the calm, grouped landing that gathers every preference surface in one place —
 * identity, a REAL working Appearance control (theme + density, both applied on mount + persisted),
 * and signposts out to the deeper surfaces (Models, Notifications, Permissions, Secrets, Connections).
 *
 * Everything here is real: the theme control drives the shared ThemeContext (sets data-mode on <html>
 * + persists), density persists to localStorage + applies data-density on mount, the display-name edit
 * calls the real AuthenticatedApi.setOwnDisplayName, and Sign out calls the real auth logout. Every API
 * read is wrapped fail-soft (never throws a render) so the page always paints — loading, error, or ready.
 *
 * currentUser is AiChatAuthorInfo: `name` = display name, `id` = the sign-in identity (email/username);
 * there is intentionally no separate email/avatar field on that lightweight type.
 */
export const Route = createFileRoute('/settings')({
  component: SettingsHubPage,
})

const THEME_OPTIONS: { value: ThemeChoice; label: string; hint: string; Icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', hint: 'Bright surfaces', Icon: Sun },
  { value: 'dark', label: 'Dark', hint: 'Estate default', Icon: Moon },
  { value: 'system', label: 'System', hint: 'Match this device', Icon: Desktop },
]

const DENSITY_OPTIONS: { value: DensityMode; label: string; hint: string }[] = [
  { value: 'comfortable', label: 'Comfortable', hint: 'Roomy spacing' },
  { value: 'compact', label: 'Compact', hint: 'More on screen' },
]

function SettingsHubPage() {
  useDocumentTitle('Settings')
  const toasts = useKumoToastManager()
  const { authenticatedApi, currentUser, logout } = useAuthenticatedApi()
  const { themeMode, resolvedThemeMode, setThemeMode } = useTheme()

  // ── Appearance · density ───────────────────────────────────────────────────
  // Density is owned here (no prior precedent): a data-density attr on <html>, persisted to
  // localStorage + re-applied on mount so a reload keeps the operator's choice. Mirrors theme.ts.
  const [density, setDensityState] = useState<DensityMode>(() => readDensity())
  useEffect(() => {
    applyStoredDensity()
  }, [])
  const setDensity = useCallback((mode: DensityMode) => {
    setDensityState(mode)
    writeDensity(mode)
  }, [])

  // ── Account · display name edit (real setOwnDisplayName) ─────────────────────
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [savingName, setSavingName] = useState(false)
  // Optimistic override so the card reflects the saved name immediately (currentUser is fetched once
  // on mount by AuthProvider and isn't refetched here — we never mutate it, just shadow it locally).
  const [savedName, setSavedName] = useState<string | null>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)

  const loadingUser = currentUser === null
  const displayName = savedName ?? currentUser?.name ?? ''
  const identity = currentUser?.id ?? ''
  const initial = (displayName || identity || '?').trim().charAt(0).toUpperCase() || '?'

  useEffect(() => {
    if (editingName) nameInputRef.current?.focus()
  }, [editingName])

  const beginEditName = useCallback(() => {
    setNameDraft(displayName)
    setEditingName(true)
  }, [displayName])

  const cancelEditName = useCallback(() => {
    setEditingName(false)
    setNameDraft('')
  }, [])

  const saveName = useCallback(async () => {
    const next = clampDisplayName(nameDraft)
    if (!next || next === displayName) {
      cancelEditName()
      return
    }
    setSavingName(true)
    try {
      await authenticatedApi.setOwnDisplayName(next)
      setSavedName(next)
      setEditingName(false)
      setNameDraft('')
      toasts.add({ title: 'Display name updated', variant: 'success' })
    } catch {
      // Fail-soft: surface a toast, keep the editor open so the operator can retry.
      toasts.add({ title: "Couldn't update display name", variant: 'error' })
    } finally {
      setSavingName(false)
    }
  }, [authenticatedApi, nameDraft, displayName, cancelEditName, toasts])

  // ── Sign out (real auth logout) ──────────────────────────────────────────────
  const handleSignOut = useCallback(() => {
    try {
      logout()
    } catch {
      toasts.add({ title: "Couldn't sign out", variant: 'error' })
    }
  }, [logout, toasts])

  // ── Danger zone · clear local preferences ────────────────────────────────────
  const [cleared, setCleared] = useState(false)
  const clearLocalPrefs = useCallback(() => {
    if (cleared) return
    const ok = window.confirm(
      'Clear local preferences on this device? This resets your theme and layout choices stored in this browser. Your account, gadgets, and data are untouched.',
    )
    if (!ok) return
    try {
      // Only our own namespaced client prefs — never the auth token or unrelated keys.
      const keys: string[] = []
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i)
        if (k && (k.startsWith('gadgets:') || k === 'explore-view' || k === 'lastSelectedModel')) {
          keys.push(k)
        }
      }
      keys.forEach((k) => window.localStorage.removeItem(k))
    } catch {
      // Ignore storage failures — reset still applies in-memory below.
    }
    // Snap the live UI back to the estate defaults immediately.
    setThemeMode('dark')
    setDensity('comfortable')
    setCleared(true)
    toasts.add({ title: 'Local preferences cleared', variant: 'success' })
  }, [cleared, setThemeMode, setDensity, toasts])

  const headline = useMemo(
    () => [
      { label: 'Theme', value: themeMode === 'system' ? `System · ${resolvedThemeMode}` : cap(themeMode) },
      { label: 'Density', value: cap(density) },
      { label: 'Signed in', value: loadingUser ? '—' : 'Yes', dot: loadingUser ? undefined : 'bg-kumo-success' },
    ],
    [themeMode, resolvedThemeMode, density, loadingUser],
  )

  return (
    <SettingsSurface
      tabIndex={0}
      aria-label="Settings"
      className="mx-auto flex h-full w-full max-w-4xl flex-col overflow-y-auto px-6 pb-16 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Settings</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Your preferences for this OS — identity, appearance, and where every deeper setting lives.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Faders size={13} weight="bold" className="text-kumo-brand" />
          Preferences
        </span>
      </header>

      {/* Stat strip — mirrors the notifications/secrets header summary */}
      <ul className="grid grid-cols-3 gap-3">
        {headline.map((s) => (
          <li key={s.label} className="rounded-2xl border border-kumo-line bg-kumo-base p-4">
            <p className="flex items-center gap-1.5 text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">
              {s.dot && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${s.dot}`} />}
              {s.label}
            </p>
            <p className="mt-2 truncate text-[16px] font-semibold leading-none tracking-[-0.4px] text-kumo-strong">
              {s.value}
            </p>
          </li>
        ))}
      </ul>

      {/* ── Account ─────────────────────────────────────────────────────────── */}
      <SectionCard
        icon={<User size={15} weight="regular" />}
        title="Account"
        desc="Your identity across chats, gadgets, and activity."
      >
        <div className="flex flex-wrap items-center gap-4">
          <span
            aria-hidden
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-kumo-brand/12 text-[18px] font-semibold text-kumo-brand"
          >
            {loadingUser ? <span className="h-5 w-5 animate-pulse rounded-full bg-kumo-fill" /> : initial}
          </span>

          <div className="min-w-0 flex-1">
            {loadingUser ? (
              <div className="space-y-2" aria-live="polite">
                <div className="h-4 w-40 animate-pulse rounded bg-kumo-fill" />
                <div className="h-3 w-56 animate-pulse rounded bg-kumo-fill/70" />
              </div>
            ) : editingName ? (
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="settings-display-name" className="sr-only">
                  Display name
                </label>
                <input
                  id="settings-display-name"
                  ref={nameInputRef}
                  value={nameDraft}
                  maxLength={80}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void saveName()
                    if (e.key === 'Escape') cancelEditName()
                  }}
                  placeholder="Your display name"
                  className="min-w-[180px] flex-1 rounded-lg border border-kumo-line bg-kumo-base px-3 py-1.5 text-[14px] text-kumo-default outline-none placeholder:text-kumo-inactive focus-visible:ring-2 focus-visible:ring-kumo-ring"
                />
                <button
                  type="button"
                  onClick={() => void saveName()}
                  disabled={savingName || !clampDisplayName(nameDraft)}
                  className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-kumo-brand px-3 py-1.5 text-[12px] font-semibold text-kumo-inverse outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Check size={13} weight="bold" />
                  {savingName ? 'Saving…' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={cancelEditName}
                  disabled={savingName}
                  aria-label="Cancel editing display name"
                  className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:opacity-40"
                >
                  <X size={13} weight="bold" />
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-[15px] font-semibold tracking-[-0.2px] text-kumo-strong">
                  {displayName || 'Unnamed'}
                </p>
                <button
                  type="button"
                  onClick={beginEditName}
                  className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2 py-1 text-[11px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
                >
                  <Pencil size={12} weight="bold" className="text-kumo-brand" />
                  Edit
                </button>
              </div>
            )}
            {!loadingUser && !editingName && (
              <p className="mt-1 truncate text-[12px] text-kumo-subtle">{identity || 'No identity on file'}</p>
            )}
          </div>

          <Link
            to="/profile"
            className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
          >
            Full profile
            <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
          </Link>
        </div>
      </SectionCard>

      {/* ── Appearance (real theme + density) ───────────────────────────────── */}
      <SectionCard
        icon={<CircleHalf size={15} weight="regular" />}
        title="Appearance"
        desc="How the OS looks on this device. Applied instantly and remembered."
      >
        <div className="space-y-4">
          <fieldset>
            <legend className="mb-2 flex items-center gap-1.5 text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">
              Theme
            </legend>
            <div role="radiogroup" aria-label="Theme" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {THEME_OPTIONS.map(({ value, label, hint, Icon }) => {
                const active = themeMode === value
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setThemeMode(value)}
                    className={`press flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                      active
                        ? 'border-kumo-brand/50 bg-kumo-brand/10'
                        : 'border-kumo-line bg-kumo-base hover:bg-kumo-tint'
                    }`}
                  >
                    <Icon
                      size={18}
                      weight={active ? 'fill' : 'regular'}
                      className={active ? 'text-kumo-brand' : 'text-kumo-inactive'}
                    />
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium text-kumo-strong">{label}</span>
                      <span className="block text-[11px] text-kumo-subtle">{hint}</span>
                    </span>
                    {active && <Check size={14} weight="bold" className="ml-auto text-kumo-brand" />}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <fieldset className="border-t border-kumo-line/60 pt-4">
            <legend className="mb-2 flex items-center gap-1.5 text-[12px] font-medium tracking-[-0.1px] text-kumo-subtle">
              <Gauge size={13} weight="bold" className="text-kumo-brand" />
              Density
            </legend>
            <div role="radiogroup" aria-label="Density" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DENSITY_OPTIONS.map(({ value, label, hint }) => {
                const active = density === value
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setDensity(value)}
                    className={`press flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-ring ${
                      active
                        ? 'border-kumo-brand/50 bg-kumo-brand/10'
                        : 'border-kumo-line bg-kumo-base hover:bg-kumo-tint'
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`flex h-5 w-5 shrink-0 flex-col justify-center gap-[3px] ${
                        active ? 'text-kumo-brand' : 'text-kumo-inactive'
                      }`}
                    >
                      <span className="h-[2px] w-full rounded-full bg-current" />
                      <span className={`h-[2px] w-full rounded-full bg-current ${value === 'compact' ? '' : 'opacity-0'}`} />
                      <span className="h-[2px] w-full rounded-full bg-current" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium text-kumo-strong">{label}</span>
                      <span className="block text-[11px] text-kumo-subtle">{hint}</span>
                    </span>
                    {active && <Check size={14} weight="bold" className="ml-auto text-kumo-brand" />}
                  </button>
                )
              })}
            </div>
          </fieldset>
        </div>
      </SectionCard>

      {/* ── Signposts: Models · Notifications ───────────────────────────────── */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <LinkCard
          to="/models"
          icon={<Cpu size={15} weight="regular" />}
          title="Models & defaults"
          desc="Pick the default model and manage the providers your gadgets reach for."
        />
        <LinkCard
          to="/notifications"
          icon={<Bell size={15} weight="regular" />}
          title="Notifications"
          desc="Choose how deploys, billing, leads and security alerts reach you."
        />
      </div>

      {/* ── Security & access ───────────────────────────────────────────────── */}
      <SectionCard
        icon={<ShieldCheck size={15} weight="regular" />}
        title="Security & access"
        desc="Who can reach your workspace and the secrets your gadgets read."
      >
        <div className="space-y-2">
          <RowLink to="/permissions" icon={<LockKey size={15} weight="regular" />} label="Permissions" hint="Members, roles and sharing" />
          <RowLink to="/secrets" icon={<Key size={15} weight="regular" />} label="Secrets" hint="Encrypted environment variables" />
          <div className="flex items-center justify-between gap-3 rounded-xl border border-kumo-line bg-kumo-base px-3 py-3">
            <span className="flex min-w-0 items-center gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-kumo-fill/60 text-kumo-default">
                <SignOut size={15} weight="regular" />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-medium text-kumo-strong">Sign out</span>
                <span className="block truncate text-[11px] text-kumo-subtle">End this session on this device</span>
              </span>
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-3 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
            >
              <SignOut size={13} weight="bold" className="text-kumo-brand" />
              Sign out
            </button>
          </div>
        </div>
      </SectionCard>

      {/* ── Connections ─────────────────────────────────────────────────────── */}
      <SectionCard
        icon={<PlugsConnected size={15} weight="regular" />}
        title="Connections"
        desc="Third-party services your gadgets can act through — GitHub, Google, and more."
      >
        <RowLink
          to="/connections"
          icon={<LinkSimple size={15} weight="regular" />}
          label="Manage connections"
          hint="Connect, review and revoke integrations"
        />
      </SectionCard>

      {/* ── Danger zone ─────────────────────────────────────────────────────── */}
      <section
        aria-label="Danger zone"
        className="mt-6 overflow-hidden rounded-2xl border border-kumo-danger/40 bg-kumo-danger-tint/40"
      >
        <div className="flex items-center gap-2 border-b border-kumo-danger/25 px-4 py-3 sm:px-5">
          <Warning size={15} weight="bold" className="text-kumo-danger" />
          <h2 className="text-[13px] font-semibold tracking-tight text-kumo-danger">Danger zone</h2>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-kumo-strong">Clear local preferences</p>
            <p className="mt-0.5 max-w-md text-[12px] leading-[17px] text-kumo-subtle">
              Reset the theme, density and layout choices stored in this browser back to defaults. Your
              account, gadgets and data are not affected.
            </p>
          </div>
          <button
            type="button"
            onClick={clearLocalPrefs}
            disabled={cleared}
            className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-danger/50 bg-kumo-base px-3 py-1.5 text-[12px] font-semibold text-kumo-danger outline-none transition-colors hover:bg-kumo-danger-tint/60 focus-visible:ring-2 focus-visible:ring-kumo-danger/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cleared ? <Check size={13} weight="bold" /> : <Trash size={13} weight="bold" />}
            {cleared ? 'Cleared' : 'Clear preferences'}
          </button>
        </div>
      </section>

      <p className="mt-6 px-1 text-[11px] text-kumo-inactive">
        Preferences stored on this device · appearance applies instantly and persists across reloads.
      </p>
    </SettingsSurface>
  )
}

function cap(s: string): string {
  return s.length === 0 ? s : s.charAt(0).toUpperCase() + s.slice(1)
}

// A grouped preference card — matches the notifications/secrets `rounded-2xl border bg-kumo-base` block.
function SectionCard({
  icon,
  title,
  desc,
  children,
}: {
  icon: React.ReactNode
  title: string
  desc: string
  children: React.ReactNode
}) {
  return (
    <Card asChild className="mt-4 rounded-2xl border-kumo-line bg-kumo-base p-4 sm:p-5">
      <section aria-label={title}>
        <div className="mb-3.5 flex items-start gap-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-kumo-brand/10 text-kumo-brand">{icon}</span>
          <div className="min-w-0">
            <h2 className="text-[13px] font-semibold tracking-tight text-kumo-strong">{title}</h2>
            <p className="mt-0.5 text-[12px] leading-[17px] text-kumo-subtle">{desc}</p>
          </div>
        </div>
        {children}
      </section>
    </Card>
  )
}

// A full signpost card (its own section) linking to a deeper surface.
function LinkCard({ to, icon, title, desc }: { to: string; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <Link
      to={to}
      className="press group flex h-full flex-col rounded-2xl border border-kumo-line bg-kumo-base p-4 outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring sm:p-5"
    >
      <span className="mb-3 flex items-center justify-between">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-kumo-brand/10 text-kumo-brand">{icon}</span>
        <ArrowSquareOut size={14} weight="bold" className="text-kumo-inactive transition-colors group-hover:text-kumo-brand" />
      </span>
      <span className="text-[13px] font-semibold tracking-tight text-kumo-strong">{title}</span>
      <span className="mt-1 text-[12px] leading-[17px] text-kumo-subtle">{desc}</span>
    </Link>
  )
}

// A compact row link used inside Security & Connections.
function RowLink({ to, icon, label, hint }: { to: string; icon: React.ReactNode; label: string; hint: string }) {
  return (
    <Link
      to={to}
      className="press group flex items-center justify-between gap-3 rounded-xl border border-kumo-line bg-kumo-base px-3 py-3 outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
    >
      <span className="flex min-w-0 items-center gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-kumo-fill/60 text-kumo-default transition-colors group-hover:bg-kumo-brand/10 group-hover:text-kumo-brand">
          {icon}
        </span>
        <span className="min-w-0">
          <span className="block text-[13px] font-medium text-kumo-strong">{label}</span>
          <span className="block truncate text-[11px] text-kumo-subtle">{hint}</span>
        </span>
      </span>
      <CaretRight size={14} weight="bold" className="shrink-0 text-kumo-inactive transition-colors group-hover:text-kumo-brand" />
    </Link>
  )
}
