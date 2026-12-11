import { describe, test, expect, beforeEach } from 'vitest'
import {
  getParallaxSearch,
  getStoredParallax,
  isParallaxEnabled,
  parseParallaxParam,
  saveStoredParallax,
} from './parallax'

beforeEach(() => {
  localStorage.clear()
})

describe('parallax URL parameter & storage helpers', () => {
  test('parses explicit off values', () => {
    for (const value of ['0', 'false', 'off', 'no', 'OFF', ' False ']) {
      expect(parseParallaxParam(`?parallax=${encodeURIComponent(value)}`)).toBe(false)
      expect(isParallaxEnabled(`?parallax=${encodeURIComponent(value)}`, false, true)).toBe(false)
      expect(isParallaxEnabled(`?parallax=${encodeURIComponent(value)}`, true, true)).toBe(false)
    }
  })

  test('parses explicit on values', () => {
    for (const value of ['1', 'true', 'on', 'yes', 'ON', ' True ']) {
      expect(parseParallaxParam(`?parallax=${encodeURIComponent(value)}`)).toBe(true)
      expect(isParallaxEnabled(`?parallax=${encodeURIComponent(value)}`, false, false)).toBe(true)
      expect(isParallaxEnabled(`?parallax=${encodeURIComponent(value)}`, true, false)).toBe(true)
    }
  })

  test('uses stored preference when URL param is omitted, then falls back to !reducedMotion', () => {
    expect(parseParallaxParam('')).toBeNull()
    expect(parseParallaxParam('?parallax=maybe')).toBeNull()
    expect(isParallaxEnabled('', false, false)).toBe(false)
    expect(isParallaxEnabled('', true, true)).toBe(true)
    expect(isParallaxEnabled('', false, null)).toBe(true)
    expect(isParallaxEnabled('', true, null)).toBe(false)
    expect(isParallaxEnabled('?parallax=maybe', false, null)).toBe(true)
  })

  test('persists parallax setting in localStorage', () => {
    expect(getStoredParallax()).toBeNull()
    saveStoredParallax(false)
    expect(getStoredParallax()).toBe(false)
    saveStoredParallax(true)
    expect(getStoredParallax()).toBe(true)
  })

  test('preserves only the parallax parameter when building navigation search', () => {
    expect(getParallaxSearch('')).toBe('')
    expect(getParallaxSearch('?foo=bar')).toBe('')
    expect(getParallaxSearch('?foo=bar&parallax=0&baz=1')).toBe('?parallax=0')
    expect(getParallaxSearch('?parallax=off')).toBe('?parallax=off')
  })
})
