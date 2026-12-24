import { useEffect, useMemo, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  ArrowRight,
  ArrowSquareOut,
  Check,
  CheckCircle,
  Copy,
  Cube,
  GearSix,
  Lightning,
  PlugsConnected,
  PulseIcon,
  ShieldCheck,
  Sparkle,
  UserCircle,
  WarningCircle,
} from '@phosphor-icons/react'
import { type ConnectedAccountSummary } from '@gadgets/workshop-shared/api'
import { useAuthenticatedApi } from '../AuthContext'
import { useDocumentTitle } from '../useDocumentTitle'
import { useAvatar } from '../useAvatar'
import { initials } from '../components/PersonAvatar'
import { GitHubLogo, GoogleLogo } from '../components/ConnectionLogos'

/**
 * Profile — the operator's identity screen (the account face of the OS). A hero card with a large
 * cyan-ringed avatar (real avatar via `getAvatar`, initials fallback), the live Connected Accounts
 * (GitHub / Google social sign-in + any gatekeeper account, from `listConnectedAccounts`), a
 * preferences summary (default model via `getPreferredModel`, notifications, connections), and a
 * recent-activity teaser. Every field is read fail-soft off `currentUser` (type `AiChatAuthorInfo`:
 * `id` is the email, `name` the display name — no avatar/email field, so the avatar is fetched
 * separately and `id` doubles as the email). Editing name/password/avatar lives on Settings (the
 * same `/profile` surface renders it from the shell menu); this screen is a calm identity overview
 * that links out to manage everything, never duplicating those forms.
 *
 * Nothing throws: loads degrade to skeletons, RPC errors leave a quiet note, and absent data shows
 * a sensible fallback. Links use TanStack `Link` to real routes (/models · /notifications ·
 * /connections · /activity — all present).
 */
export const Route = createFileRoute('/profile')({
  component: ProfilePage,
})

/** A social provider we surface explicitly in Connected Accounts, keyed by Better Auth vendor id. */
type SocialProvider = {
  vendorId: string
  label: string
  Logo: React.FC<{ size?: number }>
  blurb: string
}

const SOCIAL_PROVIDERS: SocialProvider[] = [
  { vendorId: 'github', label: 'GitHub', Logo: GitHubLogo, blurb: 'Sign in and sync repositories' },
  { vendorId: 'google', label: 'Google', Logo: GoogleLogo, blurb: 'Sign in with your Google account' },
]

/** True when a connected account is one of the social sign-in providers (vs a gatekeeper integration). */
function isSocialVendor(vendorId: string): boolean {
  return SOCIAL_PROVIDERS.some((p) => p.vendorId === vendorId.toLowerCase())
}

/** Readable "the account's email domain" line, fail-soft when `id` isn't an email. */
function memberLine(id: string | undefined, isAdmin: boolean): string {
  const role = isAdmin ? 'Administrator' : 'Member'
  const at = id?.indexOf('@') ?? -1
  if (id && at > 0 && at < id.length - 1) return `${role} · ${id.slice(at + 1)}`
  return `${role} · Megabyte OS`
}

function ProfilePage() {
  useDocumentTitle('Profile')
  const { authenticatedApi, currentUser, isAdmin } = useAuthenticatedApi()

  const userId = currentUser?.id
  const name = currentUser?.name?.trim() || userId || 'Your profile'
  const email = userId ?? ''
  const avatarUrl = useAvatar(authenticatedApi, userId)

  const [accounts, setAccounts] = useState<ConnectedAccountSummary[]>([])
  const [preferredModel, setPreferredModel] = useState<string | null>(null)
  const [modelCount, setModelCount] = useState<number | null>(null)
  const [hasPassword, setHasPassword] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError(false)
    ;(async () => {
      try {
        const [accts, pref, models, pw] = await Promise.all([
          authenticatedApi.listConnectedAccounts(),
          authenticatedApi.getPreferredModel(),
          authenticatedApi.listModels(),
          authenticatedApi.hasPasswordLogin(),
        ])
        if (cancelled) return
        setAccounts(accts)
        setPreferredModel(pref)
        setModelCount(models.length)
        setHasPassword(pw)
      } catch (err) {
        console.error('Failed to load profile:', err)
        if (!cancelled) setLoadError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [authenticatedApi])

  // Social providers with their live linked-state. A provider is "linked" when a connected account
  // carries its vendor id; we also keep the account's human label (its handle/email) when present.
  const socialRows = useMemo(() => {
    return SOCIAL_PROVIDERS.map((p) => {
      const match = accounts.find((a) => a.vendorId.toLowerCase() === p.vendorId)
      return {
        ...p,
        linked: !!match,
        handle: match?.label,
        credentialsValid: match?.credentialsValid ?? true,
      }
    })
  }, [accounts])

  // Any other (gatekeeper) integrations that aren't one of the social providers — surfaced as a count.
  const otherConnections = useMemo(
    () => accounts.filter((a) => !isSocialVendor(a.vendorId)),
    [accounts],
  )
  const linkedSocialCount = socialRows.filter((r) => r.linked).length

  // Default-model display: the stored preferred id, else the first word of a friendly fallback.
  const preferredModelLabel = preferredModel ?? 'Auto — best available'

  async function copyId() {
    if (!email) return
    try {
      await navigator.clipboard.writeText(email)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard denied (insecure context / permission) — fail silent, the id stays visible on screen.
    }
  }

  const stats: { label: string; value: string; hint?: string }[] = [
    { label: 'Connected accounts', value: loading ? '—' : String(accounts.length), hint: `${linkedSocialCount} social` },
    { label: 'AI providers', value: loading || modelCount === null ? '—' : String(modelCount) },
    {
      label: 'Sign-in',
      value: loading || hasPassword === null ? '—' : hasPassword ? 'Password + SSO' : 'SSO',
    },
    { label: 'Role', value: isAdmin ? 'Admin' : 'Member' },
  ]

  return (
    <div
      tabIndex={0}
      aria-label="Profile"
      className="mx-auto flex h-full w-full max-w-5xl flex-col overflow-y-auto px-6 pb-16 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring sm:px-10"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-1 pb-5 pt-10">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-kumo-default">
            <UserCircle size={22} weight="regular" className="text-kumo-brand" />
            Profile
          </h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Your identity across the OS — avatar, connected sign-in accounts, and the defaults that shape every workspace.
          </p>
        </div>
        <Link
          to="/connections"
          className="press mt-1 inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line bg-kumo-base px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
        >
          <PlugsConnected size={13} weight="bold" className="text-kumo-brand" />
          Connections
          <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
        </Link>
      </header>

      {/* Hero / identity card — cyan-ringed avatar, name, email, member line. */}
      <section
        aria-label="Identity"
        className="relative overflow-hidden rounded-3xl border border-kumo-line bg-kumo-base"
      >
        {/* Cyan aurora wash — graphics-only brand accent behind the hero, masked so text stays AA. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-32 opacity-70"
          style={{
            background:
              'radial-gradient(60% 120% at 18% -10%, color-mix(in oklab, var(--color-accent-100) 22%, transparent), transparent 70%)',
          }}
        />
        <div className="relative flex flex-col items-start gap-5 p-6 sm:flex-row sm:items-center sm:gap-6 sm:p-8">
          {/* Avatar: real image when set, deterministic initials monogram otherwise; cyan ring either way. */}
          <div className="relative shrink-0">
            <span
              aria-hidden
              className="absolute -inset-1 rounded-full bg-[radial-gradient(circle_at_30%_20%,color-mix(in_oklab,var(--color-accent-100)_55%,transparent),transparent_70%)] blur-md"
            />
            <div className="relative grid h-20 w-20 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-kumo-tint to-kumo-elevated ring-2 ring-kumo-brand sm:h-24 sm:w-24">
              {avatarUrl ? (
                <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : userId ? (
                <span className="text-2xl font-semibold tracking-tight text-kumo-strong sm:text-3xl">
                  {initials(name)}
                </span>
              ) : (
                <UserCircle size={40} weight="light" className="text-kumo-inactive" />
              )}
            </div>
            {isAdmin && (
              <span
                className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full border-2 border-kumo-base bg-kumo-brand text-kumo-inverse"
                title="Deployment administrator"
                aria-label="Deployment administrator"
              >
                <ShieldCheck size={14} weight="fill" />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2 className="truncate text-xl font-semibold tracking-tight text-kumo-strong sm:text-2xl">{name}</h2>
              {isAdmin && (
                <span className="inline-flex items-center gap-1 rounded-full border border-kumo-brand/40 bg-kumo-brand/10 px-2 py-0.5 text-[11px] font-medium text-kumo-default">
                  <ShieldCheck size={11} weight="bold" className="text-kumo-brand" />
                  Admin
                </span>
              )}
            </div>
            {email ? (
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="truncate text-[13px] text-kumo-subtle">{email}</span>
                <button
                  type="button"
                  onClick={copyId}
                  aria-label={copied ? 'Copied email' : 'Copy email'}
                  className="press inline-flex cursor-pointer items-center gap-1 rounded-md border border-kumo-line px-1.5 py-0.5 text-[11px] font-medium text-kumo-subtle outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
                >
                  {copied ? (
                    <>
                      <Check size={11} weight="bold" className="text-kumo-success" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy size={11} weight="bold" /> Copy
                    </>
                  )}
                </button>
              </div>
            ) : (
              <p className="mt-1 text-[13px] text-kumo-subtle">Sign in to view your account details.</p>
            )}
            <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-kumo-inactive">
              <Sparkle size={12} weight="fill" className="text-kumo-brand" />
              {memberLine(userId, isAdmin)}
            </p>
          </div>

          <div className="w-full sm:w-auto">
            <Link
              to="/activity"
              className="press inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-kumo-brand px-3.5 py-2 text-[12px] font-semibold text-kumo-inverse outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-kumo-ring sm:w-auto"
            >
              <PulseIcon size={13} weight="bold" />
              View activity
            </Link>
          </div>
        </div>

        {/* Stat strip along the hero footer. */}
        <ul className="grid grid-cols-2 divide-kumo-line/60 border-t border-kumo-line/60 sm:grid-cols-4 sm:divide-x">
          {stats.map((s, i) => (
            <li
              key={s.label}
              className={`px-6 py-4 ${i >= 2 ? 'border-t border-kumo-line/60 sm:border-t-0' : ''} ${
                i % 2 === 1 ? 'border-l border-kumo-line/60 sm:border-l-0' : ''
              }`}
            >
              <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-kumo-subtle">{s.label}</p>
              <p className="mt-1 flex items-baseline gap-1.5">
                <span className="text-[18px] font-semibold tabular-nums tracking-[-0.3px] text-kumo-strong">{s.value}</span>
                {s.hint && !loading && <span className="text-[11px] text-kumo-inactive">{s.hint}</span>}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* Connected accounts — live from listConnectedAccounts(). */}
      <section aria-label="Connected accounts" className="mt-6 rounded-2xl border border-kumo-line bg-kumo-base p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[14px] font-semibold tracking-tight text-kumo-strong">Connected accounts</h2>
            <p className="mt-0.5 text-[12px] text-kumo-subtle">
              Social sign-in providers linked to your identity. Manage them from Connections.
            </p>
          </div>
          <Link
            to="/connections"
            className="inline-flex items-center gap-1 rounded text-[12px] font-medium text-kumo-default underline-offset-2 outline-none hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-kumo-brand"
          >
            Manage
            <ArrowSquareOut size={12} weight="bold" aria-hidden />
          </Link>
        </div>

        {loading ? (
          <div className="mt-4 flex flex-col gap-2" aria-busy="true" aria-live="polite">
            {[0, 1].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl border border-kumo-line bg-kumo-elevated" />
            ))}
          </div>
        ) : loadError ? (
          <p className="mt-4 rounded-xl border border-kumo-line bg-kumo-elevated px-4 py-3 text-[12px] text-kumo-subtle">
            Couldn’t load your connected accounts just now — check your connection and refresh.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2.5">
            {socialRows.map((r) => (
              <li
                key={r.vendorId}
                className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-kumo-line bg-kumo-base px-4 py-3"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-kumo-line bg-kumo-elevated">
                  <r.Logo size={20} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-[13px] font-semibold text-kumo-strong">{r.label}</span>
                    {r.linked ? (
                      r.credentialsValid ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-kumo-brand/10 px-1.5 py-0.5 text-[10px] font-medium text-kumo-default">
                          <CheckCircle size={11} weight="fill" className="text-kumo-success" />
                          Connected
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-default">
                          <WarningCircle size={11} weight="fill" className="text-kumo-warning" />
                          Reconnect needed
                        </span>
                      )
                    ) : (
                      <span className="rounded-full bg-kumo-tint px-1.5 py-0.5 text-[10px] font-medium text-kumo-subtle">
                        Not connected
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-kumo-subtle">{r.linked && r.handle ? r.handle : r.blurb}</span>
                </span>
                <Link
                  to="/connections"
                  aria-label={r.linked ? `Manage ${r.label}` : `Connect ${r.label}`}
                  className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line px-2.5 py-1.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
                >
                  {r.linked ? 'Manage' : 'Connect'}
                  <ArrowRight size={12} weight="bold" className="text-kumo-brand" />
                </Link>
              </li>
            ))}
            {otherConnections.length > 0 && (
              <li className="flex items-center gap-3 rounded-xl border border-dashed border-kumo-line bg-kumo-elevated/50 px-4 py-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-kumo-brand/10 text-kumo-brand">
                  <PlugsConnected size={15} weight="regular" />
                </span>
                <span className="min-w-0 flex-1 text-[12px] text-kumo-subtle">
                  <span className="font-medium text-kumo-default">
                    {otherConnections.length} more integration{otherConnections.length === 1 ? '' : 's'}
                  </span>{' '}
                  connected via Gatekeepers.
                </span>
                <Link
                  to="/connections"
                  className="inline-flex shrink-0 items-center gap-1 rounded text-[12px] font-medium text-kumo-default underline-offset-2 outline-none hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-kumo-brand"
                >
                  View all
                  <ArrowRight size={12} weight="bold" aria-hidden />
                </Link>
              </li>
            )}
          </ul>
        )}
      </section>

      {/* Preferences summary — read-only cards linking to the surfaces that own each setting. */}
      <section aria-label="Preferences" className="mt-6">
        <h2 className="px-1 text-[14px] font-semibold tracking-tight text-kumo-strong">Preferences</h2>
        <p className="mt-0.5 px-1 text-[12px] text-kumo-subtle">The defaults that shape every new workspace. Tap one to adjust it.</p>
        <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* Default model → /models */}
          <li>
            <Link
              to="/models"
              className="press group flex h-full cursor-pointer flex-col rounded-2xl border border-kumo-line bg-kumo-base p-4 outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
            >
              <span className="flex items-center justify-between">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-kumo-brand/10 text-kumo-brand">
                  <Cube size={17} weight="regular" />
                </span>
                <ArrowRight size={14} weight="bold" className="text-kumo-inactive transition-transform group-hover:translate-x-0.5 group-hover:text-kumo-brand" />
              </span>
              <span className="mt-3 text-[13px] font-semibold text-kumo-strong">Default model</span>
              <span className="mt-0.5 truncate text-[12px] text-kumo-subtle" title={preferredModelLabel}>
                {loading ? 'Loading…' : preferredModelLabel}
              </span>
            </Link>
          </li>

          {/* Notifications → /notifications */}
          <li>
            <Link
              to="/notifications"
              className="press group flex h-full cursor-pointer flex-col rounded-2xl border border-kumo-line bg-kumo-base p-4 outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
            >
              <span className="flex items-center justify-between">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-kumo-brand/10 text-kumo-brand">
                  <Lightning size={17} weight="regular" />
                </span>
                <ArrowRight size={14} weight="bold" className="text-kumo-inactive transition-transform group-hover:translate-x-0.5 group-hover:text-kumo-brand" />
              </span>
              <span className="mt-3 text-[13px] font-semibold text-kumo-strong">Notifications</span>
              <span className="mt-0.5 text-[12px] text-kumo-subtle">Alerts, channels & quiet hours</span>
            </Link>
          </li>

          {/* Connections → /connections */}
          <li>
            <Link
              to="/connections"
              className="press group flex h-full cursor-pointer flex-col rounded-2xl border border-kumo-line bg-kumo-base p-4 outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
            >
              <span className="flex items-center justify-between">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-kumo-brand/10 text-kumo-brand">
                  <GearSix size={17} weight="regular" />
                </span>
                <ArrowRight size={14} weight="bold" className="text-kumo-inactive transition-transform group-hover:translate-x-0.5 group-hover:text-kumo-brand" />
              </span>
              <span className="mt-3 text-[13px] font-semibold text-kumo-strong">Connections</span>
              <span className="mt-0.5 text-[12px] text-kumo-subtle">
                {loading ? 'Loading…' : `${accounts.length} connected`}
              </span>
            </Link>
          </li>
        </ul>
      </section>

      {/* Recent activity teaser — links to the full log. Honest: a styled teaser, not a fetched feed. */}
      <section aria-label="Recent activity" className="mt-6">
        <Link
          to="/activity"
          className="press group flex items-center gap-4 rounded-2xl border border-kumo-line bg-kumo-base p-5 outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
        >
          <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-kumo-brand/10 text-kumo-brand">
            <PulseIcon size={19} weight="bold" />
            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-kumo-brand" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="text-[13px] font-semibold text-kumo-strong">Recent activity</span>
            <span className="mt-0.5 block text-[12px] text-kumo-subtle">
              Every agent action, deploy and decision across your workspaces — in one timeline.
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-kumo-default">
            Open
            <ArrowRight size={13} weight="bold" className="text-kumo-brand transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </section>

      <p className="mt-4 px-1 text-[11px] text-kumo-inactive">
        Edit your display name, avatar and password from Settings. Identity is shared across every workspace in this OS.
      </p>
    </div>
  )
}
