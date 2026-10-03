import { useEffect, useState, type FormEvent } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Input, Button, Banner, Loader } from '@cloudflare/kumo'
import { Hexagon, GithubLogo, GoogleLogo } from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'

export const Route = createFileRoute('/signin')({
  component: SignInRoute,
})

// A standalone Better Auth sign-in surface for the OS, ADDITIVE to the existing
// auth paths (LoginPage / useAuth / the /signup route are untouched). It talks to
// the Better Auth rail directly over same-origin relative `/api/auth/*`, which the
// OS router forwards to the megabyte-auth worker — so it works on os.megabyte.space
// today and on the apex (megabyte.space) after WS-11. Ported from
// packages/home/src/Login.tsx; black/cyan brand comes free from the Kumo dark-mode
// token remap in styles.css (WS-1).

type Mode = 'signin' | 'signup'
type State = 'idle' | 'loading' | 'error' | 'done' | 'sending' | 'sent'

/** POST same-origin JSON to a Better Auth endpoint; never throws on HTTP status. */
async function postAuth(path: string, body: Record<string, unknown>): Promise<Response> {
  return fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function SignInRoute() {
  const [mode, setMode] = useState<Mode>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [state, setState] = useState<State>('idle')
  const [error, setError] = useState('')
  // null = checking, false = anonymous, { email } = already signed in → skip the form.
  const [session, setSession] = useState<{ email: string } | null | false>(null)
  // Which social provider is mid-redirect, so only that button shows a spinner.
  const [social, setSocial] = useState<'github' | 'google' | null>(null)

  useDocumentTitle('Sign in')

  // Detect an existing Better Auth session so a signed-in visitor isn't shown a form.
  useEffect(() => {
    let cancelled = false
    fetch('/api/auth/get-session', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { user?: { email?: string } } | null) => {
        if (!cancelled) setSession(d?.user?.email ? { email: d.user.email } : false)
      })
      .catch(() => {
        if (!cancelled) setSession(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function signOut() {
    await postAuth('/api/auth/sign-out', {}).catch(() => {})
    setSession(false)
    setState('idle')
  }

  async function startSocial(provider: 'github' | 'google') {
    setSocial(provider)
    setError('')
    try {
      const res = await postAuth('/api/auth/sign-in/social', {
        provider,
        callbackURL: window.location.origin,
      })
      const data = (await res.json().catch(() => ({}))) as { url?: string; message?: string }
      if (!res.ok || !data.url) {
        setSocial(null)
        setState('error')
        setError(data.message || `Couldn't start ${provider === 'github' ? 'GitHub' : 'Google'} sign-in — please try again.`)
        return
      }
      // Hand off to the provider's OAuth authorize URL.
      window.location.href = data.url
    } catch {
      setSocial(null)
      setState('error')
      setError('Network hiccup — please try again.')
    }
  }

  async function sendLink() {
    if (!email) {
      setState('error')
      setError("Enter your email first, then I'll send a link.")
      return
    }
    setState('sending')
    setError('')
    try {
      const res = await postAuth('/api/auth/sign-in/magic-link', { email, callbackURL: window.location.origin })
      if (!res.ok) {
        setState('error')
        setError("Couldn't send the link just now — please try again.")
        return
      }
      setState('sent')
    } catch {
      setState('error')
      setError('Network hiccup — please try again.')
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setState('loading')
    setError('')
    const path = mode === 'signin' ? '/api/auth/sign-in/email' : '/api/auth/sign-up/email'
    const payload = mode === 'signin' ? { email, password } : { name, email, password }
    try {
      const res = await postAuth(path, payload)
      const data = (await res.json().catch(() => ({}))) as {
        token?: string
        message?: string
        error?: { message?: string }
      }
      if (!res.ok || !data.token) {
        setState('error')
        setError(
          data.message ||
            data.error?.message ||
            (mode === 'signin' ? "That email or password didn't match." : "We couldn't create that account."),
        )
        return
      }
      setState('done')
    } catch {
      setState('error')
      setError('Network hiccup — please try again.')
    }
  }

  const swap = (m: Mode) => {
    setMode(m)
    setState('idle')
    setError('')
  }

  const busy = state === 'loading' || state === 'sending' || social !== null

  return (
    <div className="signin-cyan min-h-screen flex items-center justify-center bg-kumo-base px-4 relative overflow-hidden">
      {/* Dot grid — fades top→bottom. Matches LoginPage's backdrop (static; no motion). */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, var(--color-kumo-line) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 70%)',
          WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 70%)',
        }}
      />

      <div className="w-full max-w-sm relative">
        {/* Brand mark */}
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-kumo-brand mb-3">
            <Hexagon size={20} className="text-kumo-inverse" weight="bold" />
          </div>
          <h1 className="text-xl font-semibold text-kumo-default">
            Megabyte <span className="text-kumo-brand">OS</span>
          </h1>
          <p className="text-sm text-kumo-subtle mt-1">
            {session
              ? 'You already have a session'
              : mode === 'signin'
                ? 'Sign in to your workspace'
                : 'Create your account'}
          </p>
        </div>

        {session === null ? (
          <div className="flex flex-col items-center gap-3 py-6" role="status" aria-live="polite">
            <Loader size="lg" />
            <p className="text-sm text-kumo-subtle">Checking your session…</p>
          </div>
        ) : session ? (
          <div className="text-center" data-testid="auth-already">
            <p className="text-sm text-kumo-subtle">
              You&apos;re signed in as <span className="text-kumo-default font-medium">{session.email}</span>.
            </p>
            <a href="/" className="block mt-6">
              <Button variant="primary" className="w-full justify-center press">
                Continue to the OS
              </Button>
            </a>
            <p className="mt-5 text-sm text-kumo-subtle">
              Not you?{' '}
              <button
                type="button"
                className="text-kumo-brand hover:underline font-medium"
                onClick={signOut}
              >
                Sign out
              </button>
            </p>
          </div>
        ) : state === 'done' || state === 'sent' ? (
          <div className="text-center" data-testid={state === 'done' ? 'auth-success' : 'auth-sent'}>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-kumo-brand/15 text-kumo-brand">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                {state === 'done' ? (
                  <path d="M4 12l5 5L20 6" />
                ) : (
                  <>
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="M4 7l8 5 8-5" />
                  </>
                )}
              </svg>
            </div>
            <h2 className="mt-5 text-lg font-semibold text-kumo-default">
              {state === 'done' ? "You're in." : 'Check your inbox.'}
            </h2>
            <p className="mt-2 text-sm text-kumo-subtle">
              {state === 'done'
                ? `Signed in as ${email}.`
                : `We sent a one-time sign-in link to ${email}. Open it on this device to continue.`}
            </p>
            {state === 'done' && (
              <a href="/" className="block mt-6">
                <Button variant="primary" className="w-full justify-center press">
                  Continue to the OS
                </Button>
              </a>
            )}
          </div>
        ) : (
          <>
            {/* Social sign-in — prominent, above the form. */}
            <div className="space-y-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => startSocial('github')}
                loading={social === 'github'}
                disabled={busy}
                data-testid="auth-github"
                className="w-full justify-center press"
              >
                <GithubLogo size={18} weight="bold" className="mr-1" aria-hidden />
                Continue with GitHub
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => startSocial('google')}
                loading={social === 'google'}
                disabled={busy}
                data-testid="auth-google"
                className="w-full justify-center press"
              >
                <GoogleLogo size={18} weight="bold" className="mr-1" aria-hidden />
                Continue with Google
              </Button>
            </div>

            <div className="flex items-center gap-3 my-5">
              <div className="h-px flex-1 bg-kumo-line" />
              <span className="text-xs text-kumo-subtle uppercase tracking-wider">or</span>
              <div className="h-px flex-1 bg-kumo-line" />
            </div>

            {/* Email + password (sign-in / sign-up toggle). */}
            <form onSubmit={submit} className="space-y-4" noValidate>
              {mode === 'signup' && (
                <Input
                  label="Name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  disabled={busy}
                  placeholder="Ada Lovelace"
                />
              )}
              <Input
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                disabled={busy}
                placeholder="you@example.com"
              />
              <Input
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                disabled={busy}
                minLength={8}
                placeholder="••••••••"
              />

              {state === 'error' && <Banner variant="error" title={error} />}

              <Button
                type="submit"
                variant="primary"
                loading={state === 'loading'}
                disabled={busy || !email || !password}
                data-testid="auth-submit"
                className="w-full justify-center press"
              >
                {mode === 'signin' ? 'Sign in' : 'Create account'}
              </Button>
            </form>

            {mode === 'signin' && (
              <button
                type="button"
                onClick={sendLink}
                disabled={busy}
                data-testid="auth-magiclink"
                className="mt-4 w-full text-center text-sm text-kumo-brand hover:underline disabled:opacity-60 disabled:no-underline"
              >
                {state === 'sending' ? 'Sending…' : 'Email me a sign-in link instead'}
              </button>
            )}

            <p className="mt-6 text-center text-sm text-kumo-subtle">
              {mode === 'signin' ? (
                <>
                  New to Megabyte OS?{' '}
                  <button
                    type="button"
                    className="text-kumo-brand hover:underline font-medium"
                    onClick={() => swap('signup')}
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have one?{' '}
                  <button
                    type="button"
                    className="text-kumo-brand hover:underline font-medium"
                    onClick={() => swap('signin')}
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
