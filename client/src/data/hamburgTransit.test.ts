import { describe, test, expect } from 'vitest'
import {
  AVATARS,
  HAMBURG_STATIONS,
  getDeckDefinition,
  getPlayerSlot,
  getScoreVerdict,
  getStation,
  normalizeAvatar,
  normalizeDeck,
  parseCustomMetricValues,
} from './hamburgTransit'

describe('hamburgTransit domain helpers', () => {
  test('provides distinct avatars and normalizes invalid ids to dealer', () => {
    expect(AVATARS).toHaveLength(12)
    expect(new Set(AVATARS.map((a) => a.id)).size).toBe(AVATARS.length)
    expect(normalizeAvatar('spinner')).toBe('spinner')
    expect(normalizeAvatar('parkandride')).toBe('parkandride')
    expect(normalizeAvatar('frozen')).toBe('frozen')
    expect(normalizeAvatar('escooter')).toBe('escooter')
    expect(normalizeAvatar('taptoni')).toBe('taptoni')
    expect(normalizeAvatar('schwarzfahrer')).toBe('schwarzfahrer')
    expect(normalizeAvatar('sam')).toBe('sam')
    expect(normalizeAvatar('franzbroetchen')).toBe('franzbroetchen')
    expect(normalizeAvatar('nope')).toBe('dealer')
    expect(normalizeAvatar(undefined)).toBe('dealer')
  })

  test('wraps station index cleanly across all Hamburg stations', () => {
    expect(getStation(0).name).toBe('Landungsbrücken')
    expect(getStation(HAMBURG_STATIONS.length).id).toBe(HAMBURG_STATIONS[0].id)
    expect(getStation(-1).id).toBe(HAMBURG_STATIONS[HAMBURG_STATIONS.length - 1].id)
  })

  test('assigns 20 unique non-overlapping slots for a full wagon', () => {
    const slots = Array.from({ length: 20 }, (_, i) => getPlayerSlot(i, 20))
    const coords = new Set(slots.map((s) => `${s.left}:${s.top}`))
    expect(coords.size).toBe(20)
  })

  test('picks contextual witty verdicts for consensus, spread, and coffee breaks', () => {
    expect(getScoreVerdict('5.0', [5, 5, 5])).toMatch(/einig/)
    expect(getScoreVerdict('11.0', [1, 21])).toMatch(/Streuung/)
    expect(getScoreVerdict(null, ['?', '☕'])).toMatch(/Franzbrötchen/)
  })

  test('supports fibonacci and t-shirt decks with verdicts and fallback', () => {
    expect(normalizeDeck('tshirt')).toBe('tshirt')
    expect(normalizeDeck('nope')).toBe('fibonacci')
    expect(getDeckDefinition('tshirt').cards.map((c) => c.value)).toEqual([
      'S',
      'M',
      'L',
      'XL',
      '?',
      '☕',
    ])
    expect(getScoreVerdict('M', ['M', 'M'], 'tshirt')).toMatch(/einig/)
    expect(getScoreVerdict('M', ['S', 'XL'], 'tshirt')).toMatch(/Streuung/)
    expect(getScoreVerdict('L', ['M', 'L'], 'tshirt')).toMatch(/Großbereich \(L\)/)
    expect(getScoreVerdict(null, ['?', '☕'], 'tshirt')).toMatch(/Franzbrötchen/)
  })

  test('parses custom metric values and builds custom deck definitions', () => {
    expect(parseCustomMetricValues('1, 2, 4, 4, 8, ?')).toEqual([1, 2, 4, 8])
    expect(parseCustomMetricValues('Klein Mittel Groß')).toEqual(['Klein', 'Mittel', 'Groß'])

    const numDef = getDeckDefinition('custom', { name: 'Tage', values: [1, 2, 4, '?', '☕'] })
    expect(numDef.name).toBe('Tage')
    expect(numDef.isNumeric).toBe(true)
    expect(numDef.cards.map((c) => c.value)).toEqual([1, 2, 4, '?', '☕'])

    const textDef = getDeckDefinition('custom', {
      name: 'Aufwand',
      values: ['Klein', 'Mittel', 'Groß', '?', '☕'],
    })
    expect(textDef.isNumeric).toBe(false)
    expect(
      getScoreVerdict('Mittel', ['Mittel', 'Mittel'], 'custom', {
        name: 'Aufwand',
        values: ['Klein', 'Mittel', 'Groß', '?', '☕'],
      }),
    ).toMatch(/einig/)
  })
})
