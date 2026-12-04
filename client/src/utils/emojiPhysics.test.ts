import { describe, test, expect } from 'vitest'
import { createImpactSparks, createProjectile, stepProjectile, stepSparks } from './emojiPhysics'

const fixedRng = () => 0.5
const bounds = { width: 1000, height: 700 }

describe('emojiPhysics', () => {
  test('flies along a rising parabolic arc and hits the target precisely', () => {
    const start = { x: 200, y: 300 }
    const target = { x: 700, y: 300 }
    const p = createProjectile('p1', '🍅', 'bob', start, target, bounds, fixedRng)

    let minY = start.y
    let impacted = false
    let impactPoint = { x: 0, y: 0 }

    for (let i = 0; i < 120; i++) {
      const res = stepProjectile(p, 1 / 60, bounds, fixedRng)
      if (p.phase === 'flying') {
        minY = Math.min(minY, p.y)
      }
      if (res.impacted) {
        impacted = true
        impactPoint = res.impactPoint!
        break
      }
    }

    expect(impacted).toBe(true)
    expect(minY).toBeLessThan(start.y - 50) // arcs noticeably upward above start/target
    expect(Math.abs(impactPoint.x - target.x)).toBeLessThanOrEqual(12)
    expect(Math.abs(impactPoint.y - target.y)).toBeLessThanOrEqual(10)
    expect(p.phase).toBe('tumbling')
  })

  test('vertical throws still curve laterally for a natural lob', () => {
    const p = createProjectile(
      'p2',
      '🚀',
      'bob',
      { x: 500, y: 180 },
      { x: 500, y: 480 },
      bounds,
      () => 0.2,
    )
    expect(Math.abs(p.curveOffset)).toBeGreaterThan(30)

    let maxHorizontalDeviation = 0
    for (let i = 0; i < 60 && p.phase === 'flying'; i++) {
      stepProjectile(p, 1 / 60, bounds, fixedRng)
      maxHorizontalDeviation = Math.max(maxHorizontalDeviation, Math.abs(p.x - 500))
    }
    expect(maxHorizontalDeviation).toBeGreaterThan(30)
  })

  test('tumbles downward after impact, bounces on the floor, then fades out and completes', () => {
    const p = createProjectile(
      'p3',
      '🎉',
      'bob',
      { x: 200, y: 260 },
      { x: 650, y: 260 },
      bounds,
      fixedRng,
    )

    let sawTumbling = false
    let sawBounced = false
    let sawFading = false
    let maxY = 0
    const startRotation = p.rotation

    for (let i = 0; i < 360 && !p.done; i++) {
      stepProjectile(p, 1 / 60, bounds, fixedRng)
      if (p.phase === 'tumbling') {
        sawTumbling = true
        maxY = Math.max(maxY, p.y)
        if (p.bounces > 0) sawBounced = true
        if (p.opacity < 1 && p.opacity > 0) sawFading = true
      }
    }

    expect(sawTumbling).toBe(true)
    expect(sawBounced).toBe(true)
    expect(sawFading).toBe(true)
    expect(maxY).toBeGreaterThan(260 + 80) // tumbled downward below target
    expect(Math.abs(p.rotation - startRotation)).toBeGreaterThan(180)
    expect(p.opacity).toBe(0)
    expect(p.done).toBe(true)
  })

  test('impact sparks expand and expire cleanly', () => {
    let sparks = createImpactSparks('p1', { x: 400, y: 300 }, fixedRng)
    expect(sparks.length).toBeGreaterThan(0)

    for (let i = 0; i < 40; i++) {
      sparks = stepSparks(sparks, 1 / 60)
    }
    expect(sparks).toHaveLength(0)
  })
})
