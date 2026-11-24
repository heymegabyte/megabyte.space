import { logRpcFailure } from '../rpcErrors'
import { useState, useEffect, lazy, Suspense } from 'react'
import { createRootRoute, Outlet, useMatch, useRouterState, useNavigate } from '@tanstack/react-router'
import { TooltipProvider, Toasty } from '@cloudflare/kumo'
import { RpcStub } from 'capnweb'
import { AuthenticatedApi } from '@gadgets/workshop-shared/api'
import { useRpcStub, useConnectionLost } from '../RpcContext'
import { useAuth, CF_ACCESS_MODE } from '../useAuth'
import { AuthProvider } from '../AuthContext'
import { HANDOFF_PATH } from '../connectHandoff'
import { FeatureFlagsProvider } from '../FeatureFlagsContext'
import { NativeOsModeProvider } from '../NativeOsModeContext'
import Header from '../components/Header'
import LoginPage from '../LoginPage'
import LandingHomepage from '../components/LandingHomepage'
import { NotificationBridge } from '../features/notifications/NotificationBridge'
import { BrowserPushBridge } from '../features/notifications/BrowserPushBridge'
import { UnreadStateBridge } from '../features/notifications/UnreadStateBridge'
import {
  DeviceSessionHandoff,
  hasDeviceSessionParameters,
} from '../features/native-app/DeviceSessionHandoff'
import { NativeAppBridge } from '../features/native-app/NativeAppBridge'
import { PageUpdateNotice } from '../features/stale-session/PageUpdateNotice'

// Authed-only chrome — lazy-loaded so the ANONYMOUS landing (LandingHomepage, eager above) doesn't
// ship them in the critical `index.js` bundle (fire-142: the anon LCP was the hero H1 waiting on the
// full OS app bundle). These load behind a Suspense fallback once a visitor is authenticated.
const AppShell = lazy(() => import('../components/AppShell/AppShell'))
const CommandPaletteHost = lazy(() => import('../components/AppShell/CommandPaletteHost'))
const OnboardingWizard = lazy(() => import('../OnboardingWizard'))
const AccountSelectionModal = lazy(() => import('../components/billing/AccountSelectionModal'))

export const Route = createRootRoute({
  component: RootComponent,
})

function RootComponent() {
  const rpcStub = useRpcStub()
  const connectionLost = useConnectionLost()
  const { isAuthenticated, isAnonymous, authenticatedApi, isLoading, error, logout, login } = useAuth(rpcStub)
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const navigate = useNavigate()
  const workspace = useMatch({ from: '/workspace/$id', shouldThrow: false })

  // Homepage shown ONCE (Brian): a returning ANONYMOUS visitor who already dismissed the first-view
  // homepage skips straight to sign-in on a protected route — the homepage never shows up again. (The
  // authed first-view is persisted separately in AuthenticatedShell via the same megabyteOS_entered flag.)
  useEffect(() => {
    if (!isAnonymous || !CF_ACCESS_MODE) return
    const isPublic = pathname === '/signin' || pathname === '/signup' || pathname.startsWith('/blueprint/')
    let entered = false
    try { entered = localStorage.getItem('megabyteOS_entered') === '1' } catch { /* storage blocked */ }
    if (entered && !isPublic) navigate({ to: '/signin' })
  }, [isAnonymous, pathname])

  // Routes that don't require auth (public routes)
  const isSignup = pathname === '/signup'
  const isSignin = pathname === '/signin'
  const isBlueprint = pathname.startsWith('/blueprint/')
  // The connect / sign-in handoff popup needs no shell and must not wait on auth: a sign-in popup
  // has no session, and ConnectHandoffPage runs its own useAuth for connects.
  const isHandoff = pathname === HANDOFF_PATH

  // A standalone (no app shell) render is used only for signed-out visitors of public routes.
  // Signed-in users get the full app chrome so public pages (esp. the blueprint detail) feel
  // native — sidebar and all — instead of floating on a bare page.
  const standalone = isSignup || isSignin || isHandoff || (isBlueprint && !isAuthenticated)

  // The workspace editor renders fullscreen (no app chrome). /gadget/ is the legacy URL, kept
  // here so the chrome doesn't flash in during the redirect to /workspace/.
  const isWorkspaceEditor = pathname.startsWith('/workspace/') || pathname.startsWith('/gadget/')

  const handleLoginSuccess = () => {
    const token = localStorage.getItem('authToken')
    if (token) {
      login(token)
    }
  }

  // Loading state
  if (isLoading && !standalone) {
    return (
      <div className="flex min-h-full items-center justify-center flex-col gap-4 bg-kumo-base">
        <div className="w-8 h-8 border-2 border-kumo-brand border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-kumo-subtle">{connectionLost ? 'Waiting for server…' : 'Loading...'}</p>
      </div>
    )
  }

  // Auth error
  if (error && !standalone) {
    return (
      <div className="flex min-h-full items-center justify-center flex-col gap-4 bg-kumo-base p-6">
        <p className="text-sm text-kumo-danger">Authentication error: {error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 text-sm font-medium text-kumo-inverse bg-kumo-brand rounded-lg hover:bg-kumo-brand-hover transition-colors"
        >
          Retry
        </button>
      </div>
    )
  }

  // BA-4b (anonymous preview + auth-on-action): once the auth probe settles with no session, an
  // anonymous visitor on a protected route gets the preview shell — the Megabyte OS landing — NOT
  // a login wall and NOT an endless "Authenticating…" spinner. "Enter the OS" (or Esc/Skip) routes
  // to our Better Auth /signin: the protected action that prompts sign-in. A signed-in user never
  // reaches here (isAuthenticated is true), so this is strictly the anonymous path. Rendering the
  // splash fires ZERO authed RPC, so there are no "Not authenticated"/handshake console errors.
  if (isAnonymous && CF_ACCESS_MODE && !standalone) {
    let enteredOnce = false
    try { enteredOnce = localStorage.getItem('megabyteOS_entered') === '1' } catch { /* storage blocked */ }
    // Already dismissed once → the effect above is redirecting to /signin; don't flash the homepage.
    if (enteredOnce) return null
    // First visit: the full homepage first-view. "Enter the OS" persists the once-flag + goes to sign-in.
    return <LandingHomepage onEnter={() => {
      try { localStorage.setItem('megabyteOS_entered', '1') } catch { /* storage blocked */ }
      navigate({ to: '/signin' })
    }} />
  }

  // Non-Access mode only: not authenticated and not a public route — show the legacy login page.
  // (In Access/BA mode the anonymous case is handled by the preview above; this never fires there.)
  if (!isAuthenticated && !standalone) {
    return <LoginPage rpcStub={rpcStub} onLoginSuccess={handleLoginSuccess} />
  }

  // Signed-out visitors of public routes render without the auth wrapper / app shell.
  if (standalone) {
    // /signin + /signup are standalone auth surfaces with their own brand mark — the full app
    // nav Header is redundant there, and on /signin it mounts <UserMenu> (which calls the
    // throwing useAuthenticatedApi()) with no AuthProvider in this branch → a console error.
    // Omit the Header on both; blueprint-detail (the only other standalone route) keeps it.
    const showHeader = !isSignup && !isSignin && !isHandoff
    return (
      <TooltipProvider>
        <Toasty>
          <PageUpdateNotice />
          <div className="flex h-full min-h-0 flex-col">
            {showHeader && <Header />}
            <main className="min-h-0 flex-1 overflow-y-auto">
              <Outlet />
            </main>
          </div>
        </Toasty>
      </TooltipProvider>
    )
  }

  // Authenticated — render the full shell (with onboarding gate)
  // authenticatedApi is guaranteed non-null here: isLoading, error, and
  // !isAuthenticated branches all return early above.
  if (!authenticatedApi) return null
  // The native handoff is a dedicated destination: never render the Workshop home page
  // behind it while the browser is returning credentials to the app.
  if (hasDeviceSessionParameters(window.location.search)) {
    return <DeviceSessionHandoff authenticatedApi={authenticatedApi} />
  }
  return (
    <AuthProvider authenticatedApi={authenticatedApi} onLogout={logout}>
      <FeatureFlagsProvider>
        <TooltipProvider>
          <Toasty>
            <UnreadStateBridge authenticatedApi={authenticatedApi}
              scope={workspace ? {workspaceId: workspace.params.id} : 'summary'}>
              <NotificationBridge authenticatedApi={authenticatedApi} />
              <BrowserPushBridge />
              <NativeAppBridge />
              <PageUpdateNotice />
              <AuthenticatedShell
                authenticatedApi={authenticatedApi}
                isWorkspaceEditor={isWorkspaceEditor}
              />
            </UnreadStateBridge>
          </Toasty>
        </TooltipProvider>
      </FeatureFlagsProvider>
    </AuthProvider>
  )
}

/** Full-screen brand spinner — the Suspense fallback while lazy authed chrome loads, and the
 *  onboarding-status loading state. */
function ShellSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center flex-col gap-4 bg-kumo-base">
      <div className="w-8 h-8 border-2 border-kumo-brand border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

/**
 * Inner shell that checks onboarding status and either shows the wizard
 * or the normal app chrome. Lives inside AuthProvider so the wizard can
 * use useAuthenticatedApi().
 */
function AuthenticatedShell({
  authenticatedApi,
  isWorkspaceEditor,
}: {
  authenticatedApi: RpcStub<AuthenticatedApi>
  isWorkspaceEditor: boolean
}) {
  // null = still checking, true = needs onboarding, false = onboarding done
  const [onboardingNeeded, setOnboardingNeeded] = useState<boolean | null>(null)

  // First-view landing splash (WS-11): the Megabyte OS WebGL homepage shows once,
  // dismissed by "Enter the OS", skipped on return visits via localStorage. A
  // broken storage env defaults to skip (true) rather than looping the splash.
  const [enteredOS, setEnteredOS] = useState(() => {
    try {
      return localStorage.getItem('megabyteOS_entered') === '1'
    } catch {
      return true
    }
  })

  useEffect(() => {
    let cancelled = false
    authenticatedApi.isOnboardingCompleted().then((completed) => {
      if (!cancelled) setOnboardingNeeded(!completed)
    }).catch((err) => {
      logRpcFailure('Failed to check onboarding status:', err)
      // If the check fails, skip onboarding to avoid blocking the user
      if (!cancelled) setOnboardingNeeded(false)
    })
    return () => { cancelled = true }
  }, [authenticatedApi])

  // The landing splash is the FIRST thing a signed-in visitor sees — it renders
  // before the onboarding/app shell and dismisses (once) into the OS.
  if (!enteredOS) {
    return (
      <LandingHomepage
        onEnter={() => {
          try {
            localStorage.setItem('megabyteOS_entered', '1')
          } catch {
            /* storage unavailable — the shell still mounts; splash just recurs */
          }
          setEnteredOS(true)
        }}
      />
    )
  }

  // Still checking onboarding status
  if (onboardingNeeded === null) {
    return <ShellSpinner />
  }

  // Show onboarding wizard (lazy — loaded behind the Suspense fallback)
  if (onboardingNeeded) {
    return (
      <Suspense fallback={<ShellSpinner />}>
        <OnboardingWizard onComplete={() => setOnboardingNeeded(false)} />
      </Suspense>
    )
  }

  // Normal app shell. The workspace editor is rendered fullscreen (no chrome); everything else
  // gets the persistent left-rail AppShell. Connection loss is surfaced by a chip in whichever of
  // those two top bars is showing, never by a banner that reflows the page (see ReconnectingChip).
  const fullscreen = isWorkspaceEditor
  return (
    // NativeOsModeProvider wraps BOTH the ⌘K palette and the AppShell sidebar (different subtrees)
    // so the "Native Cloudflare OS only" toggle in the rail also filters the command palette.
    <NativeOsModeProvider>
      <Suspense fallback={<ShellSpinner />}>
        <AccountSelectionModal />
        {/* ⌘K is mounted here — OUTSIDE the fullscreen/AppShell split — so it works on every authed
            surface, including the fullscreen workspace editor (fire-86, WS-N3). */}
        <CommandPaletteHost />
        {fullscreen ? (
          <main>
            <Outlet />
          </main>
        ) : (
          <AppShell>
            <Outlet />
          </AppShell>
        )}
      </Suspense>
    </NativeOsModeProvider>
  )
}
