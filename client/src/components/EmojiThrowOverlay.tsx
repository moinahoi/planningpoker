import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import {
  createImpactSparks,
  createProjectile,
  stepProjectile,
  stepSparks,
  type EmojiProjectile,
  type ImpactSpark,
  type Point,
} from '../utils/emojiPhysics'

export interface LaunchEmojiParams {
  id: string
  emoji: string
  targetPlayerId: string
  start: Point
  target: Point
}

export interface EmojiThrowOverlayHandle {
  launch: (params: LaunchEmojiParams) => void
}

interface EmojiThrowOverlayProps {
  ref?: Ref<EmojiThrowOverlayHandle>
  onImpact?: (targetPlayerId: string, direction: number) => void
}

interface RenderSnapshot {
  projectiles: EmojiProjectile[]
  sparks: ImpactSpark[]
}

const MAX_PROJECTILES = 40

function getBounds() {
  const width = typeof window !== 'undefined' ? window.innerWidth : 1024
  const height = typeof window !== 'undefined' ? Math.max(260, window.innerHeight - 130) : 640
  return { width, height }
}

const EmojiThrowOverlay = ({ ref, onImpact }: EmojiThrowOverlayProps) => {
  const projectilesRef = useRef<EmojiProjectile[]>([])
  const sparksRef = useRef<ImpactSpark[]>([])
  const rafRef = useRef<number | null>(null)
  const lastTimeRef = useRef<number | null>(null)
  const onImpactRef = useRef(onImpact)
  const [snapshot, setSnapshot] = useState<RenderSnapshot>({ projectiles: [], sparks: [] })

  useEffect(() => {
    onImpactRef.current = onImpact
  }, [onImpact])

  const syncSnapshot = () => {
    setSnapshot({
      projectiles: projectilesRef.current.map((p) => ({ ...p })),
      sparks: sparksRef.current.map((s) => ({ ...s })),
    })
  }

  const startLoop = () => {
    if (rafRef.current !== null) return
    lastTimeRef.current = null

    const tick = (now: number) => {
      const prev = lastTimeRef.current ?? now
      lastTimeRef.current = now
      const dt = (now - prev) / 1000
      const bounds = getBounds()

      const remaining: EmojiProjectile[] = []
      for (const p of projectilesRef.current) {
        const result = stepProjectile(p, dt, bounds)
        if (result.impacted && result.impactPoint) {
          sparksRef.current.push(...createImpactSparks(p.id, result.impactPoint))
          onImpactRef.current?.(p.targetPlayerId, result.impactDirection ?? 1)
        }
        if (!p.done) remaining.push(p)
      }
      projectilesRef.current = remaining
      sparksRef.current = stepSparks(sparksRef.current, dt)

      syncSnapshot()

      if (projectilesRef.current.length > 0 || sparksRef.current.length > 0) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        rafRef.current = null
        lastTimeRef.current = null
      }
    }

    rafRef.current = requestAnimationFrame(tick)
  }

  useImperativeHandle(ref, () => ({
    launch: ({ id, emoji, targetPlayerId, start, target }) => {
      const projectile = createProjectile(id, emoji, targetPlayerId, start, target, getBounds())
      projectilesRef.current.push(projectile)
      if (projectilesRef.current.length > MAX_PROJECTILES) {
        projectilesRef.current.splice(0, projectilesRef.current.length - MAX_PROJECTILES)
      }
      syncSnapshot()
      startLoop()
    },
  }))

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [])

  if (snapshot.projectiles.length === 0 && snapshot.sparks.length === 0) {
    return null
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
      aria-hidden="true"
    >
      {/* Subtle floor shadow for tumbling emojis */}
      {snapshot.projectiles.map((p) => {
        if (p.phase !== 'tumbling') return null
        const heightAboveFloor = Math.max(0, p.floorY - p.y)
        const shadowScale = Math.max(0.3, 1 - heightAboveFloor / 220)
        return (
          <div
            key={`${p.id}-shadow`}
            className="absolute left-0 top-0 h-2 w-7 rounded-full bg-black/50 blur-[2px]"
            style={{
              transform: `translate3d(${p.x}px, ${p.floorY + 14}px, 0) translate(-50%, -50%) scale(${shadowScale})`,
              opacity: 0.45 * shadowScale * p.opacity,
            }}
          />
        )
      })}

      {/* Impact burst sparks */}
      {snapshot.sparks.map((s) => (
        <div
          key={s.id}
          className="absolute left-0 top-0 rounded-full bg-blue-300"
          style={{
            width: `${s.size}px`,
            height: `${s.size}px`,
            transform: `translate3d(${s.x}px, ${s.y}px, 0) translate(-50%, -50%) scale(${0.5 + 0.5 * s.opacity})`,
            opacity: s.opacity,
            boxShadow: '0 0 8px rgba(96, 165, 250, 0.8)',
          }}
        />
      ))}

      {/* Flying and tumbling emojis */}
      {snapshot.projectiles.map((p) => (
        <div
          key={p.id}
          data-testid="thrown-emoji"
          data-phase={p.phase}
          className="absolute left-0 top-0 select-none text-3xl leading-none will-change-transform"
          style={{
            transform: `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%) rotate(${p.rotation}deg) scale(${p.scaleX}, ${p.scaleY})`,
            opacity: p.opacity,
            filter: 'drop-shadow(0 6px 8px rgba(0, 0, 0, 0.45))',
          }}
        >
          {p.emoji}
        </div>
      ))}
    </div>
  )
}

export default EmojiThrowOverlay
