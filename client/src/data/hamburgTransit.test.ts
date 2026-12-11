import { describe, test, expect } from 'vitest'
import {
  AVATARS,
  HAMBURG_STATIONS,
  getPlayerSlot,
  getScoreVerdict,
  getStation,
  normalizeAvatar,
} from './hamburgTransit'

describe('hamburgTransit domain helpers', () => {
  test('provides distinct avatars and normalizes invalid ids to dealer', () => {
    expect(AVATARS).toHaveLength(11)
    expect(new Set(AVATARS.map((a) => a.id)).size).toBe(AVATARS.length)
    expect(normalizeAvatar('spinner')).toBe('spinner')
    expect(normalizeAvatar('parkandride')).toBe('parkandride')
    expect(normalizeAvatar('frozen')).toBe('frozen')
    expect(normalizeAvatar('escooter')).toBe('escooter')
    expect(normalizeAvatar('taptoni')).toBe('taptoni')
    expect(normalizeAvatar('schwarzfahrer')).toBe('schwarzfahrer')
    expect(normalizeAvatar('sam')).toBe('sam')
    expect(normalizeAvatar('nope')).toBe('dealer')
    expect(normalizeAvatar(undefined)).toBe('dealer')
  })

  test('wraps station index cleanly across all Hamburg stations', () => {
    expect(getStation(0).name).toBe('Landungsbrücken')
    expect(getStation(HAMBURG_STATIONS.length).id).toBe(HAMBURG_STATIONS[0].id)
    expect(getStation(-1).id).toBe(HAMBURG_STATIONS[HAMBURG_STATIONS.length - 1].id)
  })

  test('assigns 10 unique non-overlapping slots for a full wagon', () => {
    const slots = Array.from({ length: 10 }, (_, i) => getPlayerSlot(i, 10))
    const coords = new Set(slots.map((s) => `${s.left}:${s.top}`))
    expect(coords.size).toBe(10)
  })

  test('picks contextual witty verdicts for consensus, spread, and coffee breaks', () => {
    expect(getScoreVerdict('5.0', [5, 5, 5])).toMatch(/einig/)
    expect(getScoreVerdict('11.0', [1, 21])).toMatch(/Streuung/)
    expect(getScoreVerdict(null, ['?', '☕'])).toMatch(/Franzbrötchen/)
  })
})
