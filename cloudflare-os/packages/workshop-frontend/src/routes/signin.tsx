import { useEffect } from 'react'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/signin')({ component: LegacySignInRedirect })

/** Compatibility route only; the router also emits a permanent redirect before the SPA loads. */
function LegacySignInRedirect() {
  useEffect(() => { window.location.replace('/login') }, [])
  return null
}
