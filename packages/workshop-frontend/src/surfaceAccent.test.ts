import { describe, expect, it } from 'vitest'
import { accentBorder, type RowAccent } from './surfaceAccent'

describe('accentBorder', () => {
  it('maps each accent level to its left-border class', () => {
    expect(accentBorder('danger')).toBe('border-l-kumo-danger')
    expect(accentBorder('warning')).toBe('border-l-kumo-warning')
    expect(accentBorder('muted')).toBe('border-l-kumo-inactive')
    expect(accentBorder('none')).toBe('border-l-transparent')
  })

  it('every attention level is a colored border-l-kumo token; only "none" is transparent', () => {
    for (const a of ['danger', 'warning', 'muted'] as RowAccent[]) {
      expect(accentBorder(a)).toMatch(/^border-l-kumo-/)
    }
    expect(accentBorder('none')).toBe('border-l-transparent')
  })

  it('is total — always returns a border-l-* class (pair with border-l-2, no layout shift)', () => {
    for (const a of ['none', 'muted', 'warning', 'danger'] as RowAccent[]) {
      expect(accentBorder(a)).toMatch(/^border-l-/)
    }
  })
})
