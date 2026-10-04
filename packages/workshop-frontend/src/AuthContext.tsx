import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { RpcStub } from 'capnweb'
import { AuthenticatedApi, AiChatAuthorInfo } from '@gadgets/workshop-shared/api'

interface AuthContextType {
  authenticatedApi: RpcStub<AuthenticatedApi>
  logout: () => void
  /** Current user info, fetched once on mount. Null while loading. */
  currentUser: AiChatAuthorInfo | null
  /** Whether the current user is a deployment admin. False while loading / for non-admins. */
  isAdmin: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

interface AuthProviderProps {
  children: ReactNode
  authenticatedApi: RpcStub<AuthenticatedApi>
  onLogout: () => void
}

export function AuthProvider({ children, authenticatedApi, onLogout }: AuthProviderProps) {
  const [currentUser, setCurrentUser] = useState<AiChatAuthorInfo | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    let cancelled = false
    authenticatedApi.whoami().then((info) => {
      if (!cancelled) setCurrentUser(info)
    }).catch(() => {})
    return () => { cancelled = true }
  }, [authenticatedApi])

  useEffect(() => {
    let cancelled = false
    authenticatedApi.amIAdmin().then((admin) => {
      if (!cancelled) setIsAdmin(admin)
    }).catch(() => {})
    return () => { cancelled = true }
  }, [authenticatedApi])

  return (
    <AuthContext.Provider value={{ authenticatedApi, logout: onLogout, currentUser, isAdmin }}>
      {children}
    </AuthContext.Provider>
  )
}

// Fail-soft fallback for transient out-of-provider renders (fire-90). A protected route component
// (gadgets/models/pulse/…) can render for a FRAME outside AuthProvider during the anonymous →
// /signin navigation (the root returns null + redirects while the router still has the old match in
// Outlet). Throwing there spammed console.error ("a bunch of errors"). Instead, return a fallback
// whose every method access yields a NEVER-SETTLING promise: the components' mount effects
// (whoami / listGadgets / … via `.then().catch()`) neither throw at hook-call nor log a rejected
// promise — they simply stay in their loading state until they unmount. The authenticated path
// always carries the real provider, so real resolution is completely unaffected. Per
// fail-fast-build-fail-soft (degrade gracefully in the running app, never crash a transient render).
const NEVER_SETTLES: Promise<never> = new Promise(() => {})
const FALLBACK_AUTH_CONTEXT: AuthContextType = {
  authenticatedApi: new Proxy({}, { get: () => () => NEVER_SETTLES }) as unknown as RpcStub<AuthenticatedApi>,
  logout: () => {},
  currentUser: null,
  isAdmin: false,
}

export function useAuthenticatedApi() {
  const context = useContext(AuthContext)
  if (!context) return FALLBACK_AUTH_CONTEXT
  return context
}

/** Returns the auth context when inside an AuthProvider, or null on public pages. */
export function useOptionalAuthenticatedApi(): AuthContextType | null {
  return useContext(AuthContext)
}
