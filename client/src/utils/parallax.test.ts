import { describe, test, expect } from 'vitest'
import { getParallaxSearch, isParallaxEnabled, parseParallaxParam } from './parallax'

describe('parallax URL parameter helpers', () => {
  test('parses explicit off values', () => {
    for (const value of ['0', 'false', 'off', 'no', 'OFF', ' False ']) {
      expect(parseParallaxParam(`?parallax=${encodeURIComponent(value)}`)).toBe(false)
      expect(isParallaxEnabled(`?parallax=${encodeURIComponent(value)}`, false)).toBe(false)
      expect(isParallaxEnabled(`?parallax=${encodeURIComponent(value)}`, true)).toBe(false)
    }
  })

  test('parses explicit on values', () => {
    for (const value of ['1', 'true', 'on', 'yes', 'ON', ' True ']) {
      expect(parseParallaxParam(`?parallax=${encodeURIComponent(value)}`)).toBe(true)
      expect(isParallaxEnabled(`?parallax=${encodeURIComponent(value)}`, false)).toBe(true)
      expect(isParallaxEnabled(`?parallax=${encodeURIComponent(value)}`, true)).toBe(true)
    }
  })

  test('falls back to !reducedMotion when omitted or unknown', () => {
    expect(parseParallaxParam('')).toBeNull()
    expect(parseParallaxParam('?parallax=maybe')).toBeNull()
    expect(isParallaxEnabled('', false)).toBe(true)
    expect(isParallaxEnabled('', true)).toBe(false)
    expect(isParallaxEnabled('?parallax=maybe', false)).toBe(true)
    expect(isParallaxEnabled('?parallax=maybe', true)).toBe(false)
  })

  test('preserves only the parallax parameter when building navigation search', () => {
    expect(getParallaxSearch('')).toBe('')
    expect(getParallaxSearch('?foo=bar')).toBe('')
    expect(getParallaxSearch('?foo=bar&parallax=0&baz=1')).toBe('?parallax=0')
    expect(getParallaxSearch('?parallax=off')).toBe('?parallax=off')
  })
})
