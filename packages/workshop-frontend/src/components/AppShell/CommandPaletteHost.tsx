import { useEffect, useState } from 'react'
import CommandPalette from './CommandPalette'
import { OPEN_COMMAND_PALETTE_EVENT } from './commandPaletteBus'

/**
 * Owns the ⌘K / Ctrl+K command-palette open state plus the global keydown + custom-event listeners,
 * and renders the palette. Mounted ONCE at the app root (`__root.tsx`) — OUTSIDE the AppShell /
 * fullscreen-editor split — so ⌘K is a universal escape hatch available on EVERY authenticated
 * surface, including the fullscreen workspace editor (which `__root` renders without AppShell, and
 * which previously had no ⌘K and only its own Home link as an exit). The Raycast universal-command
 * principle applied to the one surface that lacked it. (fire-86, WS-N3.)
 *
 * Cheap to mount everywhere: `CommandPalette` fetches nothing until opened and renders `null` while
 * closed, so this adds zero DOM and zero RPCs on every page until ⌘K is actually pressed.
 */
export default function CommandPaletteHost() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    const onOpen = () => setOpen(true)
    document.addEventListener('keydown', onKey)
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpen)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpen)
    }
  }, [])

  return <CommandPalette open={open} onClose={() => setOpen(false)} />
}
