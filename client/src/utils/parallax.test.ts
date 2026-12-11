import { describe, test, expect, beforeEach } from 'vitest'
import { getStoredParallax, isParallaxEnabled, saveStoredParallax } from './parallax'

beforeEach(() => {
  localStorage.clear()
})

describe('parallax preference helpers', () => {
  test('uses stored preference when set, otherwise falls back to !reducedMotion', () => {
    expect(isParallaxEnabled(false, null)).toBe(true)
    expect(isParallaxEnabled(true, null)).toBe(false)
    expect(isParallaxEnabled(false, false)).toBe(false)
    expect(isParallaxEnabled(true, true)).toBe(true)
  })

  test('persists parallax setting in localStorage', () => {
    expect(getStoredParallax()).toBeNull()
    saveStoredParallax(false)
    expect(getStoredParallax()).toBe(false)
    expect(isParallaxEnabled(false)).toBe(false)
    saveStoredParallax(true)
    expect(getStoredParallax()).toBe(true)
    expect(isParallaxEnabled(true)).toBe(true)
  })
})
