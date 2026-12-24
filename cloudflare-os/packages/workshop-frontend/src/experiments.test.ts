import { describe, expect, it } from 'vitest'
import {
  SAMPLE_EXPERIMENTS,
  STATUS_META,
  type Variant,
  controlOf,
  convRate,
  experimentStats,
  formatPct,
  lift,
  winningVariant,
} from './experiments'

/**
 * Experiments pure helpers — the derived A/B logic behind the /experiments demo surface. Extracted +
 * unit-tested per the "pure-logic unit test beats mutable-account verify" lesson: conversion rate,
 * lift, winner selection, and stats are deterministic + provable here; the live surface is covered by
 * verify-experiments against prod.
 */

const v = (name: string, isControl: boolean, visitors: number, conversions: number): Variant => ({ name, isControl, visitors, conversions })

describe('convRate', () => {
  it('is conversions / visitors', () => {
    expect(convRate(v('a', true, 200, 50))).toBe(0.25)
  })
  it('is 0 for zero visitors', () => {
    expect(convRate(v('a', true, 0, 0))).toBe(0)
  })
})

describe('lift', () => {
  it('is the relative lift of a variant over control', () => {
    // control 10%, variant 12% → +20%
    expect(lift(v('b', false, 1000, 120), v('a', true, 1000, 100))).toBeCloseTo(0.2, 5)
  })
  it('is negative when the variant is worse', () => {
    expect(lift(v('b', false, 1000, 80), v('a', true, 1000, 100))).toBeCloseTo(-0.2, 5)
  })
  it('is 0 when the control never converts', () => {
    expect(lift(v('b', false, 100, 10), v('a', true, 100, 0))).toBe(0)
  })
})

describe('winningVariant', () => {
  it('picks the best-converting NON-control variant', () => {
    const exp = SAMPLE_EXPERIMENTS[1] // pricing CTA: A control, B 203/2080, C 171/2060
    expect(winningVariant(exp)?.name).toContain('Solid black')
  })
  it('returns undefined when there are no challengers', () => {
    expect(winningVariant({ id: 'x', name: 'x', goal: 'g', status: 'running', startedDays: 1, variants: [v('a', true, 10, 1)] })).toBeUndefined()
  })
})

describe('controlOf', () => {
  it('finds the control variant', () => {
    expect(controlOf(SAMPLE_EXPERIMENTS[0])?.isControl).toBe(true)
  })
})

describe('experimentStats', () => {
  it('counts running + winners over the sample (1 winner, 1 running)', () => {
    const s = experimentStats(SAMPLE_EXPERIMENTS)
    expect(s.total).toBe(3)
    expect(s.running).toBe(1)
    expect(s.winners).toBe(1)
  })
})

describe('formatPct', () => {
  it('formats a fraction as a percent with one decimal', () => {
    expect(formatPct(0.25)).toBe('25.0%')
  })
  it('adds a + sign for positive values when asked', () => {
    expect(formatPct(0.182, true)).toBe('+18.2%')
    expect(formatPct(-0.05, true)).toBe('-5.0%')
  })
})

describe('metadata', () => {
  it('every status has a label + a bg-kumo dot', () => {
    for (const m of Object.values(STATUS_META)) {
      expect(m.label).toBeTruthy()
      expect(m.dot).toMatch(/^bg-kumo-/)
    }
  })
})
