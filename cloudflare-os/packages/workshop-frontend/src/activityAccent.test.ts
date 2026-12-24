import { describe, expect, it } from 'vitest'
import { activityAccent, type EntryState } from './activityAccent'
import { accentBorder } from './surfaceAccent'

describe('activityAccent', () => {
  it('flags the attention states and quiets the resolved ones', () => {
    // The negative outcome and the needs-your-sign-off row get a border; resolved states stay quiet.
    expect(activityAccent('rejected')).toBe('danger')
    expect(activityAccent('pending')).toBe('warning')
    expect(activityAccent('observed')).toBe('muted')
    expect(activityAccent('approved')).toBe('none')
    expect(activityAccent('enabled')).toBe('none')
  })

  it('is total over every EntryState and only ever yields a known accent', () => {
    const states: EntryState[] = ['pending', 'approved', 'rejected', 'observed', 'enabled']
    for (const state of states) {
      expect(['none', 'muted', 'warning', 'danger']).toContain(activityAccent(state))
    }
  })

  it('composes with accentBorder into a left-border class (never colored text)', () => {
    // The visible class on a rejected row — graphical only, AA in both themes.
    expect(accentBorder(activityAccent('rejected'))).toBe('border-l-kumo-danger')
    expect(accentBorder(activityAccent('pending'))).toBe('border-l-kumo-warning')
    expect(accentBorder(activityAccent('approved'))).toBe('border-l-transparent')
  })
})
