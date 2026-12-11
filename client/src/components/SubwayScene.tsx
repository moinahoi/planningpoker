import { useEffect, useRef, type ReactNode } from 'react'
import { getStation } from '../data/hamburgTransit'
import { isParallaxEnabled } from '../utils/parallax'
import {
  BAKE_HEIGHT,
  BAKE_WIDTH,
  WAGON_OPENINGS,
  getBakedDoors,
  getBakedStation,
  getBakedTunnel,
  getBakedWagonInterior,
  traceRoundedRect,
  type BakedDoors,
  type BakedTunnel,
} from '../graphics/subwayTextures'

export type TrainPhase = 'station' | 'countdown' | 'departing' | 'tunnel' | 'arriving'

interface SubwaySceneProps {
  stationIndex: number
  revealed: boolean
  countdown?: number | null
  ambientOnly?: boolean
  parallaxEnabled?: boolean
  className?: string
  children?: ReactNode
}

interface DustMote {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  phase: number
  warm: boolean
}

interface FlyingSeagull {
  active: boolean
  x: number
  baseY: number
  vx: number
  scale: number
  flapPhase: number
  flapSpeed: number
  hasTicket: boolean
  nextDelay: number
}

const MAX_SPEED = 1200 // bake-space px/s inside the tunnel
const DUST_COUNT = 46

function createSeagull(): FlyingSeagull {
  return {
    active: false,
    x: -100,
    baseY: 280,
    vx: 260,
    scale: 0.9,
    flapPhase: 0,
    flapSpeed: 12,
    hasTicket: false,
    nextDelay: 2.5 + Math.random() * 3.0,
  }
}

function drawFlyingSeagull(ctx: CanvasRenderingContext2D, gull: FlyingSeagull, elapsed: number): void {
  const dir = gull.vx >= 0 ? 1 : -1
  // Alternate natural flapping beats with brief graceful glides
  const glideGate = Math.sin(elapsed * 1.45 + gull.baseY * 0.02)
  const flap = glideGate > -0.3 ? Math.sin(gull.flapPhase) : -0.22
  const bobY = -flap * 6 + Math.sin(elapsed * 2.1) * 5
  const y = gull.baseY + bobY

  ctx.save()
  ctx.translate(gull.x, y)
  ctx.scale(dir * gull.scale, gull.scale)

  // Soft dark drop shadow for crisp visibility against the station platform
  ctx.save()
  ctx.translate(4, 14)
  ctx.fillStyle = 'rgba(2, 6, 14, 0.28)'
  ctx.beginPath()
  ctx.ellipse(0, 0, 26, 7, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Far/back wing rising behind body
  const backWingTipY = -28 * flap - 8
  ctx.fillStyle = '#94a3b8'
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(-4, -3)
  ctx.quadraticCurveTo(-18, backWingTipY * 0.7 - 8, -32, backWingTipY)
  ctx.quadraticCurveTo(-14, backWingTipY * 0.35 + 3, 6, -1)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Fan tail feathers
  ctx.fillStyle = '#e2e8f0'
  ctx.beginPath()
  ctx.moveTo(-18, 0)
  ctx.lineTo(-34, -5)
  ctx.lineTo(-35, 5)
  ctx.lineTo(-18, 5)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Sleek white Hamburg seagull torso
  ctx.fillStyle = '#f8fafc'
  ctx.beginPath()
  ctx.ellipse(0, 2, 22, 8.5, -0.05, 0, Math.PI * 2)
  ctx.fill()
  // Soft cool underside shadow
  ctx.fillStyle = '#cbd5e1'
  ctx.beginPath()
  ctx.ellipse(-2, 5.5, 17, 4.2, -0.04, 0, Math.PI)
  ctx.fill()
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.ellipse(0, 2, 22, 8.5, -0.05, 0, Math.PI * 2)
  ctx.stroke()

  // Head, alert eye & bright yellow beak
  ctx.fillStyle = '#f8fafc'
  ctx.beginPath()
  ctx.arc(21, -3, 7.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#f59e0b'
  ctx.beginPath()
  ctx.moveTo(27, -5)
  ctx.lineTo(39, -1.5)
  ctx.lineTo(27, 1)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#92400e'
  ctx.lineWidth = 1.2
  ctx.stroke()

  // Cheeky dark eye
  ctx.fillStyle = '#0f172a'
  ctx.beginPath()
  ctx.arc(23, -4.5, 1.8, 0, Math.PI * 2)
  ctx.fill()

  // Occasional stolen Hamburg paper ticket fluttering in its beak!
  if (gull.hasTicket) {
    ctx.save()
    ctx.translate(36, -1)
    ctx.rotate(0.22 + Math.sin(elapsed * 18) * 0.14)
    ctx.fillStyle = '#fef3c7'
    ctx.strokeStyle = '#b91c1c'
    ctx.lineWidth = 1.1
    ctx.fillRect(0, -3, 13, 8)
    ctx.strokeRect(0, -3, 13, 8)
    ctx.fillStyle = '#dc2626'
    ctx.fillRect(0, -3, 13, 2.5)
    ctx.restore()
  }

  // Near/front wing sweeping dynamically with black coastal wingtip
  const frontWingTipY = -36 * flap - 4
  ctx.fillStyle = '#e2e8f0'
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.moveTo(-6, 1)
  ctx.quadraticCurveTo(-16, frontWingTipY * 0.72 - 6, -34, frontWingTipY)
  ctx.quadraticCurveTo(-10, frontWingTipY * 0.3 + 7, 10, 3)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Crisp dark seagull wingtip accent
  ctx.fillStyle = '#1e293b'
  ctx.beginPath()
  ctx.moveTo(-24, frontWingTipY * 0.78)
  ctx.lineTo(-34, frontWingTipY)
  ctx.lineTo(-22, frontWingTipY * 0.62 + 3)
  ctx.closePath()
  ctx.fill()

  ctx.restore()
}

function createDustMotes(): DustMote[] {
  const motes: DustMote[] = []
  for (let i = 0; i < DUST_COUNT; i++) {
    motes.push({
      x: Math.random(),
      y: 0.1 + Math.random() * 0.78,
      r: 1 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.012,
      vy: -0.004 - Math.random() * 0.01,
      phase: Math.random() * Math.PI * 2,
      warm: i % 3 !== 0,
    })
  }
  return motes
}

// Compute "cover" transform from 1600x900 bake coordinates into arbitrary viewport size.
function computeCover(vw: number, vh: number) {
  const scale = Math.max(vw / BAKE_WIDTH, vh / BAKE_HEIGHT)
  const dw = BAKE_WIDTH * scale
  const dh = BAKE_HEIGHT * scale
  return { scale, ox: (vw - dw) / 2, oy: (vh - dh) / 2, dw, dh }
}

const SubwayScene = ({
  stationIndex,
  revealed,
  countdown = null,
  ambientOnly = false,
  parallaxEnabled,
  className = '',
  children,
}: SubwaySceneProps) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const backCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null)

  const reducedMotionDefault =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const resolvedParallax =
    parallaxEnabled ??
    isParallaxEnabled(typeof window !== 'undefined' ? window.location.search : '', reducedMotionDefault)

  // Live prop state read by the 60fps requestAnimationFrame loop without tearing down canvases.
  const propsRef = useRef({
    stationIndex,
    revealed,
    countdown,
    ambientOnly,
    parallaxActive: resolvedParallax,
  })
  useEffect(() => {
    propsRef.current = {
      stationIndex,
      revealed,
      countdown,
      ambientOnly,
      parallaxActive: resolvedParallax,
    }
  }, [stationIndex, revealed, countdown, ambientOnly, resolvedParallax])

  useEffect(() => {
    const wrapper = wrapperRef.current
    const backCanvas = backCanvasRef.current
    const frontCanvas = frontCanvasRef.current
    if (!wrapper || !backCanvas || !frontCanvas) return
    if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) return

    let backCtx: CanvasRenderingContext2D | null = null
    let frontCtx: CanvasRenderingContext2D | null = null
    try {
      backCtx = backCanvas.getContext('2d')
      frontCtx = frontCanvas.getContext('2d')
    } catch {
      return
    }
    if (!backCtx || !frontCtx) return

    // One-time procedural 2K texture bake (cached across mounts & station revisits)
    let wagon: HTMLCanvasElement
    let tunnel: BakedTunnel
    let doors: BakedDoors
    let currentStationIdx = propsRef.current.stationIndex
    let currentStation = getStation(currentStationIdx)
    let stationCanvas: HTMLCanvasElement
    try {
      wagon = getBakedWagonInterior()
      tunnel = getBakedTunnel()
      doors = getBakedDoors()
      stationCanvas = getBakedStation(currentStation)
    } catch {
      return
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const motes = createDustMotes()
    const seagull = createSeagull()
    let rafId: number | null = null
    let lastTime = performance.now()
    let elapsed = 0

    // Train & door physics state
    let phase: TrainPhase = propsRef.current.revealed ? 'tunnel' : 'station'
    let doorOpen = propsRef.current.revealed ? 0 : 1 // 1 = wide open, 0 = slammed shut
    let speed = propsRef.current.revealed ? (reducedMotion ? 0 : MAX_SPEED) : 0
    let stationOffset = propsRef.current.revealed ? -BAKE_WIDTH * 1.3 : 0 // 0 = aligned flush at platform
    let tunnelOffset = 0
    let slamJolt = 0
    let sparkTimer = 1.6
    let sparkIntensity = 0
    let prevRevealed = propsRef.current.revealed

    // Smoothed mouse parallax [-1..1]
    let targetPx = 0
    let targetPy = 0
    let px = 0
    let py = 0

    const resize = () => {
      const rect = wrapper.getBoundingClientRect()
      const w = Math.max(1, Math.floor(rect.width))
      const h = Math.max(1, Math.floor(rect.height))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      for (const c of [backCanvas, frontCanvas]) {
        c.width = Math.floor(w * dpr)
        c.height = Math.floor(h * dpr)
        c.style.width = `${w}px`
        c.style.height = `${h}px`
      }
      backCtx?.setTransform(dpr, 0, 0, dpr, 0, 0)
      frontCtx?.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    ro?.observe(wrapper)

    const onPointerMove = (event: PointerEvent) => {
      if (!propsRef.current.parallaxActive) {
        targetPx = 0
        targetPy = 0
        return
      }
      const rect = wrapper.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      targetPx = ((event.clientX - rect.left) / rect.width - 0.5) * 2
      targetPy = ((event.clientY - rect.top) / rect.height - 0.5) * 2
    }
    const onPointerLeave = () => {
      targetPx = 0
      targetPy = 0
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerleave', onPointerLeave)

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      elapsed += dt

      const state = propsRef.current
      const isCounting = Boolean(state.countdown && state.countdown > 0 && !state.revealed)

      // Detect reveal / new-round transitions
      if (state.revealed && !prevRevealed) {
        phase = reducedMotion ? 'tunnel' : 'departing'
        if (reducedMotion) {
          doorOpen = 0
          stationOffset = -BAKE_WIDTH * 1.3
          speed = 0
        }
      } else if (!state.revealed && prevRevealed) {
        currentStationIdx = state.stationIndex
        currentStation = getStation(currentStationIdx)
        stationCanvas = getBakedStation(currentStation)
        if (reducedMotion) {
          phase = 'station'
          doorOpen = 1
          stationOffset = 0
          speed = 0
        } else {
          phase = 'arriving'
          stationOffset = BAKE_WIDTH * 1.08 // new station rolls in from the right!
        }
      } else if (!state.revealed && state.stationIndex !== currentStationIdx && phase === 'station') {
        currentStationIdx = state.stationIndex
        currentStation = getStation(currentStationIdx)
        stationCanvas = getBakedStation(currentStation)
      }
      prevRevealed = state.revealed

      if (!reducedMotion) {
        // Pre-warm next station texture lazily during tunnel cruise so arrival has zero hitch
        if (phase === 'tunnel') {
          getBakedStation(getStation(state.stationIndex + 1))
        }

        // Door & train acceleration physics
        if (phase === 'station' || phase === 'countdown') {
          phase = isCounting ? 'countdown' : 'station'
          // Slight anticipatory door-close nudge right on "1"
          const targetDoor = state.countdown === 1 ? 0.72 : 1
          doorOpen += (targetDoor - doorOpen) * Math.min(1, dt * 6)
          speed *= Math.max(0, 1 - dt * 8)
          stationOffset *= Math.max(0, 1 - dt * 8)
        } else if (phase === 'departing') {
          if (doorOpen > 0.005) {
            doorOpen = Math.max(0, doorOpen - dt * 2.55)
            if (doorOpen === 0) slamJolt = 1
          } else {
            speed = Math.min(MAX_SPEED, speed + dt * 1450)
            stationOffset -= speed * dt
            tunnelOffset = (tunnelOffset + speed * dt) % BAKE_WIDTH
            if (stationOffset <= -BAKE_WIDTH * 1.05) {
              phase = 'tunnel'
            }
          }
        } else if (phase === 'tunnel') {
          doorOpen = 0
          speed += (MAX_SPEED - speed) * Math.min(1, dt * 4)
          tunnelOffset = (tunnelOffset + speed * dt) % BAKE_WIDTH
        } else if (phase === 'arriving') {
          // Smooth exponential braking right onto the new platform marker (stationOffset -> 0)
          const remaining = Math.max(0, stationOffset)
          const targetSpeed = Math.max(190, Math.min(MAX_SPEED * 0.9, remaining * 2.25))
          speed += (targetSpeed - speed) * Math.min(1, dt * 5.5)
          stationOffset -= speed * dt
          tunnelOffset = (tunnelOffset + speed * dt) % BAKE_WIDTH
          if (stationOffset <= 0) {
            stationOffset = 0
            speed = 0
            slamJolt = 0.55 // gentle hydraulic brake settle
            phase = 'station'
          }
        }
      }

      slamJolt = Math.max(0, slamJolt - dt * 4.2)

      // Occasional cyan-white third-rail electric spark arc flashing during high-speed tunnel travel
      if (speed > MAX_SPEED * 0.45 && !reducedMotion) {
        sparkTimer -= dt
        if (sparkTimer <= 0) {
          sparkIntensity = 0.75 + Math.random() * 0.45
          sparkTimer = 1.9 + Math.random() * 3.4
        }
      }
      sparkIntensity = Math.max(0, sparkIntensity - dt * 5.5)

      // Smooth pointer parallax (disabled cleanly when parallax is turned off)
      if (state.parallaxActive) {
        px += (targetPx - px) * Math.min(1, dt * 5.5)
        py += (targetPy - py) * Math.min(1, dt * 5.5)
      } else {
        targetPx = 0
        targetPy = 0
        px = 0
        py = 0
      }
      wrapper.style.setProperty('--px', px.toFixed(3))
      wrapper.style.setProperty('--py', py.toFixed(3))
      wrapper.dataset.phase = phase

      const vw = backCanvas.clientWidth || wrapper.clientWidth
      const vh = backCanvas.clientHeight || wrapper.clientHeight
      if (vw <= 0 || vh <= 0) {
        rafId = requestAnimationFrame(renderFrame)
        return
      }

      const cov = computeCover(vw, vh)
      const speedNorm = Math.min(1, speed / MAX_SPEED)

      // Subtle rhythmic rail-joint tremor ("klack-klack ... klack-klack") + door-slam jolt
      const railBeat = Math.pow(Math.max(0, Math.sin(elapsed * 6.5)), 6) * speedNorm
      const shakeX = reducedMotion
        ? 0
        : (Math.sin(elapsed * 31) * 0.9 * speedNorm + Math.sin(elapsed * 55) * 4.5 * slamJolt)
      const shakeY = reducedMotion
        ? 0
        : ((Math.cos(elapsed * 24) * 1.0 + railBeat * 1.8) * speedNorm + Math.cos(elapsed * 48) * 3.8 * slamJolt)

      // Realistic occasional subtle fluorescent lamp ballast flicker (left bank)
      const flickerWave = Math.sin(elapsed * 3.1) * Math.sin(elapsed * 19.7) * Math.sin(elapsed * 43.3)
      const lampFlicker = flickerWave > 0.88 ? 0.62 : 1.0

      // ======================= BACK CANVAS (WORLD + DOORS + WAGON) =======================
      backCtx!.clearRect(0, 0, vw, vh)
      backCtx!.fillStyle = '#04060a'
      backCtx!.fillRect(0, 0, vw, vh)

      backCtx!.save()
      // Overscale slightly so mouse parallax & train shake never reveal bare edges
      const zoom = state.parallaxActive ? 1.038 : 1.015
      const baseOx = vw / 2 - (cov.dw * zoom) / 2 + shakeX
      const baseOy = vh / 2 - (cov.dh * zoom) / 2 + shakeY
      const s = cov.scale * zoom

      // 1. Far exterior layer: rushing dark graffiti tunnel + departing/arriving Hamburg station
      const bgParaX = -px * 22
      const bgParaY = -py * 10
      backCtx!.save()
      backCtx!.translate(baseOx + bgParaX, baseOy + bgParaY)
      backCtx!.scale(s, s)

      // Always draw looping dark tunnel behind departing/arriving/cruising phases
      if (phase !== 'station' && phase !== 'countdown') {
        const tx = -tunnelOffset
        backCtx!.drawImage(tunnel.canvas, tx, 0)
        backCtx!.drawImage(tunnel.canvas, tx + BAKE_WIDTH, 0)

        // Speed-blur motion streaks flashing outside when at speed (subdued so scores stay readable)
        if (speedNorm > 0.15) {
          backCtx!.save()
          backCtx!.globalCompositeOperation = 'lighter'
          for (let i = 0; i < 14; i++) {
            const sy = 175 + ((i * 39) % 440)
            const len = 90 + speedNorm * 210
            const sx = ((BAKE_WIDTH * 2 - ((elapsed * (900 + i * 110)) % (BAKE_WIDTH + len))) % (BAKE_WIDTH + len)) - len
            backCtx!.fillStyle =
              i % 4 === 0
                ? `rgba(255, 190, 92, ${0.045 * speedNorm})`
                : i % 4 === 1
                  ? `rgba(56, 189, 248, ${0.035 * speedNorm})`
                  : `rgba(226, 232, 240, ${0.02 * speedNorm})`
            backCtx!.fillRect(sx, sy, len, i % 3 === 0 ? 3.5 : 1.8)
          }
          backCtx!.restore()
        }

        // Third-rail electric spark burst lighting up the lower tunnel wall (muted for legibility)
        if (sparkIntensity > 0.02) {
          const spX = 480 + Math.sin(elapsed * 41) * 320
          const spY = 510
          backCtx!.save()
          backCtx!.globalCompositeOperation = 'lighter'
          const spGrad = backCtx!.createRadialGradient(spX, spY, 4, spX, spY, 320)
          spGrad.addColorStop(0, `rgba(224, 242, 254, ${0.28 * sparkIntensity})`)
          spGrad.addColorStop(0.35, `rgba(56, 189, 248, ${0.14 * sparkIntensity})`)
          spGrad.addColorStop(1, 'rgba(0,0,0,0)')
          backCtx!.fillStyle = spGrad
          backCtx!.fillRect(0, 120, BAKE_WIDTH, 560)
          backCtx!.restore()
        }

        // Deepen rushing exterior tunnel contrast so passing graffiti doesn't fight score badges
        if (!state.ambientOnly) {
          backCtx!.fillStyle = 'rgba(2, 4, 10, 0.58)'
          backCtx!.fillRect(0, 0, BAKE_WIDTH, BAKE_HEIGHT)
        }
      }

      // Draw Hamburg station platform whenever visible (stopped, departing, or arriving)
      if (stationOffset > -BAKE_WIDTH && stationOffset < BAKE_WIDTH * 1.15) {
        backCtx!.drawImage(stationCanvas, stationOffset, 0)

        // Occasional flying coastal seagull gliding past open doors & windows at Landungsbrücken!
        if (!reducedMotion && currentStation.id === 'landungsbruecken' && Math.abs(stationOffset) < BAKE_WIDTH * 0.45) {
          if (seagull.active) {
            seagull.x += seagull.vx * dt
            seagull.flapPhase += seagull.flapSpeed * dt
            drawFlyingSeagull(backCtx!, seagull, elapsed)
            if ((seagull.vx > 0 && seagull.x > BAKE_WIDTH + 110) || (seagull.vx < 0 && seagull.x < -110)) {
              seagull.active = false
              seagull.nextDelay = 7 + Math.random() * 8
            }
          } else {
            seagull.nextDelay -= dt
            if (seagull.nextDelay <= 0) {
              const flyRight = Math.random() > 0.5
              seagull.active = true
              seagull.x = flyRight ? -90 : BAKE_WIDTH + 90
              seagull.baseY = 235 + Math.random() * 125
              seagull.vx = (flyRight ? 1 : -1) * (225 + Math.random() * 95)
              seagull.scale = 0.8 + Math.random() * 0.28
              seagull.flapPhase = Math.random() * Math.PI * 2
              seagull.flapSpeed = 11 + Math.random() * 3
              seagull.hasTicket = Math.random() < 0.35
            }
          }
        } else if (seagull.active && currentStation.id !== 'landungsbruecken') {
          seagull.active = false
          seagull.nextDelay = 2.5 + Math.random() * 3
        }

        // Dark tunnel-portal seam pillar bridging station tile wall into pitch-black tunnel
        if (phase === 'departing') {
          const edgeX = stationOffset + BAKE_WIDTH
          const portal = backCtx!.createLinearGradient(edgeX - 70, 0, edgeX + 40, 0)
          portal.addColorStop(0, 'rgba(0,0,0,0)')
          portal.addColorStop(0.6, 'rgba(2,4,8,0.95)')
          portal.addColorStop(1, 'rgba(0,0,0,0)')
          backCtx!.fillStyle = portal
          backCtx!.fillRect(edgeX - 70, 0, 110, BAKE_HEIGHT)
        } else if (phase === 'arriving') {
          const edgeX = stationOffset
          const portal = backCtx!.createLinearGradient(edgeX - 40, 0, edgeX + 70, 0)
          portal.addColorStop(0, 'rgba(0,0,0,0)')
          portal.addColorStop(0.4, 'rgba(2,4,8,0.95)')
          portal.addColorStop(1, 'rgba(0,0,0,0)')
          backCtx!.fillStyle = portal
          backCtx!.fillRect(edgeX - 40, 0, 110, BAKE_HEIGHT)
        }
      }
      backCtx!.restore()

      // 2. Mid-back layer: Animated Sliding DT5 Double Subway Doors (behind interior doorway frames!)
      const wagonParaX = -px * 6
      const wagonParaY = -py * 4
      backCtx!.save()
      backCtx!.translate(baseOx + wagonParaX, baseOy + wagonParaY)
      backCtx!.scale(s, s)

      const doorPortals = [WAGON_OPENINGS.leftDoor, WAGON_OPENINGS.rightDoor]
      for (const portal of doorPortals) {
        const dx = portal.x * BAKE_WIDTH
        const dy = portal.y * BAKE_HEIGHT
        const dw = portal.w * BAKE_WIDTH
        const dh = portal.h * BAKE_HEIGHT
        const halfW = dw / 2
        // Leave a realistic tiny 8% sliver of red door edge peeking out when fully open
        const slide = doorOpen * halfW * 0.91

        backCtx!.save()
        traceRoundedRect(backCtx!, dx, dy, dw, dh, portal.r * BAKE_WIDTH)
        backCtx!.clip()
        backCtx!.drawImage(doors.left, dx - slide, dy, halfW + 1, dh)
        backCtx!.drawImage(doors.right, dx + halfW + slide - 1, dy, halfW + 1, dh)
        // Subtle recessed door-pocket side shadows
        const pocketL = backCtx!.createLinearGradient(dx, 0, dx + 18, 0)
        pocketL.addColorStop(0, 'rgba(0,0,0,0.68)')
        pocketL.addColorStop(1, 'rgba(0,0,0,0)')
        backCtx!.fillStyle = pocketL
        backCtx!.fillRect(dx, dy, 18, dh)

        const pocketR = backCtx!.createLinearGradient(dx + dw - 18, 0, dx + dw, 0)
        pocketR.addColorStop(0, 'rgba(0,0,0,0)')
        pocketR.addColorStop(1, 'rgba(0,0,0,0.68)')
        backCtx!.fillStyle = pocketR
        backCtx!.fillRect(dx + dw - 18, dy, 18, dh)
        backCtx!.restore()
      }

      // 3. Mid layer: Baked DT5 Wagon Interior Cutaway (transparent glass & door cutouts!)
      backCtx!.drawImage(wagon, 0, 0)

      // 4. REAL-TIME DYNAMIC FLOOR LIGHT SPILL THROUGH OPEN DOORS (pinches shut as doors close!)
      const stationVis = Math.max(0, 1 - Math.abs(stationOffset) / (BAKE_WIDTH * 0.55))
      const spillStrength = doorOpen * stationVis
      if (spillStrength > 0.02) {
        backCtx!.save()
        backCtx!.globalCompositeOperation = 'lighter'
        const fy = WAGON_OPENINGS.floorY * BAKE_HEIGHT
        for (const portal of doorPortals) {
          const cx = (portal.x + portal.w / 2) * BAKE_WIDTH
          const openHalf = (portal.w * BAKE_WIDTH * 0.46) * doorOpen
          const fg = backCtx!.createLinearGradient(0, fy, 0, BAKE_HEIGHT)
          fg.addColorStop(0, currentStation.lampWarm)
          fg.addColorStop(0.55, currentStation.ambientTint)
          fg.addColorStop(1, 'rgba(0,0,0,0)')
          backCtx!.globalAlpha = 0.24 * spillStrength
          backCtx!.fillStyle = fg
          backCtx!.beginPath()
          backCtx!.moveTo(cx - openHalf, fy)
          backCtx!.lineTo(cx + openHalf, fy)
          backCtx!.lineTo(cx + openHalf * 1.55 + 24, BAKE_HEIGHT)
          backCtx!.lineTo(cx - openHalf * 1.55 - 24, BAKE_HEIGHT)
          backCtx!.closePath()
          backCtx!.fill()
        }
        backCtx!.restore()
      }

      // 5. Door-closing crimson-amber warning beacons mounted clearly inside the upper door lintel
      const strobePulse = isCounting ? 0.5 + 0.5 * Math.sin(elapsed * 14) : phase === 'departing' && doorOpen > 0 ? 1 : 0
      for (const portal of doorPortals) {
        const bx = (portal.x + portal.w / 2) * BAKE_WIDTH
        const by = portal.y * BAKE_HEIGHT + 9
        backCtx!.fillStyle = '#090d14'
        traceRoundedRect(backCtx!, bx - 30, by - 7, 60, 14, 5)
        backCtx!.fill()
        backCtx!.strokeStyle = 'rgba(148,163,184,0.35)'
        backCtx!.lineWidth = 1.4
        backCtx!.stroke()
        if (strobePulse > 0.05) {
          backCtx!.save()
          backCtx!.globalCompositeOperation = 'lighter'
          const glow = backCtx!.createRadialGradient(bx, by, 3, bx, by, 130)
          glow.addColorStop(0, `rgba(254, 202, 202, ${0.98 * strobePulse})`)
          glow.addColorStop(0.28, `rgba(239, 68, 68, ${0.78 * strobePulse})`)
          glow.addColorStop(1, 'rgba(239, 68, 68, 0)')
          backCtx!.fillStyle = glow
          backCtx!.beginPath()
          backCtx!.arc(bx, by, 130, 0, Math.PI * 2)
          backCtx!.fill()
          backCtx!.restore()
          backCtx!.fillStyle = '#fecaca'
          traceRoundedRect(backCtx!, bx - 22, by - 3.5, 44, 7, 3)
          backCtx!.fill()
        } else {
          // Idle emerald ready-to-board indicator when stopped with doors open
          backCtx!.fillStyle = doorOpen > 0.8 ? '#22c55e' : '#475569'
          backCtx!.globalAlpha = doorOpen > 0.8 ? 0.82 : 0.65
          traceRoundedRect(backCtx!, bx - 14, by - 3, 28, 6, 2.5)
          backCtx!.fill()
          backCtx!.globalAlpha = 1
        }
      }

      backCtx!.restore()
      backCtx!.restore()

      // Smoothly dim the moving tunnel & wagon interior while riding so score spotlights stand out
      const tunnelDark = 1 - stationVis * (0.45 + 0.55 * doorOpen)
      if (!state.ambientOnly && tunnelDark > 0.01) {
        backCtx!.fillStyle = `rgba(2, 5, 12, ${(tunnelDark * 0.66).toFixed(3)})`
        backCtx!.fillRect(0, 0, vw, vh)
      }

      // ======================= FRONT CANVAS (VOLUMETRIC LIGHTS OVER AVATARS!) =======================
      frontCtx!.clearRect(0, 0, vw, vh)

      // 1. Tunnel atmospheric darkening (revealed seats sit above z-20 so spotlights stay crisp)
      const ambientShade = state.ambientOnly ? 0.48 : 0.06 + tunnelDark * 0.36 - sparkIntensity * 0.04
      if (ambientShade > 0.01) {
        frontCtx!.fillStyle = `rgba(2, 6, 14, ${Math.max(0, ambientShade).toFixed(3)})`
        frontCtx!.fillRect(0, 0, vw, vh)
      }

      frontCtx!.save()
      frontCtx!.translate(baseOx + wagonParaX, baseOy + wagonParaY)
      frontCtx!.scale(s, s)
      frontCtx!.globalCompositeOperation = 'lighter'

      // 2. Soft volumetric overhead fluorescent god-ray cones bathing wagon & avatars
      const cones: readonly [number, number, number][] = [
        [172, 220, lampFlicker],
        [505, 240, 1],
        [800, 260, 1],
        [1095, 240, 1],
        [1428, 220, 1],
      ]
      for (const [cx, halfBase, flick] of cones) {
        const alpha = (phase === 'tunnel' ? 0.035 : 0.085) * flick
        const cg = frontCtx!.createLinearGradient(0, 68, 0, BAKE_HEIGHT * 0.86)
        cg.addColorStop(0, `rgba(255, 243, 199, ${(alpha * 1.45).toFixed(3)})`)
        cg.addColorStop(0.55, `rgba(251, 191, 36, ${(alpha * 0.45).toFixed(3)})`)
        cg.addColorStop(1, 'rgba(0,0,0,0)')
        frontCtx!.fillStyle = cg
        frontCtx!.beginPath()
        frontCtx!.moveTo(cx - 75, 68)
        frontCtx!.lineTo(cx + 75, 68)
        frontCtx!.lineTo(cx + halfBase, BAKE_HEIGHT * 0.88)
        frontCtx!.lineTo(cx - halfBase, BAKE_HEIGHT * 0.88)
        frontCtx!.closePath()
        frontCtx!.fill()
      }

      // 3. REAL-TIME SWEEPING TUNNEL LIGHT SHAFTS (kept subtle so revealed scores remain legible)
      if (speedNorm > 0.08 && !reducedMotion) {
        for (let i = 0; i < tunnel.lampPositions.length; i++) {
          const worldX = ((tunnel.lampPositions[i] * BAKE_WIDTH - tunnelOffset) % BAKE_WIDTH + BAKE_WIDTH) % BAKE_WIDTH
          const isCool = i === 1
          const rgb = isCool ? '125, 211, 252' : '255, 194, 102'
          const beam = frontCtx!.createLinearGradient(worldX, 170, worldX - 180, BAKE_HEIGHT)
          beam.addColorStop(0, `rgba(${rgb}, ${(0.065 * speedNorm).toFixed(3)})`)
          beam.addColorStop(0.55, `rgba(${rgb}, ${(0.03 * speedNorm).toFixed(3)})`)
          beam.addColorStop(1, 'rgba(0,0,0,0)')
          frontCtx!.fillStyle = beam
          frontCtx!.beginPath()
          frontCtx!.moveTo(worldX - 65, 170)
          frontCtx!.lineTo(worldX + 65, 170)
          frontCtx!.lineTo(worldX - 24, BAKE_HEIGHT)
          frontCtx!.lineTo(worldX - 235, BAKE_HEIGHT)
          frontCtx!.closePath()
          frontCtx!.fill()
        }
      }

      // 4. Third-rail cyan electric flash reflection washing across the dimmed wagon
      if (sparkIntensity > 0.05) {
        const sg = frontCtx!.createLinearGradient(0, 180, 0, BAKE_HEIGHT)
        sg.addColorStop(0, `rgba(125, 211, 252, ${(0.05 * sparkIntensity).toFixed(3)})`)
        sg.addColorStop(1, 'rgba(14, 165, 233, 0)')
        frontCtx!.fillStyle = sg
        frontCtx!.fillRect(0, 180, BAKE_WIDTH, BAKE_HEIGHT - 180)
      }

      // 5. Pulsing crimson-amber door-closing warning wash during 3-2-1 countdown
      if (strobePulse > 0.05) {
        for (const portal of doorPortals) {
          const bx = (portal.x + portal.w / 2) * BAKE_WIDTH
          const wg = frontCtx!.createRadialGradient(bx, 145, 16, bx, 320, 480)
          wg.addColorStop(0, `rgba(239, 68, 68, ${(0.36 * strobePulse).toFixed(3)})`)
          wg.addColorStop(0.5, `rgba(249, 115, 22, ${(0.14 * strobePulse).toFixed(3)})`)
          wg.addColorStop(1, 'rgba(239, 68, 68, 0)')
          frontCtx!.fillStyle = wg
          frontCtx!.fillRect(bx - 480, 60, 960, 720)
        }
      }
      frontCtx!.restore()

      // 6. Backlit atmospheric floating dust motes (swirl faster with speed!)
      frontCtx!.save()
      for (const m of motes) {
        if (!reducedMotion) {
          m.x += (m.vx - speedNorm * 0.08) * dt
          m.y += (m.vy + Math.sin(elapsed * 1.4 + m.phase) * 0.004) * dt
          if (m.x < -0.02) m.x = 1.02
          if (m.x > 1.02) m.x = -0.02
          if (m.y < 0.08) m.y = 0.88
          if (m.y > 0.9) m.y = 0.1
        }
        const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * 2.2 + m.phase))
        frontCtx!.fillStyle = m.warm
          ? `rgba(254, 243, 199, ${(twinkle * 0.52).toFixed(3)})`
          : `rgba(186, 230, 253, ${(twinkle * 0.42).toFixed(3)})`
        frontCtx!.beginPath()
        frontCtx!.arc(m.x * vw - px * 16, m.y * vh - py * 12, m.r, 0, Math.PI * 2)
        frontCtx!.fill()
      }
      frontCtx!.restore()

      // 7. Foreground dark silhouetted parallax side-frame edges + cinematic vignette
      const vig = frontCtx!.createRadialGradient(
        vw * 0.5,
        vh * 0.46,
        Math.min(vw, vh) * 0.28,
        vw * 0.5,
        vh * 0.5,
        Math.max(vw, vh) * 0.78,
      )
      vig.addColorStop(0, 'rgba(0,0,0,0)')
      vig.addColorStop(0.7, `rgba(2,6,14,${(0.22 + (state.ambientOnly ? 0 : tunnelDark * 0.18)).toFixed(3)})`)
      vig.addColorStop(1, `rgba(2,4,10,${(0.72 + (state.ambientOnly ? 0 : tunnelDark * 0.14)).toFixed(3)})`)
      frontCtx!.fillStyle = vig
      frontCtx!.fillRect(0, 0, vw, vh)

      rafId = requestAnimationFrame(renderFrame)
    }

    rafId = requestAnimationFrame(renderFrame)

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
      ro?.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerleave', onPointerLeave)
    }
  }, [])

  const canvasBackdropClass = ambientOnly ? 'blur-[6px] scale-[1.03] brightness-[0.72]' : ''

  return (
    <div
      ref={wrapperRef}
      data-testid="subway-scene"
      data-parallax={resolvedParallax ? 'on' : 'off'}
      data-ambient={ambientOnly ? 'true' : undefined}
      className={`relative overflow-hidden bg-[#04060a] ${className}`}
    >
      <canvas
        ref={backCanvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-0 h-full w-full ${canvasBackdropClass}`}
      />
      <div className="relative h-full w-full">{children}</div>
      <canvas
        ref={frontCanvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-20 h-full w-full ${canvasBackdropClass}`}
      />
    </div>
  )
}

export default SubwayScene
