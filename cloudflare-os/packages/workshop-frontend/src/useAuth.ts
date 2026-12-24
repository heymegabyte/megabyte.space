import { useState, useEffect, useRef } from 'react'
import { RpcStub } from 'capnweb'
import { PublicApi, AuthenticatedApi } from '@gadgets/workshop-shared/api'
import { setReportedUserId } from './errorReporting'
import { nativeApp } from './features/native-app/nativeApp'
import { NativeConnectSession } from './features/native-app/connectSession'
import { browserPushSupport, disableBrowserPush } from './features/notifications/browserPush'
import { forgetModelSelection } from './modelSelection'
import { disconnectNativeNotificationEnrollment } from './features/notifications/nativeNotificationEnrollment'

const CF_ACCESS_MODE = import.meta.env.VITE_CF_ACCESS_MODE === 'true'

interface AuthState {
  token: string | null
  authenticatedApi: RpcStub<AuthenticatedApi> | null
  isLoading: boolean
  error: string | null
}

export { CF_ACCESS_MODE }

/**
 * BA-4b: is there a Better Auth session on this origin? The OS is served without the Cloudflare
 * Access edge gate (BA-5), so the browser no longer injects an Access JWT — a signed-in human is
 * recognised by their Better Auth cookie instead. We ask the auth rail (same-origin
 * `/api/auth/get-session`, forwarded by the OS router to the megabyte-auth worker) whether this
 * request carries a session. Returns true only for a real user; any error / anonymous ⇒ false, so
 * an anonymous visitor NEVER fires an authed RPC (no "Not authenticated"/handshake console errors)
 * and instead gets the preview shell. The capnweb `authenticateFromCfAccess()` the frontend calls
 * when this is true succeeds because the backend resolves the same BA cookie into its identity.
 */
async function hasBetterAuthSession(): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/get-session', {
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })
    if (!res.ok) return false
    const data = (await res.json().catch(() => null)) as { user?: { email?: string } } | null
    return !!data?.user?.email
  } catch {
    return false
  }
}

export function useAuth(publicApi: RpcStub<PublicApi>) {
  const [nativeConnectSession] = useState(() => new NativeConnectSession())
  const [authState, setAuthState] = useState<AuthState>({
    token: null,
    authenticatedApi: null,
    isLoading: true,
    error: null
  })

  // Track current authenticated API stub for cleanup on unmount.
  // State closures go stale in cleanup functions, so we use a ref.
  const authenticatedApiRef = useRef<RpcStub<AuthenticatedApi> | null>(null)
  authenticatedApiRef.current = authState.authenticatedApi

  /**
   * Names the signed-in user on error reports, for as long as this stub is the current one.
   *
   * Keyed on the stub rather than called from each authenticate path, so it covers however the
   * session was established — stored token, inline login, or CF Access. This is why the claim lives
   * in the hook and not in `AuthProvider`: the public blueprint page renders outside that provider
   * and logs in inline, so reports from the rest of its session would otherwise name nobody.
   *
   * `whoami` is pipelined rather than awaited, so its answer can outlive the session that asked.
   * The cleanup drops it when the stub is replaced or cleared, which is what stops a logout or a
   * newer login from being overwritten by the previous user. Disposal would not be enough on its
   * own: capnweb does not guarantee that disposing a stub rejects calls already in flight.
   *
   * Nothing is cleared here. Cleanup also runs on unmount, and two instances of this hook can be
   * mounted at once — the blueprint page runs its own inside the root's — so an inner one going
   * away must not blank an identity the outer still holds. `logout` is the only thing that clears.
   */
  useEffect(() => {
    const authenticatedApi = authState.authenticatedApi
    if (!authenticatedApi) return
    let cancelled = false
    const identity = authenticatedApi.whoami()
    const untrack = nativeConnectSession.track(authenticatedApi, identity)
    identity.then((info) => {
      // Only a real user account names a person: for a gadget author `id` is its owner's id.
      if (!cancelled && info.type === 'user') setReportedUserId(info.id)
    }).catch(() => {})
    return () => { cancelled = true; untrack() }
  }, [authState.authenticatedApi, nativeConnectSession])

  useEffect(() => {
    if (CF_ACCESS_MODE) {
      // BA-4b (anonymous preview + auth-on-action): only authenticate when a session is actually
      // present. Probe the Better Auth rail first; a signed-in human (or, transitionally, an Access
      // JWT that the backend sees — its session endpoint still answers for allowlisted operators)
      // gets authenticated into the full OS, while an anonymous visitor settles to isLoading:false
      // with no authenticatedApi — the preview shell, with ZERO authed RPC and no console errors.
      // (Previously this called authenticateFromCfAccess() unconditionally, which threw
      // "Not authenticated with Access" + failed the capnweb handshake for every anonymous load.)
      let cancelled = false
      hasBetterAuthSession().then((signedIn) => {
        if (cancelled) return
        if (signedIn) {
          authenticateWithCfAccess()
        } else {
          setAuthState(prev => ({ ...prev, isLoading: false }))
        }
      })
      return () => {
        cancelled = true
        authenticatedApiRef.current?.[Symbol.dispose]()
      }
    } else {
      const storedToken = localStorage.getItem('authToken')
      if (storedToken) {
        authenticateWithToken(storedToken)
      } else {
        setAuthState(prev => ({ ...prev, isLoading: false }))
      }
    }
    return () => {
      // The authenticateWithXxx functions also dispose the old stub via their setAuthState
      // updater, so this may double-dispose on reconnect. That's fine — dispose is idempotent.
      authenticatedApiRef.current?.[Symbol.dispose]()
    }
  }, [publicApi])

  const authenticateWithCfAccess = () => {
    setAuthState(prev => {
      if (prev.authenticatedApi) {
        prev.authenticatedApi[Symbol.dispose]()
      }
      return { ...prev, authenticatedApi: null, isLoading: true, error: null }
    })

    // Use promise pipelining - no need to await. The CF Access JWT is already attached
    // to the request by the browser (injected by the Access service worker/cookie), so
    // the server validates it and returns an authenticated stub immediately.
    const authenticatedApi = publicApi.authenticateFromCfAccess()
    setAuthState({
      token: null,
      authenticatedApi,
      isLoading: false,
      error: null
    })
  }

  const authenticateWithToken = (token: string) => {
    setAuthState(prev => {
      // Dispose the previous authenticated API stub if it exists
      if (prev.authenticatedApi) {
        prev.authenticatedApi[Symbol.dispose]()
      }
      return {
        ...prev,
        authenticatedApi: null, // Clear the disposed stub
        isLoading: true,
        error: null
      }
    })

    // Use promise pipelining - we can use the returned promise as a stub immediately
    // without awaiting. Authentication errors will be handled when the stub is actually used.
    const authenticatedApi = publicApi.authenticate(token)
    setAuthState({
      token,
      authenticatedApi,
      isLoading: false,
      error: null
    })
  }

  const login = (token: string) => {
    authenticateWithToken(token)
  }

  const logout = () => {
    try {
      disconnectNativeNotificationEnrollment()
      nativeApp()?.sessionEnded?.()
    } catch (error) {
      console.error('Failed to disconnect native notifications:', error)
    }
    setReportedUserId(undefined)
    // On a shared computer, signing out is how the user stops this browser showing their chats.
    const releasePush = browserPushSupport() === 'supported'
      ? disableBrowserPush().catch(error =>
          console.error('Failed to stop browser notifications:', error))
      : Promise.resolve()

    setAuthState(prev => {
      prev.authenticatedApi?.[Symbol.dispose]()
      return {
        token: null,
        authenticatedApi: null,
        isLoading: false,
        error: null
      }
    })
    localStorage.removeItem('authToken')
    forgetModelSelection()

    // Public-front-door (BA-5): Cloudflare Access is no longer in the human path, so the old
    // /cdn-cgi/access/logout redirect was stale — it landed on an Access page that no longer gates
    // anything. End the Better Auth session server-side, then land on the public homepage (/).
    if (CF_ACCESS_MODE) {
      void releasePush
        .then(() => fetch('/api/auth/sign-out', { method: 'POST', credentials: 'include' }).catch(() => {}))
        .finally(() => window.location.assign('/'))
      return
    }
  }

  return {
    ...authState,
    login,
    logout,
    isAuthenticated: !!authState.authenticatedApi,
    // BA-4b: settled with no session — render the anonymous preview shell (not a spinner, not a
    // login wall). True only once the auth probe has resolved to "no session" and nothing errored.
    isAnonymous: !authState.isLoading && !authState.authenticatedApi && !authState.error
  }
}
