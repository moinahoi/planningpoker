export interface Point {
  x: number
  y: number
}

export interface ViewportBounds {
  width: number
  height: number
}

export interface ImpactSpark {
  id: string
  x: number
  y: number
  vx: number
  vy: number
  age: number
  maxAge: number
  size: number
  opacity: number
}

export interface EmojiProjectile {
  id: string
  emoji: string
  targetPlayerId: string
  phase: 'flying' | 'tumbling'
  age: number
  // Ballistic flight parameters
  startX: number
  startY: number
  targetX: number
  targetY: number
  flightDuration: number
  flightGravity: number
  flightVx: number
  flightVy: number
  curveOffset: number
  // Live kinematic state
  x: number
  y: number
  vx: number
  vy: number
  rotation: number
  angularVel: number
  scaleX: number
  scaleY: number
  squash: number
  opacity: number
  // Tumble floor & lifecycle
  floorY: number
  tumbleAge: number
  bounces: number
  holdDuration: number
  fadeDuration: number
  done: boolean
}

const TUMBLE_GRAVITY = 1280 // px/s²
const FLOOR_RESTITUTION = 0.44
const FLOOR_FRICTION = 0.72
const WALL_PADDING = 24
const DEFAULT_HOLD_DURATION = 1.65 // seconds tumbling/resting before fading
const DEFAULT_FADE_DURATION = 0.65 // seconds fading out

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

export function createProjectile(
  id: string,
  emoji: string,
  targetPlayerId: string,
  start: Point,
  target: Point,
  bounds: ViewportBounds,
  rng: () => number = Math.random,
): EmojiProjectile {
  // Subtle organic jitter so rapid-fire throws don't overlap identically
  const startX = start.x + (rng() - 0.5) * 10
  const startY = start.y + (rng() - 0.5) * 10
  const targetX = target.x + (rng() - 0.5) * 20
  const targetY = target.y + (rng() - 0.5) * 16

  const dx = targetX - startX
  const dy = targetY - startY
  const dist = Math.hypot(dx, dy)

  const flightDuration = clamp(0.42 + dist / 1400, 0.45, 0.85)
  const arcLift = clamp(55 + dist * 0.16, 65, 155)

  // Guaranteed ballistic apex above both start and target
  const yApex = Math.min(startY, targetY) - arcLift
  const h1 = Math.max(12, startY - yApex)
  const h2 = Math.max(12, targetY - yApex)

  // Exact gravity & initial vertical velocity so y(0)=startY, apex=yApex, y(T)=targetY
  const sqrtSum = Math.sqrt(h1) + Math.sqrt(h2)
  const flightGravity = (2 * sqrtSum * sqrtSum) / (flightDuration * flightDuration)
  const flightVy = -Math.sqrt(2 * flightGravity * h1)
  const flightVx = dx / flightDuration

  // Give nearly vertical throws (e.g. 2-player top <-> bottom) a graceful lateral arc
  const curveOffset =
    Math.abs(dx) < 80 ? (rng() < 0.5 ? -1 : 1) * (42 + rng() * 34) : 0

  const spinDir = dx !== 0 ? Math.sign(dx) : curveOffset >= 0 ? 1 : -1
  const angularVel = spinDir * (380 + rng() * 240)

  // Virtual tumble floor beneath the target player, kept safely inside the visible viewport
  const maxFloorY = Math.max(targetY + 40, bounds.height - 32)
  const floorY = Math.min(maxFloorY, targetY + 95 + rng() * 55)

  return {
    id,
    emoji,
    targetPlayerId,
    phase: 'flying',
    age: 0,
    startX,
    startY,
    targetX,
    targetY,
    flightDuration,
    flightGravity,
    flightVx,
    flightVy,
    curveOffset,
    x: startX,
    y: startY,
    vx: flightVx,
    vy: flightVy,
    rotation: 0,
    angularVel,
    scaleX: 0.85,
    scaleY: 0.85,
    squash: 0,
    opacity: 1,
    floorY,
    tumbleAge: 0,
    bounces: 0,
    holdDuration: DEFAULT_HOLD_DURATION,
    fadeDuration: DEFAULT_FADE_DURATION,
    done: false,
  }
}

export function createImpactSparks(
  projectileId: string,
  origin: Point,
  rng: () => number = Math.random,
): ImpactSpark[] {
  const count = 6
  const sparks: ImpactSpark[] = []
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (rng() - 0.5) * 0.45
    const speed = 75 + rng() * 110
    sparks.push({
      id: `${projectileId}-spark-${i}`,
      x: origin.x,
      y: origin.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 35,
      age: 0,
      maxAge: 0.28 + rng() * 0.14,
      size: 5 + rng() * 4,
      opacity: 1,
    })
  }
  return sparks
}

export interface StepResult {
  impacted: boolean
  impactPoint?: Point
  impactDirection?: number
}

export function stepProjectile(
  p: EmojiProjectile,
  dtRaw: number,
  bounds: ViewportBounds,
  rng: () => number = Math.random,
): StepResult {
  if (p.done) return { impacted: false }

  const dt = Math.min(Math.max(dtRaw, 0), 0.05)
  p.age += dt

  if (p.phase === 'flying') {
    if (p.age < p.flightDuration) {
      const t = p.age
      const u = t / p.flightDuration
      p.x = p.startX + p.flightVx * t + p.curveOffset * 4 * u * (1 - u)
      p.y = p.startY + p.flightVy * t + 0.5 * p.flightGravity * t * t
      p.rotation += p.angularVel * dt
      // Subtle perspective lift near apex
      const depthScale = 0.88 + 0.36 * Math.sin(Math.PI * u)
      p.scaleX = depthScale
      p.scaleY = depthScale
      p.opacity = 1
      return { impacted: false }
    }

    // Impact! Transition into physical rebound and downward tumble
    const overshoot = p.age - p.flightDuration
    p.phase = 'tumbling'
    p.x = p.targetX
    p.y = p.targetY
    p.tumbleAge = 0

    // Derivative of lateral curve at u=1 is -4 * curveOffset / T
    const incomingVx = p.flightVx - (4 * p.curveOffset) / p.flightDuration
    let reboundVx = -incomingVx * 0.24 + (rng() - 0.5) * 170
    if (Math.abs(reboundVx) < 50) {
      reboundVx = (reboundVx >= 0 ? 1 : -1) * (55 + rng() * 55)
    }
    p.vx = clamp(reboundVx, -230, 230)
    p.vy = -(130 + rng() * 115) // pop slightly upward on hit before tumbling down
    p.angularVel = (p.vx >= 0 ? 1 : -1) * (460 + rng() * 380)
    p.squash = 0.32

    if (overshoot > 0) {
      stepTumble(p, overshoot, bounds)
    }

    return {
      impacted: true,
      impactPoint: { x: p.targetX, y: p.targetY },
      impactDirection: incomingVx >= 0 ? 1 : -1,
    }
  }

  stepTumble(p, dt, bounds)
  return { impacted: false }
}

function stepTumble(p: EmojiProjectile, dt: number, bounds: ViewportBounds) {
  p.tumbleAge += dt
  p.vy += TUMBLE_GRAVITY * dt
  p.x += p.vx * dt
  p.y += p.vy * dt
  p.rotation += p.angularVel * dt

  // Gentle air drag
  p.vx *= Math.pow(0.985, dt * 60)

  // Keep inside horizontal viewport bounds
  const minX = WALL_PADDING
  const maxX = Math.max(WALL_PADDING, bounds.width - WALL_PADDING)
  if (p.x < minX) {
    p.x = minX
    p.vx = Math.abs(p.vx) * 0.5
    p.angularVel = -p.angularVel * 0.6
  } else if (p.x > maxX) {
    p.x = maxX
    p.vx = -Math.abs(p.vx) * 0.5
    p.angularVel = -p.angularVel * 0.6
  }

  // Floor bounce & rolling settle
  if (p.y >= p.floorY && p.vy >= 0) {
    p.y = p.floorY
    if (p.vy > 70) {
      p.squash = Math.min(0.28, p.vy / 850)
      p.vy = -p.vy * FLOOR_RESTITUTION
      p.vx *= FLOOR_FRICTION
      p.angularVel = (p.vx / 20) * (180 / Math.PI) * 0.75 + p.angularVel * 0.3
      p.bounces += 1
    } else {
      p.vy = 0
      p.vx *= Math.pow(0.84, dt * 60)
      if (Math.abs(p.vx) < 4) p.vx = 0
      p.angularVel = (p.vx / 20) * (180 / Math.PI)
    }
  }

  // Decay squash-and-stretch smoothly back to 1
  p.squash *= Math.pow(0.78, dt * 60)
  if (p.squash < 0.005) p.squash = 0

  // Smooth fade-out after tumbling/settling
  let fadeScale = 1
  if (p.tumbleAge >= p.holdDuration) {
    const fadeProgress = clamp((p.tumbleAge - p.holdDuration) / p.fadeDuration, 0, 1)
    p.opacity = 1 - fadeProgress
    fadeScale = 1 - 0.25 * fadeProgress
    if (fadeProgress >= 1) {
      p.done = true
    }
  } else {
    p.opacity = 1
  }

  p.scaleX = (1 + p.squash) * fadeScale
  p.scaleY = (1 - p.squash * 0.75) * fadeScale
}

export function stepSparks(sparks: ImpactSpark[], dtRaw: number): ImpactSpark[] {
  const dt = Math.min(Math.max(dtRaw, 0), 0.05)
  const alive: ImpactSpark[] = []
  for (const s of sparks) {
    s.age += dt
    if (s.age >= s.maxAge) continue
    s.vy += 420 * dt
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.opacity = 1 - s.age / s.maxAge
    alive.push(s)
  }
  return alive
}
