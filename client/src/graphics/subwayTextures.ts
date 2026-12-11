import type { HamburgStation } from '../data/hamburgTransit'

export interface RectOpening {
  x: number
  y: number
  w: number
  h: number
  r: number
}

// Normalized coordinates (0..1) shared between texture baking and live lighting/door rendering.
export const WAGON_OPENINGS = {
  leftWin: { x: 0.015, y: 0.2, w: 0.128, h: 0.33, r: 0.016 } as RectOpening,
  leftDoor: { x: 0.165, y: 0.142, w: 0.174, h: 0.578, r: 0.008 } as RectOpening,
  centerWin: { x: 0.362, y: 0.172, w: 0.276, h: 0.362, r: 0.018 } as RectOpening,
  rightDoor: { x: 0.661, y: 0.142, w: 0.174, h: 0.578, r: 0.008 } as RectOpening,
  rightWin: { x: 0.857, y: 0.2, w: 0.128, h: 0.33, r: 0.016 } as RectOpening,
  floorY: 0.72,
  ceilingY: 0.132,
} as const

export const BAKE_WIDTH = 1600
export const BAKE_HEIGHT = 900

export interface BakedTunnel {
  canvas: HTMLCanvasElement
  lampPositions: number[] // normalized 0..1 X positions of tunnel bulkhead lights
  lampColors: string[]
}

export interface BakedDoors {
  left: HTMLCanvasElement
  right: HTMLCanvasElement
}

// Fast deterministic PRNG so every station's tile wear, grime & graffiti look rich and consistent.
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D context unavailable')
  return [canvas, ctx]
}

export function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const cr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + cr, y)
  ctx.arcTo(x + w, y, x + w, y + h, cr)
  ctx.arcTo(x + w, y + h, x, y + h, cr)
  ctx.arcTo(x, y + h, x, y, cr)
  ctx.arcTo(x, y, x + w, y, cr)
  ctx.closePath()
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const num = parseInt(clean, 16)
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

function jitterColor(hex: string, rng: () => number, amount: number): string {
  const [r, g, b] = hexToRgb(hex)
  const d = (rng() - 0.5) * 2 * amount
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  return `rgb(${clamp(r + d)}, ${clamp(g + d * 0.95)}, ${clamp(b + d * 1.05)})`
}

function sprayMist(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number,
  rng: () => number,
  dots = 60,
): void {
  ctx.save()
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius)
  grad.addColorStop(0, color)
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.globalAlpha = alpha * 0.42
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = color
  for (let i = 0; i < dots; i++) {
    const a = rng() * Math.PI * 2
    const dist = Math.pow(rng(), 0.55) * radius * 1.15
    const size = 0.8 + rng() * 2.4
    ctx.globalAlpha = alpha * (1 - dist / (radius * 1.25)) * (0.4 + rng() * 0.6)
    ctx.fillRect(x + Math.cos(a) * dist, y + Math.sin(a) * dist, size, size)
  }
  ctx.restore()
}

function drawPaintDrips(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  color: string,
  count: number,
  maxLen: number,
  rng: () => number,
  alpha = 0.85,
): void {
  ctx.save()
  ctx.fillStyle = color
  ctx.strokeStyle = color
  ctx.lineCap = 'round'
  ctx.globalAlpha = alpha
  for (let i = 0; i < count; i++) {
    const dx = x + rng() * width
    const len = 8 + rng() * maxLen
    const w = 1.6 + rng() * 2.8
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.moveTo(dx, y)
    ctx.lineTo(dx + (rng() - 0.5) * 1.6, y + len)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(dx, y + len, w * 0.68, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

interface WildstyleOpts {
  x: number
  y: number
  text: string
  size: number
  angle: number
  fillTop: string
  fillMid: string
  fillBot: string
  extrude: string
  halo: string
  alpha?: number
}

function drawWildstylePiece(ctx: CanvasRenderingContext2D, opts: WildstyleOpts, rng: () => number): void {
  const { x, y, text, size, angle, fillTop, fillMid, fillBot, extrude, halo, alpha = 0.9 } = opts
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.globalAlpha = alpha
  ctx.font = `900 italic ${size}px "Impact", "Arial Black", sans-serif`
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.lineJoin = 'round'

  const metrics = ctx.measureText(text)
  const w = metrics.width

  // Overspray aura behind the throw-up
  sprayMist(ctx, -w * 0.25, 0, size * 0.85, halo, alpha * 0.55, rng, 55)
  sprayMist(ctx, w * 0.25, size * 0.05, size * 0.85, fillTop, alpha * 0.4, rng, 45)

  // Wildstyle dynamic arrows flanking left & right
  ctx.save()
  ctx.strokeStyle = '#070a10'
  ctx.fillStyle = halo
  ctx.lineWidth = Math.max(3, size * 0.06)
  ctx.beginPath()
  ctx.moveTo(-w * 0.54, size * 0.14)
  ctx.lineTo(-w * 0.7, -size * 0.02)
  ctx.lineTo(-w * 0.62, -size * 0.08)
  ctx.lineTo(-w * 0.76, -size * 0.22)
  ctx.lineTo(-w * 0.52, -size * 0.2)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(w * 0.52, -size * 0.12)
  ctx.lineTo(w * 0.72, size * 0.06)
  ctx.lineTo(w * 0.63, size * 0.14)
  ctx.lineTo(w * 0.77, size * 0.26)
  ctx.lineTo(w * 0.49, size * 0.24)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()

  // Outer neon forcefield outline
  ctx.strokeStyle = halo
  ctx.lineWidth = size * 0.26
  ctx.globalAlpha = alpha * 0.65
  ctx.strokeText(text, 2, 3)

  // Deep 3D block extrusion
  ctx.globalAlpha = alpha
  ctx.fillStyle = extrude
  ctx.strokeStyle = '#05070b'
  const steps = Math.max(6, Math.round(size * 0.14))
  for (let i = steps; i >= 1; i--) {
    ctx.lineWidth = size * 0.1
    ctx.strokeText(text, i * 1.15, i * 1.25)
    ctx.fillText(text, i * 1.15, i * 1.25)
  }

  // Thick black ink keyline
  ctx.strokeStyle = '#05070b'
  ctx.lineWidth = size * 0.13
  ctx.strokeText(text, 0, 0)

  // Multi-stop chrome/neon gradient fill
  const grad = ctx.createLinearGradient(0, -size * 0.52, 0, size * 0.52)
  grad.addColorStop(0, fillTop)
  grad.addColorStop(0.48, fillMid)
  grad.addColorStop(0.54, '#0f172a')
  grad.addColorStop(0.58, fillMid)
  grad.addColorStop(1, fillBot)
  ctx.fillStyle = grad
  ctx.fillText(text, 0, 0)

  // Bubble specular gleam dots & slash highlight
  ctx.globalAlpha = alpha * 0.78
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = Math.max(2, size * 0.032)
  for (let i = 0; i < Math.min(5, text.length); i++) {
    const gx = -w * 0.38 + (i / Math.max(1, text.length - 1)) * w * 0.76
    ctx.beginPath()
    ctx.moveTo(gx - size * 0.08, -size * 0.25)
    ctx.quadraticCurveTo(gx, -size * 0.34, gx + size * 0.09, -size * 0.27)
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(gx + size * 0.12, -size * 0.16, Math.max(1.5, size * 0.025), 0, Math.PI * 2)
    ctx.fill()
  }

  // Gravity paint drips running downwards
  drawPaintDrips(ctx, -w * 0.48, size * 0.26, w * 0.96, fillBot, 10, size * 0.52, rng, alpha * 0.85)
  drawPaintDrips(ctx, -w * 0.4, size * 0.3, w * 0.8, halo, 5, size * 0.42, rng, alpha * 0.65)
  ctx.restore()
}

function drawTagScrawl(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  size: number,
  angle: number,
  color: string,
  rng: () => number,
  alpha = 0.82,
): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.globalAlpha = alpha
  ctx.font = `800 italic ${size}px "Marker Felt", "Comic Sans MS", cursive`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.strokeStyle = 'rgba(0,0,0,0.65)'
  ctx.lineWidth = Math.max(2, size * 0.12)
  ctx.strokeText(text, 1, 1)
  ctx.fillStyle = color
  ctx.fillText(text, 0, 0)
  // Underline swoosh
  const w = ctx.measureText(text).width
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(1.5, size * 0.09)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-w * 0.48, size * 0.45)
  ctx.quadraticCurveTo(0, size * 0.32, w * 0.52, size * 0.48)
  ctx.stroke()
  if (rng() > 0.35) {
    drawPaintDrips(ctx, -w * 0.35, size * 0.35, w * 0.7, color, 3, size * 0.65, rng, alpha * 0.7)
  }
  ctx.restore()
}

function drawSticker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  angle: number,
  bg: string,
  fg: string,
  text: string,
  sub?: string,
): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  // Subtle peeling drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)'
  traceRoundedRect(ctx, -w / 2 + 2, -h / 2 + 3, w, h, 3)
  ctx.fill()

  ctx.fillStyle = bg
  traceRoundedRect(ctx, -w / 2, -h / 2, w, h, 3)
  ctx.fill()
  ctx.strokeStyle = 'rgba(15,23,42,0.75)'
  ctx.lineWidth = 1.4
  ctx.stroke()

  // Peeled white corner curl
  ctx.fillStyle = '#e2e8f0'
  ctx.beginPath()
  ctx.moveTo(w / 2 - 7, -h / 2)
  ctx.lineTo(w / 2, -h / 2 + 7)
  ctx.lineTo(w / 2 - 6, -h / 2 + 6)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = fg
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `900 ${Math.round(h * (sub ? 0.34 : 0.44))}px system-ui, sans-serif`
  ctx.fillText(text, 0, sub ? -h * 0.14 : 0, w - 8)
  if (sub) {
    ctx.font = `700 ${Math.round(h * 0.22)}px ui-monospace, monospace`
    ctx.fillText(sub, 0, h * 0.22, w - 8)
  }
  ctx.restore()
}

function drawStencilSeagull(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, angle: number): void {
  // Playful Hamburg "Elbmöwe mit Fahrschein" spray stencil
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(scale, scale)
  ctx.fillStyle = 'rgba(241, 245, 249, 0.78)'
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.88)'
  ctx.lineWidth = 2.4
  // Plump seagull body
  ctx.beginPath()
  ctx.ellipse(0, 6, 26, 15, -0.1, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  // Wing
  ctx.fillStyle = 'rgba(100, 116, 139, 0.85)'
  ctx.beginPath()
  ctx.ellipse(-4, 4, 17, 7.5, -0.22, 0, Math.PI * 2)
  ctx.fill()
  // Head
  ctx.fillStyle = 'rgba(241, 245, 249, 0.85)'
  ctx.beginPath()
  ctx.arc(21, -8, 11, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  // Grumpy eye & yellow beak holding a red ticket stub
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(19, -11, 5, 2.5)
  ctx.fillStyle = '#facc15'
  ctx.beginPath()
  ctx.moveTo(31, -9)
  ctx.lineTo(44, -6)
  ctx.lineTo(31, -3)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#ef4444'
  ctx.fillRect(39, -5, 11, 6)
  // Tiny sailor hat
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(13, -22, 16, 5)
  ctx.fillStyle = '#facc15'
  ctx.fillRect(14, -18, 14, 2)
  ctx.restore()
}

function drawStencilAnchor(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, color: string): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.globalAlpha = 0.72
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(0, -24, 6, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(0, -18)
  ctx.lineTo(0, 20)
  ctx.moveTo(-14, -8)
  ctx.lineTo(14, -8)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, 4, 19, 0.25, Math.PI - 0.25)
  ctx.stroke()
  ctx.restore()
}

function addSurfaceNoise(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rng: () => number,
  count: number,
  alpha: number,
): void {
  ctx.save()
  for (let i = 0; i < count; i++) {
    const nx = x + rng() * w
    const ny = y + rng() * h
    const bright = rng() > 0.5
    ctx.fillStyle = bright ? `rgba(255,255,255,${alpha * rng()})` : `rgba(0,0,0,${alpha * 1.4 * rng()})`
    const s = 1 + rng() * 2.2
    ctx.fillRect(nx, ny, s, s)
  }
  ctx.restore()
}

const GRAFFITI_PALETTES = [
  { top: '#f472b6', mid: '#fb923c', bot: '#facc15', extrude: '#4c0519', halo: '#22d3ee' },
  { top: '#e2e8f0', mid: '#94a3b8', bot: '#38bdf8', extrude: '#0f172a', halo: '#f43f5e' },
  { top: '#bef264', mid: '#22d3ee', bot: '#0284c7', extrude: '#082f49', halo: '#facc15' },
  { top: '#fde047', mid: '#f97316', bot: '#dc2626', extrude: '#2e1065', halo: '#e879f9' },
  { top: '#c084fc', mid: '#f43f5e', bot: '#fbbf24', extrude: '#1e1b4b', halo: '#34d399' },
] as const

const stationCache = new Map<string, HTMLCanvasElement>()
let tunnelCache: BakedTunnel | null = null
let wagonCache: HTMLCanvasElement | null = null
let doorsCache: BakedDoors | null = null

function drawHafenCityLightCube(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  w: number,
  h: number,
  colorLight: string,
  colorMid: string,
  colorDeep: string,
  wallBot: number,
): void {
  const depth = 16
  const x = cx - w / 2
  const y = topY

  ctx.save()
  // Huge soft colorful architectural wall-wash glow & floor reflection
  ctx.globalCompositeOperation = 'lighter'
  const wallGlow = ctx.createRadialGradient(cx, y + h * 0.7, 12, cx, y + h + 130, 290)
  wallGlow.addColorStop(0, colorLight)
  wallGlow.addColorStop(0.32, colorMid)
  wallGlow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.globalAlpha = 0.34
  ctx.fillStyle = wallGlow
  ctx.fillRect(cx - 310, y - 40, 620, wallBot - y + 120)

  const floorRefl = ctx.createRadialGradient(cx, wallBot + 40, 8, cx, wallBot + 40, 145)
  floorRefl.addColorStop(0, colorLight)
  floorRefl.addColorStop(0.45, colorMid)
  floorRefl.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.globalAlpha = 0.32
  ctx.fillStyle = floorRefl
  ctx.fillRect(cx - 160, wallBot, 320, 100)
  ctx.restore()

  ctx.save()
  // Taut architectural steel suspension cables from ceiling
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(x + 14, 0)
  ctx.lineTo(x + 14, y)
  ctx.moveTo(x + w - 14, 0)
  ctx.lineTo(x + w - 14, y)
  ctx.stroke()

  // Drop shadow behind cube
  ctx.fillStyle = 'rgba(0,0,0,0.48)'
  ctx.fillRect(x + 8, y + 8, w + depth * 0.6, h + depth * 0.55)

  // Right 3D angled side face of cube
  ctx.beginPath()
  ctx.moveTo(x + w, y)
  ctx.lineTo(x + w + depth, y - depth * 0.45)
  ctx.lineTo(x + w + depth, y + h - depth * 0.45)
  ctx.lineTo(x + w, y + h)
  ctx.closePath()
  ctx.fillStyle = colorDeep
  ctx.fill()

  // Glowing underside face of cube (bright frosted diffuser!)
  ctx.beginPath()
  ctx.moveTo(x, y + h)
  ctx.lineTo(x + w, y + h)
  ctx.lineTo(x + w + depth, y + h - depth * 0.45)
  ctx.lineTo(x + depth, y + h - depth * 0.45)
  ctx.closePath()
  ctx.fillStyle = colorLight
  ctx.fill()

  // Translucent front frosted-glass light panel
  const faceGrad = ctx.createLinearGradient(x, y, x, y + h)
  faceGrad.addColorStop(0, colorMid)
  faceGrad.addColorStop(0.55, colorLight)
  faceGrad.addColorStop(1, '#ffffff')
  ctx.fillStyle = faceGrad
  ctx.fillRect(x, y, w, h)

  // Architectural inner glass grid mullions (inspired by real U4 HafenCity shipping-container cubes!)
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)'
  ctx.lineWidth = 2
  ctx.strokeRect(x, y, w, h)
  ctx.beginPath()
  ctx.moveTo(x + w / 2, y)
  ctx.lineTo(x + w / 2, y + h)
  ctx.moveTo(x, y + h * 0.52)
  ctx.lineTo(x + w, y + h * 0.52)
  ctx.stroke()

  // Crisp luminous white edge gleam
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)'
  ctx.lineWidth = 1.6
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4)
  ctx.restore()
}

function drawHafenCityExhibitionPoster(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  variant: 'bauhaus' | 'wireframe',
): void {
  ctx.save()
  // Sleek anodized museum-grade frame
  ctx.fillStyle = 'rgba(0,0,0,0.48)'
  ctx.fillRect(ax + 5, ay + 7, aw, ah)
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(ax, ay, aw, ah)
  ctx.strokeStyle = '#64748b'
  ctx.lineWidth = 1.6
  ctx.strokeRect(ax + 1, ay + 1, aw - 2, ah - 2)

  // Clean off-white gallery mat paper
  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(ax + 7, ay + 7, aw - 14, ah - 14)

  if (variant === 'bauhaus') {
    // Minimalist Bauhaus architecture & art school geometric study
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(ax + 12, ay + 12, aw - 24, 18)
    ctx.fillStyle = '#f8fafc'
    ctx.font = '800 9.5px "DIN Alternate", system-ui, sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('HCU · BAUKUNST & RAUM', ax + 17, ay + 21)

    // Geometric composition: crimson square, amber circle, cyan triangle, drafting lines
    ctx.fillStyle = '#0284c7'
    ctx.fillRect(ax + 16, ay + 38, 34, 34)
    ctx.fillStyle = '#f59e0b'
    ctx.beginPath()
    ctx.arc(ax + 64, ay + 55, 16, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#e11d48'
    ctx.beginPath()
    ctx.moveTo(ax + 90, ay + 72)
    ctx.lineTo(ax + 114, ay + 38)
    ctx.lineTo(ax + 130, ay + 72)
    ctx.closePath()
    ctx.fill()

    // Fine architectural dimension hairline
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(ax + 14, ay + 78)
    ctx.lineTo(ax + aw - 14, ay + 78)
    ctx.stroke()
    ctx.fillStyle = '#334155'
    ctx.font = '700 8px ui-monospace, monospace'
    ctx.fillText('ATELIER · LICHT · STRUKTUR', ax + 16, ay + 86)
  } else {
    // Isometric architectural wireframe cube blueprint poster
    ctx.fillStyle = '#0b1d33'
    ctx.fillRect(ax + 10, ay + 10, aw - 20, ah - 20)
    // Subtle blueprint grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)'
    ctx.lineWidth = 0.8
    for (let gx = ax + 18; gx < ax + aw - 12; gx += 12) {
      ctx.beginPath()
      ctx.moveTo(gx, ay + 12)
      ctx.lineTo(gx, ay + ah - 12)
      ctx.stroke()
    }
    for (let gy = ay + 18; gy < ay + ah - 12; gy += 12) {
      ctx.beginPath()
      ctx.moveTo(ax + 12, gy)
      ctx.lineTo(ax + aw - 12, gy)
      ctx.stroke()
    }
    // Isometric glowing cube wireframe
    const icx = ax + 46
    const icy = ay + 50
    const r = 21
    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(icx, icy - r)
    ctx.lineTo(icx + r * 0.86, icy - r * 0.5)
    ctx.lineTo(icx + r * 0.86, icy + r * 0.5)
    ctx.lineTo(icx, icy + r)
    ctx.lineTo(icx - r * 0.86, icy + r * 0.5)
    ctx.lineTo(icx - r * 0.86, icy - r * 0.5)
    ctx.closePath()
    ctx.moveTo(icx, icy)
    ctx.lineTo(icx, icy + r)
    ctx.moveTo(icx, icy)
    ctx.lineTo(icx + r * 0.86, icy - r * 0.5)
    ctx.moveTo(icx, icy)
    ctx.lineTo(icx - r * 0.86, icy - r * 0.5)
    ctx.stroke()

    ctx.fillStyle = '#e0f2fe'
    ctx.font = '800 9.5px "DIN Alternate", system-ui, sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('KUNST &', ax + 76, ay + 36)
    ctx.fillText('ARCHITEKTUR', ax + 76, ay + 48)
    ctx.fillStyle = '#38bdf8'
    ctx.font = '700 7.5px ui-monospace, monospace'
    ctx.fillText('HCU · U4', ax + 76, ay + 64)
    ctx.fillStyle = '#fde047'
    ctx.fillText('FORM → SPRINT', ax + 76, ay + 75)
  }

  // Crisp gallery glass reflection
  ctx.fillStyle = 'rgba(255,255,255,0.14)'
  ctx.beginPath()
  ctx.moveTo(ax + 7, ay + 7)
  ctx.lineTo(ax + aw * 0.48, ay + 7)
  ctx.lineTo(ax + 20, ay + ah - 7)
  ctx.lineTo(ax + 7, ay + ah - 7)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawNeonHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  angle: number,
  color: string,
): void {
  const traceHeart = () => {
    ctx.beginPath()
    ctx.moveTo(0, 14)
    ctx.bezierCurveTo(-24, -2, -26, -24, -12, -26)
    ctx.bezierCurveTo(-3, -27, 0, -18, 0, -14)
    ctx.bezierCurveTo(0, -18, 3, -27, 12, -26)
    ctx.bezierCurveTo(26, -24, 24, -2, 0, 14)
    ctx.closePath()
  }

  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(angle)
  ctx.scale(scale, scale)

  // Soft additive pink/crimson neon wall bloom
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const bloom = ctx.createRadialGradient(0, -4, 4, 0, -4, 44)
  bloom.addColorStop(0, color)
  bloom.addColorStop(0.45, color)
  bloom.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.globalAlpha = 0.42
  ctx.fillStyle = bloom
  ctx.beginPath()
  ctx.arc(0, -4, 44, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Subtle dark mounting brackets & power lead
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)'
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(0, 14)
  ctx.lineTo(0, 26)
  ctx.stroke()

  // Outer glowing neon glass tube
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.strokeStyle = color
  ctx.lineWidth = 7.5
  ctx.globalAlpha = 0.55
  traceHeart()
  ctx.stroke()

  ctx.lineWidth = 4.2
  ctx.globalAlpha = 0.95
  traceHeart()
  ctx.stroke()

  // Hot luminous white-pink inner filament core
  ctx.strokeStyle = '#fff1f7'
  ctx.lineWidth = 1.7
  ctx.globalAlpha = 1
  traceHeart()
  ctx.stroke()
  ctx.restore()
}

function drawKiezWayfindingSign(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  topLabel: string,
  bottomLabel: string,
  arrowTop: string,
  arrowBottom: string,
): void {
  ctx.save()
  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.62)'
  traceRoundedRect(ctx, x + 4, y + 6, w, h, 5)
  ctx.fill()

  // Dark Hamburg HVV exit signboard frame
  ctx.fillStyle = '#0c1b33'
  traceRoundedRect(ctx, x, y, w, h, 5)
  ctx.fill()
  ctx.strokeStyle = '#f8fafc'
  ctx.lineWidth = 2
  ctx.stroke()

  // Divider line
  ctx.fillStyle = 'rgba(248, 250, 252, 0.22)'
  ctx.fillRect(x + 8, y + h / 2, w - 16, 1.4)

  // Top row: Reeperbahn exit direction (classic HVV yellow)
  ctx.fillStyle = '#facc15'
  ctx.font = '900 13px "DIN Alternate", system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(arrowTop, x + 10, y + h * 0.27)
  ctx.fillStyle = '#fef08a'
  ctx.fillText(topLabel, x + 28, y + h * 0.27, w - 38)

  // Bottom row: Kiez-Penny direction with iconic red-yellow PENNY badge
  ctx.fillStyle = '#facc15'
  ctx.fillText(arrowBottom, x + 10, y + h * 0.74)
  ctx.fillStyle = '#dc2626'
  traceRoundedRect(ctx, x + 28, y + h * 0.74 - 9, 44, 18, 3)
  ctx.fill()
  ctx.fillStyle = '#facc15'
  ctx.font = '900 9.5px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('PENNY', x + 50, y + h * 0.74 + 0.5)

  ctx.fillStyle = '#f8fafc'
  ctx.font = '800 11.5px "DIN Alternate", system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(bottomLabel, x + 78, y + h * 0.74 + 0.5, w - 86)

  // Subtle overhead glass gloss
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.fillRect(x + 3, y + 3, w - 6, h * 0.24)
  ctx.restore()
}

function drawDomPoster(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  ride: 'riesenrad' | 'wildemaus',
): void {
  ctx.save()
  // Outer lightbox frame & shadow
  ctx.fillStyle = 'rgba(0,0,0,0.58)'
  ctx.fillRect(ax + 6, ay + 8, aw, ah)
  ctx.fillStyle = '#1e293b'
  ctx.fillRect(ax, ay, aw, ah)

  const ix = ax + 7
  const iy = ay + 7
  const iw = aw - 14
  const ih = ah - 14

  // Festive twilight carnival sky gradient
  const sky = ctx.createLinearGradient(ix, iy, ix, iy + ih)
  if (ride === 'riesenrad') {
    sky.addColorStop(0, '#0f172a')
    sky.addColorStop(0.6, '#1e1b4b')
    sky.addColorStop(1, '#4c1d95')
  } else {
    sky.addColorStop(0, '#18181b')
    sky.addColorStop(0.55, '#450a0a')
    sky.addColorStop(1, '#7c2d12')
  }
  ctx.fillStyle = sky
  ctx.fillRect(ix, iy, iw, ih)

  // Glowing top carnival banner
  ctx.fillStyle = '#dc2626'
  ctx.fillRect(ix, iy, iw, 20)
  ctx.fillStyle = '#fef08a'
  ctx.font = '900 10px "DIN Alternate", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('★ HAMBURGER DOM ★', ix + iw / 2, iy + 10.5)

  if (ride === 'riesenrad') {
    // Festive starburst fireworks in sky
    ctx.strokeStyle = '#fde047'
    ctx.lineWidth = 1.2
    for (const [fx, fy, fr] of [
      [ix + 24, iy + 36, 9],
      [ix + iw - 24, iy + 34, 8],
    ] as const) {
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4
        ctx.beginPath()
        ctx.moveTo(fx + Math.cos(ang) * 2, fy + Math.sin(ang) * 2)
        ctx.lineTo(fx + Math.cos(ang) * fr, fy + Math.sin(ang) * fr)
        ctx.stroke()
      }
    }

    // Illustrated glowing Ferris wheel (Riesenrad)
    const cx = ix + iw * 0.5
    const cy = iy + 54
    const r = 27

    // A-frame support legs
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.moveTo(cx - 18, iy + ih - 14)
    ctx.lineTo(cx, cy)
    ctx.lineTo(cx + 18, iy + ih - 14)
    ctx.stroke()

    // Wheel spokes
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)'
    ctx.lineWidth = 1.2
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI * 2) / 10
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r)
      ctx.stroke()
    }

    // Glowing concentric rims
    ctx.strokeStyle = '#facc15'
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2)
    ctx.stroke()

    // Colorful hanging gondolas around the rim
    const gondolaColors = ['#f43f5e', '#38bdf8', '#a3e635', '#f59e0b', '#e879f9']
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI * 2) / 10
      const gx = cx + Math.cos(ang) * r
      const gy = cy + Math.sin(ang) * r
      ctx.fillStyle = gondolaColors[i % gondolaColors.length]
      ctx.fillRect(gx - 3.2, gy - 1.5, 6.4, 5.5)
    }
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(cx, cy, 3.2, 0, Math.PI * 2)
    ctx.fill()

    // Bottom caption strip
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)'
    ctx.fillRect(ix, iy + ih - 16, iw, 16)
    ctx.fillStyle = '#fde047'
    ctx.font = '900 8.5px ui-monospace, monospace'
    ctx.fillText('RIESENRAD · HEILIGENGEISTFELD', ix + iw / 2, iy + ih - 7.5, iw - 8)
  } else {
    // Illustrated zig-zag "Wilde Maus" rollercoaster track & racing mouse car!
    // Steel support stilts
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)'
    ctx.lineWidth = 1.6
    for (const sx of [ix + 22, ix + 52, ix + 84, ix + 116, ix + 136]) {
      ctx.beginPath()
      ctx.moveTo(sx, iy + 38)
      ctx.lineTo(sx, iy + ih - 16)
      ctx.stroke()
    }

    // Classic hairpin zig-zag Wilde Maus steel rails
    ctx.strokeStyle = '#facc15'
    ctx.lineWidth = 3.2
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(ix + 12, iy + 36)
    ctx.lineTo(ix + 126, iy + 36)
    ctx.quadraticCurveTo(ix + 144, iy + 36, ix + 144, iy + 46)
    ctx.quadraticCurveTo(ix + 144, iy + 55, ix + 124, iy + 55)
    ctx.lineTo(ix + 28, iy + 55)
    ctx.quadraticCurveTo(ix + 10, iy + 55, ix + 10, iy + 65)
    ctx.quadraticCurveTo(ix + 10, iy + 74, ix + 30, iy + 74)
    ctx.lineTo(ix + 140, iy + 74)
    ctx.stroke()

    // Secondary red rail accent
    ctx.strokeStyle = '#ef4444'
    ctx.lineWidth = 1.4
    ctx.stroke()

    // Racing mouse rollercoaster cart zipping along the upper hairpin!
    ctx.save()
    ctx.translate(ix + 96, iy + 30)
    ctx.fillStyle = '#38bdf8'
    traceRoundedRect(ctx, -14, -7, 26, 11, 4)
    ctx.fill()
    ctx.strokeStyle = '#0f172a'
    ctx.lineWidth = 1.4
    ctx.stroke()
    // Cute mouse ears on cart front!
    ctx.fillStyle = '#f472b6'
    ctx.beginPath()
    ctx.arc(8, -8, 3.5, 0, Math.PI * 2)
    ctx.arc(3, -9, 3.2, 0, Math.PI * 2)
    ctx.fill()
    // Speed motion lines behind cart
    ctx.strokeStyle = '#fef08a'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(-19, -4)
    ctx.lineTo(-32, -4)
    ctx.moveTo(-17, 0)
    ctx.lineTo(-27, 0)
    ctx.stroke()
    ctx.restore()

    // Bottom caption strip
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)'
    ctx.fillRect(ix, iy + ih - 16, iw, 16)
    ctx.fillStyle = '#fde047'
    ctx.font = '900 8.5px ui-monospace, monospace'
    ctx.fillText('WILDE MAUS · VOLLGAS!', ix + iw / 2, iy + ih - 7.5, iw - 8)
  }

  // Festive twinkling marquee bulb dots along inner poster border
  ctx.fillStyle = '#fef9c3'
  for (let bx = ix + 6; bx < ix + iw - 4; bx += 14) {
    ctx.beginPath()
    ctx.arc(bx, iy + 2, 1.5, 0, Math.PI * 2)
    ctx.fill()
  }

  // Subtle glass reflection
  ctx.fillStyle = 'rgba(255,255,255,0.14)'
  ctx.beginPath()
  ctx.moveTo(ix, iy)
  ctx.lineTo(ix + iw * 0.45, iy)
  ctx.lineTo(ix + 18, iy + ih)
  ctx.lineTo(ix, iy + ih)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawFcspSkullStencil(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  angle: number,
): void {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(angle)
  ctx.scale(scale, scale)

  // Iconic St. Pauli brown circular backing splatter
  ctx.fillStyle = 'rgba(92, 51, 23, 0.82)'
  ctx.beginPath()
  ctx.arc(0, 0, 30, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#dc2626'
  ctx.lineWidth = 2.6
  ctx.stroke()

  // Crossbones
  ctx.strokeStyle = '#f8fafc'
  ctx.lineWidth = 4.5
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-18, 16)
  ctx.lineTo(18, -12)
  ctx.moveTo(-18, -12)
  ctx.lineTo(18, 16)
  ctx.stroke()

  // Stylized skull
  ctx.fillStyle = '#f8fafc'
  ctx.beginPath()
  ctx.arc(0, -4, 13, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillRect(-7, 4, 14, 9)
  // Eyes & teeth
  ctx.fillStyle = '#29170b'
  ctx.beginPath()
  ctx.arc(-4.5, -4, 3.2, 0, Math.PI * 2)
  ctx.arc(4.5, -4, 3.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillRect(-4, 8, 1.8, 4)
  ctx.fillRect(-0.8, 8, 1.8, 4)
  ctx.fillRect(2.4, 8, 1.8, 4)

  // FCSP lettering along bottom rim
  ctx.fillStyle = '#f8fafc'
  ctx.font = '900 8.5px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('FCSP', 0, 23)
  ctx.restore()
}

/** Pre-bakes a richly textured, heavily graffiti-covered Hamburg U-Bahn station platform once. */
export function getBakedStation(station: HamburgStation): HTMLCanvasElement {
  const cached = stationCache.get(station.id)
  if (cached) return cached

  const W = BAKE_WIDTH
  const H = BAKE_HEIGHT
  const [canvas, ctx] = makeCanvas(W, H)
  const rng = mulberry32(station.seed)
  const isHafenCity = station.id === 'hafencity'
  const isStPauli = station.id === 'st-pauli'
  const isFeldstrasse = station.id === 'feldstrasse'

  const wallTop = Math.round(H * 0.12)
  const wallBot = Math.round(H * 0.66)

  // 1. Dark arched station ceiling shadow above the wall
  const ceilGrad = ctx.createLinearGradient(0, 0, 0, wallTop + 30)
  ceilGrad.addColorStop(0, isHafenCity ? '#070b12' : '#05080d')
  ceilGrad.addColorStop(1, isHafenCity ? '#111a29' : '#111827')
  ctx.fillStyle = ceilGrad
  ctx.fillRect(0, 0, W, wallTop + 30)

  if (!isHafenCity) {
    // Overhead station pipe conduits
    for (let i = 0; i < 4; i++) {
      const py = wallTop - 16 - i * 11
      ctx.fillStyle = i % 2 === 0 ? '#1e293b' : '#0f172a'
      ctx.fillRect(0, py, W, 6)
      ctx.fillStyle = 'rgba(255,255,255,0.08)'
      ctx.fillRect(0, py, W, 1.5)
    }
  }

  // 2. Wall backing: clean architectural steel-slate cassettes for HafenCity Univ., ceramic tiles elsewhere
  if (isHafenCity) {
    const panelWall = ctx.createLinearGradient(0, wallTop, 0, wallBot)
    panelWall.addColorStop(0, '#172334')
    panelWall.addColorStop(0.5, '#1d2b3f')
    panelWall.addColorStop(1, '#121c2a')
    ctx.fillStyle = panelWall
    ctx.fillRect(0, wallTop, W, wallBot - wallTop)

    // Large architectural brushed dark-metal wall cassettes with crisp recessed joints
    const panW = 114
    const panH = 60
    for (let py = wallTop; py < wallBot; py += panH) {
      for (let px = 0; px < W; px += panW) {
        const shade = (rng() - 0.5) * 6
        const r = Math.round(28 + shade)
        const g = Math.round(42 + shade)
        const b = Math.round(62 + shade)
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`
        ctx.fillRect(px + 2, py + 2, panW - 4, panH - 4)
        // Subtle architectural top-edge highlight & lower seam shadow
        ctx.fillStyle = 'rgba(226, 232, 240, 0.06)'
        ctx.fillRect(px + 2, py + 2, panW - 4, 2)
        ctx.fillStyle = 'rgba(2, 6, 14, 0.38)'
        ctx.fillRect(px + 2, py + panH - 3, panW - 4, 2)
      }
    }

    // Minimalist architectural-art blueprint drafting arcs & subtle golden-ratio lines etched on the wall
    ctx.save()
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)'
    ctx.lineWidth = 1.4
    for (const bx of [150, 420, 800, 1180, 1450]) {
      ctx.beginPath()
      ctx.arc(bx, 395, 76, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(bx - 96, 395)
      ctx.lineTo(bx + 96, 395)
      ctx.moveTo(bx, 305)
      ctx.lineTo(bx, 485)
      ctx.stroke()
    }
    // Crisp horizontal U4 architectural accent band
    ctx.fillStyle = station.lineColor
    ctx.globalAlpha = 0.85
    ctx.fillRect(0, wallTop + 82, W, 5)
    ctx.restore()
  } else {
    ctx.fillStyle = station.grout
    ctx.fillRect(0, wallTop, W, wallBot - wallTop)

    const tileW = 38
    const tileH = 19
    const rows = Math.ceil((wallBot - wallTop) / tileH)
    const cols = Math.ceil(W / tileW) + 1

    for (let row = 0; row < rows; row++) {
      const ty = wallTop + row * tileH
      const offset = row % 2 === 0 ? 0 : -tileW * 0.5
      // Classic Hamburg upper accent tile band & lower wainscot
      const isBand = row === 4 || row === 5 || row === rows - 3
      for (let col = 0; col < cols; col++) {
        const tx = col * tileW + offset
        const base = isBand ? station.tileAlt : rng() > 0.35 ? station.tileBase : station.tileAlt
        ctx.fillStyle = jitterColor(base, rng, isBand ? 8 : 13)
        ctx.fillRect(tx + 1.4, ty + 1.4, tileW - 2.4, tileH - 2.4)

        // Top-left glossy glaze bevel highlight
        ctx.fillStyle = `rgba(255, 255, 255, ${0.04 + rng() * 0.06})`
        ctx.fillRect(tx + 1.6, ty + 1.6, tileW - 3, 2)
        // Bottom-right tile depth shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)'
        ctx.fillRect(tx + 1.6, ty + tileH - 3, tileW - 3, 2)

        // Occasional chipped/weathered tile
        if (rng() < 0.024) {
          ctx.fillStyle = 'rgba(9, 13, 20, 0.52)'
          ctx.fillRect(tx + 4 + rng() * 14, ty + 3 + rng() * 6, 8 + rng() * 10, 5 + rng() * 6)
        }
      }
    }

    // Vertical water seepage & underground grime streaks across ceramic tiles
    for (let i = 0; i < 42; i++) {
      const gx = rng() * W
      const gw = 10 + rng() * 44
      const gh = 80 + rng() * (wallBot - wallTop - 60)
      const g = ctx.createLinearGradient(0, wallTop, 0, wallTop + gh)
      g.addColorStop(0, `rgba(6, 10, 14, ${0.18 + rng() * 0.28})`)
      g.addColorStop(1, 'rgba(6, 10, 14, 0)')
      ctx.fillStyle = g
      ctx.fillRect(gx, wallTop, gw, gh)
    }

    // Horizontal weathered dark tile trim strips
    ctx.fillStyle = 'rgba(0,0,0,0.45)'
    ctx.fillRect(0, wallTop + 76, W, 6)
    ctx.fillStyle = station.lineColor
    ctx.globalAlpha = 0.72
    ctx.fillRect(0, wallTop + 81, W, 8)
    ctx.globalAlpha = 1
    ctx.fillStyle = 'rgba(0,0,0,0.45)'
    ctx.fillRect(0, wallBot - 52, W, 8)
  }

  // 3. HEAVY LAYERED HAMBURG WILDSTYLE GRAFFITI ON STATION WALL (skipped for clean HafenCity Univ.)
  if (!isHafenCity) {
    const p0 = GRAFFITI_PALETTES[station.seed % GRAFFITI_PALETTES.length]
    const p1 = GRAFFITI_PALETTES[(station.seed + 1) % GRAFFITI_PALETTES.length]
    const p2 = GRAFFITI_PALETTES[(station.seed + 2) % GRAFFITI_PALETTES.length]
    const p3 = GRAFFITI_PALETTES[(station.seed + 3) % GRAFFITI_PALETTES.length]
    const p4 = GRAFFITI_PALETTES[(station.seed + 4) % GRAFFITI_PALETTES.length]

    // Background spray-paint murals & chaotic overspray tags
    for (let i = 0; i < 16; i++) {
      const pal = GRAFFITI_PALETTES[Math.floor(rng() * GRAFFITI_PALETTES.length)]
      sprayMist(
        ctx,
        60 + rng() * (W - 120),
        wallTop + 90 + rng() * (wallBot - wallTop - 130),
        45 + rng() * 75,
        rng() > 0.5 ? pal.top : pal.halo,
        0.34,
        rng,
        40,
      )
    }

    // Big hero wildstyle pieces visible right through the left window, left door, center window, right door, right window!
    drawWildstylePiece(
      ctx,
      {
        x: 155,
        y: 385,
        text: station.graffitiWords[0],
        size: 92,
        angle: -0.07,
        fillTop: p0.top,
        fillMid: p0.mid,
        fillBot: p0.bot,
        extrude: p0.extrude,
        halo: p0.halo,
        alpha: 0.92,
      },
      rng,
    )
    drawWildstylePiece(
      ctx,
      {
        x: 410,
        y: 412,
        text: 'TARIF!',
        size: 108,
        angle: 0.04,
        fillTop: p1.top,
        fillMid: p1.mid,
        fillBot: p1.bot,
        extrude: p1.extrude,
        halo: p1.halo,
        alpha: 0.94,
      },
      rng,
    )
    drawWildstylePiece(
      ctx,
      {
        x: 800,
        y: 438,
        text: station.graffitiWords[1],
        size: 112,
        angle: -0.03,
        fillTop: p2.top,
        fillMid: p2.mid,
        fillBot: p2.bot,
        extrude: p2.extrude,
        halo: p2.halo,
        alpha: 0.86,
      },
      rng,
    )
    drawWildstylePiece(
      ctx,
      {
        x: 1185,
        y: 405,
        text: 'BIEP!',
        size: 106,
        angle: -0.06,
        fillTop: p3.top,
        fillMid: p3.mid,
        fillBot: p3.bot,
        extrude: p3.extrude,
        halo: p3.halo,
        alpha: 0.94,
      },
      rng,
    )
    drawWildstylePiece(
      ctx,
      {
        x: 1470,
        y: 385,
        text: station.graffitiWords[2],
        size: 96,
        angle: 0.07,
        fillTop: p4.top,
        fillMid: p4.mid,
        fillBot: p4.bot,
        extrude: p4.extrude,
        halo: p4.halo,
        alpha: 0.9,
      },
      rng,
    )

    // Secondary overlapping cheekier Hamburg ÖPNV spray scrawls
    drawTagScrawl(ctx, 325, 310, 'SCHWARZFAHREN = 60€', 19, -0.09, '#fde047', rng, 0.88)
    drawTagScrawl(ctx, 485, 515, 'STORY POINTS ≠ MINUTEN', 18, 0.05, '#22d3ee', rng, 0.85)
    drawTagScrawl(ctx, 700, 352, 'KEIN NETZ!', 22, -0.11, '#f472b6', rng, 0.82)
    drawTagScrawl(ctx, 935, 355, 'HVV WARTET NICHT', 17, 0.08, '#bef264', rng, 0.8)
    drawTagScrawl(ctx, 1110, 308, '9-UHR-KARTE 08:59!', 18, 0.07, '#fb923c', rng, 0.86)
    drawTagScrawl(ctx, 1275, 510, 'FRANZBRÖTCHEN > 21 SP', 17, -0.04, '#fde047', rng, 0.84)
    drawTagScrawl(ctx, 120, 468, 'SCANN MICH!', 18, 0.1, '#38bdf8', rng, 0.82)
    drawTagScrawl(ctx, 1460, 470, 'NÄCHSTER HALT: PROD', 15, -0.07, '#f472b6', rng, 0.82)

    // Stencils: iconic grumpy Hamburg seagull holding a ticket + St. Pauli anchors
    drawStencilSeagull(ctx, 315, 488, 1.05, -0.08)
    drawStencilSeagull(ctx, 1300, 326, 0.92, 0.09)
    drawStencilAnchor(ctx, 515, 328, 0.85, '#f43f5e')
    drawStencilAnchor(ctx, 1085, 470, 0.95, '#38bdf8')

    // Extra Feldstraße football / Millerntor street-art tags & FCSP skull stencils
    if (isFeldstrasse) {
      // Brown-white-red FC St. Pauli spray stripes along wall
      ctx.save()
      ctx.globalAlpha = 0.68
      ctx.fillStyle = '#5c3317'
      ctx.fillRect(0, wallBot - 76, W, 8)
      ctx.fillStyle = '#f8fafc'
      ctx.fillRect(0, wallBot - 68, W, 6)
      ctx.fillStyle = '#dc2626'
      ctx.fillRect(0, wallBot - 62, W, 8)
      ctx.restore()

      drawTagScrawl(ctx, 488, 434, 'MILLERNTOR!', 24, -0.08, '#f8fafc', rng, 0.94)
      drawTagScrawl(ctx, 668, 298, 'FCSP 1910', 22, 0.06, '#f8fafc', rng, 0.92)
      drawTagScrawl(ctx, 932, 304, 'FORZA ST. PAULI', 19, -0.06, '#ef4444', rng, 0.92)
      drawTagScrawl(ctx, 1112, 438, 'MILLERNTOR →', 20, 0.05, '#fde047', rng, 0.92)
      drawTagScrawl(ctx, 132, 295, 'FCSP!', 24, -0.1, '#f8fafc', rng, 0.92)
      drawTagScrawl(ctx, 1472, 295, 'MILLERNTOR', 18, 0.09, '#ef4444', rng, 0.92)

      drawFcspSkullStencil(ctx, 495, 344, 0.88, -0.1)
      drawFcspSkullStencil(ctx, 1098, 344, 0.88, 0.1)
    }
  }

  // 4. Station advertisement lightboxes (architecture exhibition frames at HafenCity Univ.)
  const drawAdBox = (ax: number, ay: number, aw: number, ah: number, title: string, copy: string) => {
    ctx.save()
    ctx.fillStyle = 'rgba(0,0,0,0.55)'
    ctx.fillRect(ax + 6, ay + 8, aw, ah)
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(ax, ay, aw, ah)
    const posterGrad = ctx.createLinearGradient(ax, ay, ax, ay + ah)
    posterGrad.addColorStop(0, '#fef3c7')
    posterGrad.addColorStop(1, '#e2e8f0')
    ctx.fillStyle = posterGrad
    ctx.fillRect(ax + 7, ay + 7, aw - 14, ah - 14)
    // Header stripe
    ctx.fillStyle = '#dc2626'
    ctx.fillRect(ax + 7, ay + 7, aw - 14, 24)
    ctx.fillStyle = '#fef9c3'
    ctx.font = '900 12px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(title, ax + aw / 2, ay + 19)
    // Body copy wrapped lightly
    ctx.fillStyle = '#0f172a'
    ctx.font = '800 11px system-ui, sans-serif'
    const words = copy.split(' ')
    const mid = Math.ceil(words.length / 2)
    ctx.fillText(words.slice(0, mid).join(' '), ax + aw / 2, ay + 52, aw - 22)
    ctx.fillText(words.slice(mid).join(' '), ax + aw / 2, ay + 68, aw - 22)
    // Cheeky spray tag across the glass corner
    drawTagScrawl(ctx, ax + aw - 28, ay + ah - 18, 'NOPE', 14, -0.25, '#e11d48', rng, 0.85)
    // Glass sheen
    ctx.fillStyle = 'rgba(255,255,255,0.22)'
    ctx.beginPath()
    ctx.moveTo(ax + 7, ay + 7)
    ctx.lineTo(ax + aw * 0.55, ay + 7)
    ctx.lineTo(ax + 24, ay + ah - 7)
    ctx.lineTo(ax + 7, ay + ah - 7)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
  if (isHafenCity) {
    drawHafenCityExhibitionPoster(ctx, 294, 298, 152, 100, 'bauhaus')
    drawHafenCityExhibitionPoster(ctx, 1154, 298, 152, 100, 'wireframe')
  } else if (isStPauli) {
    // Authentic Kiez exit wayfinding signs to Reeperbahn & Kiez-Penny + shifted ad lightboxes
    drawKiezWayfindingSign(ctx, 294, 250, 212, 58, 'Reeperbahn', 'Kiez-Penny (24/7)', '←', '→')
    drawKiezWayfindingSign(ctx, 1094, 250, 212, 58, 'Reeperbahn · Kiez', 'Kiez-Penny', '↗', '←')
    drawAdBox(294, 326, 148, 96, station.adTitle, station.adCopy)
    drawAdBox(1158, 326, 148, 96, 'KIEZ-TIPP', 'Erst zum Penny, dann Sprint-Review!')

    // Glowing Kiez neon hearts visible through all windows and open doors
    drawNeonHeart(ctx, 130, 300, 1.05, -0.1, '#ff2e93')
    drawNeonHeart(ctx, 488, 358, 0.92, 0.12, '#ff3b5c')
    drawNeonHeart(ctx, 646, 308, 0.95, -0.08, '#ff2e93')
    drawNeonHeart(ctx, 954, 308, 0.95, 0.08, '#e879f9')
    drawNeonHeart(ctx, 1112, 358, 0.92, -0.12, '#ff3b5c')
    drawNeonHeart(ctx, 1472, 300, 1.05, 0.1, '#ff2e93')
  } else if (isFeldstrasse) {
    // Hamburger DOM funfair posters: Riesenrad & Wilde Maus right through the open doors!
    drawDomPoster(ctx, 286, 276, 166, 116, 'riesenrad')
    drawDomPoster(ctx, 1148, 276, 166, 116, 'wildemaus')
  } else {
    drawAdBox(294, 286, 148, 96, station.adTitle, station.adCopy)
    drawAdBox(1158, 286, 148, 96, 'ABONNIEREN?', 'Großbereich AB jetzt auch für Bugs.')
  }

  // 5. Platform benches & battered trash bin sitting against the far wall
  const drawBench = (bx: number, by: number, bw: number) => {
    ctx.save()
    // Shadow beneath bench
    ctx.fillStyle = 'rgba(0,0,0,0.58)'
    ctx.fillRect(bx + 4, by + 32, bw - 2, 16)
    // Iron legs
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(bx + 12, by + 16, 10, 26)
    ctx.fillRect(bx + bw - 22, by + 16, 10, 26)
    // Wooden slats
    for (let s = 0; s < 3; s++) {
      ctx.fillStyle = s === 0 ? '#92400e' : s === 1 ? '#78350f' : '#5c280b'
      ctx.fillRect(bx, by + s * 6, bw, 5)
    }
    // Backrest slat
    ctx.fillStyle = isHafenCity ? '#334155' : '#7c2d12'
    ctx.fillRect(bx + 2, by - 16, bw - 4, 12)
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(bx + 14, by - 16, 6, 32)
    ctx.fillRect(bx + bw - 20, by - 16, 6, 32)
    if (!isHafenCity) {
      drawSticker(ctx, bx + bw * 0.35, by - 10, 22, 10, -0.08, '#facc15', '#111827', 'U3')
      drawSticker(ctx, bx + bw * 0.72, by - 9, 26, 10, 0.1, '#22d3ee', '#083344', 'MOIN')
    }
    ctx.restore()
  }
  drawBench(336, wallBot - 36, 142)
  drawBench(1108, wallBot - 36, 142)

  // Perforated metal trash bin
  const drawBin = (bx: number, by: number) => {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'
    ctx.fillRect(bx + 5, by + 40, 34, 10)
    ctx.fillStyle = isHafenCity ? '#475569' : '#334155'
    ctx.fillRect(bx, by, 34, 44)
    ctx.fillStyle = isHafenCity ? '#0098a1' : '#dc2626'
    ctx.fillRect(bx - 2, by, 38, 9)
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(bx + 5, by + 14, 24, 6)
    if (!isHafenCity) {
      drawSticker(ctx, bx + 17, by + 30, 24, 11, -0.12, '#f472b6', '#111827', 'MÜLL')
    }
  }
  drawBin(498, wallBot - 42)
  drawBin(1268, wallBot - 42)

  // 6. Riveted heavy industrial steel I-beam support pillars casting shadows on the tiles
  const pillars = [24, 246, 560, 1038, 1344, 1556]
  for (const px of pillars) {
    const pw = 34
    // Cast shadow onto the tiled wall behind
    const sh = ctx.createLinearGradient(px + pw, 0, px + pw + 36, 0)
    sh.addColorStop(0, isHafenCity ? 'rgba(0,0,0,0.42)' : 'rgba(0,0,0,0.62)')
    sh.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = sh
    ctx.fillRect(px + pw, wallTop, 36, wallBot - wallTop)

    // Pillar metallic gradient
    const pg = ctx.createLinearGradient(px, 0, px + pw, 0)
    pg.addColorStop(0, isHafenCity ? '#475569' : '#3b4859')
    pg.addColorStop(0.28, station.pillarColor)
    pg.addColorStop(0.75, '#0f151e')
    pg.addColorStop(1, '#263241')
    ctx.fillStyle = pg
    ctx.fillRect(px, wallTop - 16, pw, wallBot - wallTop + 26)

    if (isHafenCity) {
      // Sleek vertical architectural edge light strip
      ctx.fillStyle = 'rgba(226, 232, 240, 0.18)'
      ctx.fillRect(px + 3, wallTop - 12, 2, wallBot - wallTop + 18)
    } else {
      // Rivets
      ctx.fillStyle = 'rgba(255,255,255,0.22)'
      for (let ry = wallTop + 14; ry < wallBot; ry += 34) {
        ctx.beginPath()
        ctx.arc(px + 6, ry, 2, 0, Math.PI * 2)
        ctx.arc(px + pw - 6, ry, 2, 0, Math.PI * 2)
        ctx.fill()
      }

      // Yellow-black hazard stripes near pillar foot
      ctx.save()
      ctx.beginPath()
      ctx.rect(px, wallBot - 44, pw, 44)
      ctx.clip()
      ctx.fillStyle = '#eab308'
      ctx.fillRect(px, wallBot - 44, pw, 44)
      ctx.strokeStyle = '#111827'
      ctx.lineWidth = 7
      for (let sy = -30; sy < 70; sy += 16) {
        ctx.beginPath()
        ctx.moveTo(px - 6, wallBot - 44 + sy)
        ctx.lineTo(px + pw + 6, wallBot - 24 + sy)
        ctx.stroke()
      }
      ctx.restore()

      // Stickers slapped onto every pillar
      if (isFeldstrasse) {
        drawSticker(ctx, px + pw / 2, wallTop + 165 + (rng() - 0.5) * 45, 30, 16, (rng() - 0.5) * 0.4, '#5c3317', '#f8fafc', 'FCSP')
        drawSticker(ctx, px + pw / 2, wallTop + 265 + (rng() - 0.5) * 45, 30, 15, (rng() - 0.5) * 0.4, '#dc2626', '#f8fafc', '1910')
      } else {
        drawSticker(ctx, px + pw / 2, wallTop + 165 + (rng() - 0.5) * 45, 28, 16, (rng() - 0.5) * 0.4, '#facc15', '#111827', 'HH')
        drawSticker(ctx, px + pw / 2, wallTop + 265 + (rng() - 0.5) * 45, 28, 15, (rng() - 0.5) * 0.4, '#ef4444', '#ffffff', '60€')
      }
    }
  }

  // 7. Iconic hanging enameled Hamburg U-Bahn station signs (placed neatly inside door & center bays)
  const drawStationSign = (sx: number, sy: number, sw: number, sh: number, large: boolean) => {
    ctx.save()
    // Steel suspension chains
    ctx.strokeStyle = '#64748b'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(sx - sw * 0.36, 0)
    ctx.lineTo(sx - sw * 0.36, sy - sh / 2)
    ctx.moveTo(sx + sw * 0.36, 0)
    ctx.lineTo(sx + sw * 0.36, sy - sh / 2)
    ctx.stroke()

    // Drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.65)'
    traceRoundedRect(ctx, sx - sw / 2 + 5, sy - sh / 2 + 7, sw, sh, 6)
    ctx.fill()

    // Enameled sign plate
    ctx.fillStyle = station.signBg
    traceRoundedRect(ctx, sx - sw / 2, sy - sh / 2, sw, sh, 6)
    ctx.fill()
    ctx.strokeStyle = station.signBorder
    ctx.lineWidth = large ? 3 : 2.2
    ctx.stroke()

    // Line badge pill on the left
    const bw = large ? 48 : 34
    const bh = large ? 30 : 22
    const bx = sx - sw / 2 + (large ? 14 : 10)
    ctx.fillStyle = station.lineColor
    traceRoundedRect(ctx, bx, sy - bh / 2, bw, bh, 4)
    ctx.fill()
    ctx.fillStyle = station.lineText
    ctx.font = `900 ${large ? 18 : 13}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(station.line, bx + bw / 2, sy + 1)

    // Station name
    ctx.fillStyle = '#f8fafc'
    ctx.font = `900 ${large ? 25 : 16}px "DIN Alternate", system-ui, sans-serif`
    ctx.textAlign = 'left'
    ctx.fillText(station.name, bx + bw + (large ? 14 : 9), sy + 1, sw - bw - 34)

    // Glossy enamel highlight strip along top
    ctx.fillStyle = 'rgba(255,255,255,0.16)'
    ctx.fillRect(sx - sw / 2 + 4, sy - sh / 2 + 3, sw - 8, sh * 0.32)
    ctx.restore()
  }
  const signSideY = isHafenCity ? 248 : 210
  const signCenterY = isHafenCity ? 244 : 206
  drawStationSign(404, signSideY, 212, 42, false)
  drawStationSign(1196, signSideY, 212, 42, false)
  drawStationSign(800, signCenterY, 300, 50, true)

  // 8. Damp speckled concrete platform floor with reflected graffiti/lamp light pools + tactile yellow line
  const floorGrad = ctx.createLinearGradient(0, wallBot, 0, H * 0.78)
  floorGrad.addColorStop(0, '#10151c')
  floorGrad.addColorStop(0.5, '#1d2632')
  floorGrad.addColorStop(1, '#263140')
  ctx.fillStyle = floorGrad
  ctx.fillRect(0, wallBot, W, H - wallBot)

  // Overhead lamps: iconic giant colorful suspended light cubes for HafenCity Univ., classic tubes elsewhere
  if (isHafenCity) {
    const hcuCubes: readonly [number, number, string, string, string][] = [
      [130, 178, '#7dd3fc', '#0ea5e9', '#0369a1'], // Cyan
      [402, 134, '#f9a8d4', '#ec4899', '#9d174d'], // Magenta
      [668, 146, '#fde68a', '#f59e0b', '#b45309'], // Warm Gold
      [932, 146, '#6ee7b7', '#10b981', '#047857'], // Emerald
      [1198, 134, '#d8b4fe', '#a855f7', '#6b21a8'], // Violet
      [1470, 178, '#fda4af', '#f43f5e', '#9f1239'], // Coral
    ]
    for (const [cx, topY, cLight, cMid, cDeep] of hcuCubes) {
      drawHafenCityLightCube(ctx, cx, topY, 114, 72, cLight, cMid, cDeep, wallBot)
    }
  } else {
    // Wet lamp reflections shimmering on platform floor
    const lampXs = [140, 410, 680, 920, 1190, 1460]
    for (const lx of lampXs) {
      // Overhead fluorescent lamp housing & bright warm/colored wall-wash pool
      const wash = ctx.createRadialGradient(lx, wallTop + 20, 10, lx, wallTop + 170, 290)
      wash.addColorStop(0, station.lampWarm)
      wash.addColorStop(0.28, station.ambientTint)
      wash.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = 0.5
      ctx.fillStyle = wash
      ctx.fillRect(lx - 300, wallTop - 10, 600, wallBot - wallTop + 80)

      // Wet floor specular puddle reflection
      const refl = ctx.createRadialGradient(lx, wallBot + 36, 6, lx, wallBot + 36, 130)
      refl.addColorStop(0, station.lampWarm)
      refl.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.globalAlpha = 0.28
      ctx.fillStyle = refl
      ctx.fillRect(lx - 140, wallBot, 280, 90)
      ctx.restore()

      // Glowing overhead fixture tube
      ctx.fillStyle = '#0f172a'
      ctx.fillRect(lx - 58, wallTop - 6, 116, 14)
      ctx.fillStyle = '#fffbeb'
      ctx.fillRect(lx - 50, wallTop + 1, 100, 6)
    }
  }

  // Yellow tactile safety warning strip near edge of platform
  ctx.fillStyle = '#ca8a04'
  ctx.fillRect(0, wallBot + 36, W, 11)
  ctx.fillStyle = 'rgba(0,0,0,0.32)'
  for (let tx = 0; tx < W; tx += 14) {
    ctx.fillRect(tx, wallBot + 38, 6, 7)
  }

  // Dramatic vignette/AO at top & bottom of station wall
  const topAO = ctx.createLinearGradient(0, wallTop, 0, wallTop + 95)
  topAO.addColorStop(0, 'rgba(0,0,0,0.72)')
  topAO.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = topAO
  ctx.fillRect(0, wallTop, W, 95)

  const botAO = ctx.createLinearGradient(0, wallBot - 65, 0, wallBot + 14)
  botAO.addColorStop(0, 'rgba(0,0,0,0)')
  botAO.addColorStop(0.82, 'rgba(0,0,0,0.7)')
  botAO.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = botAO
  ctx.fillRect(0, wallBot - 65, W, 79)

  addSurfaceNoise(ctx, 0, wallTop, W, H * 0.68, rng, isHafenCity ? 1100 : 3400, isHafenCity ? 0.025 : 0.055)

  stationCache.set(station.id, canvas)
  return canvas
}

/** Pre-bakes a horizontally seamless dark concrete graffiti-covered Hamburg subway tunnel loop. */
export function getBakedTunnel(): BakedTunnel {
  if (tunnelCache) return tunnelCache

  const W = BAKE_WIDTH
  const H = BAKE_HEIGHT
  const [canvas, ctx] = makeCanvas(W, H)
  const rng = mulberry32(9001)

  // Deep damp concrete tunnel wall backing
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#020408')
  bg.addColorStop(0.22, '#0a0f17')
  bg.addColorStop(0.52, '#111824')
  bg.addColorStop(0.75, '#070a10')
  bg.addColorStop(1, '#020306')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // Horizontal concrete casting seams
  for (let sy = 140; sy < 680; sy += 66) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'
    ctx.fillRect(0, sy, W, 4)
    ctx.fillStyle = 'rgba(255,255,255,0.03)'
    ctx.fillRect(0, sy + 4, W, 2)
  }

  // Raw glowing underground tunnel graffiti murals painted across the concrete!
  drawWildstylePiece(
    ctx,
    {
      x: 290,
      y: 385,
      text: 'TUNNEL',
      size: 98,
      angle: -0.04,
      fillTop: '#38bdf8',
      fillMid: '#e2e8f0',
      fillBot: '#0284c7',
      extrude: '#030712',
      halo: '#f43f5e',
      alpha: 0.72,
    },
    rng,
  )
  drawWildstylePiece(
    ctx,
    {
      x: 840,
      y: 410,
      text: 'HH-U3',
      size: 112,
      angle: 0.03,
      fillTop: '#facc15',
      fillMid: '#fb923c',
      fillBot: '#dc2626',
      extrude: '#09050f',
      halo: '#22d3ee',
      alpha: 0.68,
    },
    rng,
  )
  drawWildstylePiece(
    ctx,
    {
      x: 1330,
      y: 378,
      text: 'FAST!',
      size: 102,
      angle: -0.05,
      fillTop: '#e879f9',
      fillMid: '#f472b6',
      fillBot: '#9333ea',
      extrude: '#09050f',
      halo: '#bef264',
      alpha: 0.7,
    },
    rng,
  )
  drawTagScrawl(ctx, 565, 340, 'KEIN WLAN!', 24, -0.08, '#fde047', rng, 0.65)
  drawTagScrawl(ctx, 1085, 325, 'VOLLGAS!', 26, 0.06, '#22d3ee', rng, 0.65)

  // Evenly spaced vertical structural tunnel concrete ribs (divides W=1600 cleanly -> seamless!)
  const ribCount = 10
  const ribStep = W / ribCount
  for (let i = 0; i < ribCount; i++) {
    const rx = i * ribStep
    // Soft right shadow
    const sh = ctx.createLinearGradient(rx + 26, 0, rx + 76, 0)
    sh.addColorStop(0, 'rgba(0,0,0,0.82)')
    sh.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = sh
    ctx.fillRect(rx + 26, 0, 50, H)

    // Rib face
    const rg = ctx.createLinearGradient(rx, 0, rx + 26, 0)
    rg.addColorStop(0, '#070a10')
    rg.addColorStop(0.35, '#1d2735')
    rg.addColorStop(0.8, '#0f1621')
    rg.addColorStop(1, '#04060a')
    ctx.fillStyle = rg
    ctx.fillRect(rx, 0, 26, H)

    // Rusty iron bolts along the arch rib
    ctx.fillStyle = '#475569'
    for (let by = 140; by < 680; by += 74) {
      ctx.beginPath()
      ctx.arc(rx + 13, by, 3, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Bundles of heavy sagging black power cables running strictly seamless from x=0 to x=W
  const cableYs = [228, 240, 255, 512, 526, 540]
  for (let c = 0; c < cableYs.length; c++) {
    const baseY = cableYs[c]
    const sag = c % 2 === 0 ? 11 : 7
    ctx.strokeStyle = '#030508'
    ctx.lineWidth = c % 3 === 0 ? 7 : 5
    ctx.beginPath()
    for (let i = 0; i < ribCount; i++) {
      const x0 = i * ribStep + 13
      const x1 = (i + 1) * ribStep + 13
      if (i === 0) ctx.moveTo(x0 - ribStep, baseY)
      ctx.quadraticCurveTo((x0 + x1) / 2 - ribStep, baseY + sag, x1 - ribStep, baseY)
      ctx.quadraticCurveTo((x0 + x1) / 2, baseY + sag, x1, baseY)
    }
    ctx.stroke()

    // Faint damp metallic highlight ridge on upper edge of cable
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  // Occasional small white kilometer marker plate & green/red tunnel signal light
  ctx.fillStyle = '#e2e8f0'
  ctx.fillRect(682, 460, 44, 24)
  ctx.fillStyle = '#0f172a'
  ctx.font = '900 13px ui-monospace, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('3,4', 704, 472)

  // Glowing emergency bulkhead lamps (exact normalized X stored for live volumetric light sweeps!)
  const lampPositions = [0.15, 0.45, 0.75]
  const lampColors = ['#ffb547', '#7dd3fc', '#ffb547']
  for (let i = 0; i < lampPositions.length; i++) {
    const lx = lampPositions[i] * W
    const ly = 285
    const col = lampColors[i]

    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const halo = ctx.createRadialGradient(lx, ly, 4, lx, ly, 215)
    halo.addColorStop(0, col)
    halo.addColorStop(0.22, i === 1 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(255, 168, 52, 0.38)')
    halo.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = halo
    ctx.fillRect(lx - 220, ly - 220, 440, 440)
    ctx.restore()

    // Caged lamp housing
    ctx.fillStyle = '#1e293b'
    traceRoundedRect(ctx, lx - 22, ly - 10, 44, 20, 6)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    traceRoundedRect(ctx, lx - 16, ly - 5, 32, 10, 4)
    ctx.fill()
  }

  addSurfaceNoise(ctx, 0, 100, W, 620, rng, 4200, 0.06)

  tunnelCache = { canvas, lampPositions, lampColors }
  return tunnelCache
}

/** Pre-bakes a matching pair of sliding DT5 steel subway doors with transparent glass windows and split-seam graffiti. */
export function getBakedDoors(): BakedDoors {
  if (doorsCache) return doorsCache

  const totalW = Math.round(WAGON_OPENINGS.leftDoor.w * BAKE_WIDTH)
  const h = Math.round(WAGON_OPENINGS.leftDoor.h * BAKE_HEIGHT)
  const halfW = Math.ceil(totalW / 2)

  // Paint the full CLOSED double-door pair first so our wildstyle graffiti splits cleanly when opening!
  const [pair, ctx] = makeCanvas(halfW * 2, h)
  const rng = mulberry32(4242)

  // Brushed dark steel + iconic Hamburg Hochbahn DT5 crimson-red interior door trim
  const doorGrad = ctx.createLinearGradient(0, 0, 0, h)
  doorGrad.addColorStop(0, '#881337')
  doorGrad.addColorStop(0.1, '#9f1239')
  doorGrad.addColorStop(0.55, '#6b1025')
  doorGrad.addColorStop(0.86, '#3f0c18')
  doorGrad.addColorStop(1, '#1f070d')
  ctx.fillStyle = doorGrad
  ctx.fillRect(0, 0, halfW * 2, h)

  // Lower brushed stainless steel kickplate panels
  const steelGrad = ctx.createLinearGradient(0, h * 0.56, halfW * 2, h)
  steelGrad.addColorStop(0, '#27313f')
  steelGrad.addColorStop(0.5, '#3b485a')
  steelGrad.addColorStop(1, '#1c2430')
  ctx.fillStyle = steelGrad
  ctx.fillRect(8, h * 0.56, halfW - 14, h * 0.42)
  ctx.fillRect(halfW + 6, h * 0.56, halfW - 14, h * 0.42)

  // Fine horizontal metallic brush scratches
  ctx.fillStyle = 'rgba(255,255,255,0.035)'
  for (let i = 0; i < 160; i++) {
    ctx.fillRect(rng() * halfW * 2, rng() * h, 18 + rng() * 65, 1)
  }

  // BOLD GRAFFITI PIECE SPANNING BOTH DOOR LEAVES (splits dramatically in two when doors slide open!)
  drawWildstylePiece(
    ctx,
    {
      x: halfW,
      y: h * 0.76,
      text: 'ZACK!',
      size: 62,
      angle: -0.05,
      fillTop: '#fde047',
      fillMid: '#22d3ee',
      fillBot: '#f472b6',
      extrude: '#090d14',
      halo: '#f97316',
      alpha: 0.9,
    },
    rng,
  )
  drawTagScrawl(ctx, halfW * 0.5, h * 0.92, 'MOIN', 18, 0.08, '#bef264', rng, 0.8)
  drawTagScrawl(ctx, halfW * 1.5, h * 0.91, 'U3 HH', 17, -0.09, '#38bdf8', rng, 0.8)

  // Yellow "NICHT ANLEHNEN" safety warning stickers
  drawSticker(ctx, halfW * 0.48, h * 0.52, 74, 20, -0.02, '#facc15', '#111827', 'NICHT ANLEHNEN')
  drawSticker(ctx, halfW * 1.52, h * 0.52, 74, 20, 0.02, '#facc15', '#111827', 'TÜR SCHLIESST')
  drawSticker(ctx, halfW * 0.34, h * 0.64, 34, 15, -0.18, '#f43f5e', '#ffffff', '60€!')

  // Center black rubber pinch-safety door gaskets
  ctx.fillStyle = '#090d14'
  ctx.fillRect(halfW - 7, 0, 14, h)
  ctx.fillStyle = 'rgba(255,255,255,0.16)'
  ctx.fillRect(halfW - 6, 0, 1.5, h)
  ctx.fillRect(halfW + 4.5, 0, 1.5, h)
  // Tiny split seam line
  ctx.fillStyle = '#000000'
  ctx.fillRect(halfW - 1, 0, 2, h)

  // Recessed silver grab handles
  for (const hx of [halfW - 24, halfW + 14]) {
    ctx.fillStyle = '#111827'
    traceRoundedRect(ctx, hx, h * 0.46, 10, 44, 4)
    ctx.fill()
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  // Cut out transparent rounded glass windows inside each door leaf so station & tunnel shine through!
  const winPadX = 20
  const winW = halfW - winPadX * 2 + 2
  const winY = Math.round(h * 0.09)
  const winH = Math.round(h * 0.38)
  const windows = [
    { x: winPadX - 4, y: winY, w: winW, h: winH },
    { x: halfW + winPadX + 2, y: winY, w: winW, h: winH },
  ]

  for (const w of windows) {
    // Dark rubber gasket rim
    ctx.fillStyle = '#0a0e16'
    traceRoundedRect(ctx, w.x - 6, w.y - 6, w.w + 12, w.h + 12, 18)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'
    ctx.lineWidth = 1.5
    ctx.stroke()

    // Punch transparent aperture
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    traceRoundedRect(ctx, w.x, w.y, w.w, w.h, 13)
    ctx.fill()
    ctx.restore()

    // Subtle tinted glass edge reflection + faint scratchiti tag on pane corner
    ctx.save()
    traceRoundedRect(ctx, w.x, w.y, w.w, w.h, 13)
    ctx.clip()
    const glass = ctx.createLinearGradient(w.x, w.y, w.x + w.w, w.y + w.h)
    glass.addColorStop(0, 'rgba(186, 230, 253, 0.14)')
    glass.addColorStop(0.42, 'rgba(15, 23, 42, 0.04)')
    glass.addColorStop(1, 'rgba(15, 23, 42, 0.22)')
    ctx.fillStyle = glass
    ctx.fillRect(w.x, w.y, w.w, w.h)
    // Diagonal reflection streak
    ctx.fillStyle = 'rgba(255,255,255,0.08)'
    ctx.beginPath()
    ctx.moveTo(w.x + 6, w.y)
    ctx.lineTo(w.x + 28, w.y)
    ctx.lineTo(w.x - 8, w.y + w.h)
    ctx.lineTo(w.x - 24, w.y + w.h)
    ctx.closePath()
    ctx.fill()
    // Subtle scratchiti etched in lower glass corner
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'
    ctx.lineWidth = 1.1
    ctx.font = 'italic 700 13px cursive'
    ctx.strokeText('HH*', w.x + 12, w.y + w.h - 14)
    ctx.restore()
  }

  // Split closed pair cleanly into left & right sliding door halves
  const [left, lctx] = makeCanvas(halfW, h)
  lctx.drawImage(pair, 0, 0, halfW, h, 0, 0, halfW, h)

  const [right, rctx] = makeCanvas(halfW, h)
  rctx.drawImage(pair, halfW, 0, halfW, h, 0, 0, halfW, h)

  doorsCache = { left, right }
  return doorsCache
}

/** Pre-bakes the DT5-inspired Hamburg U-Bahn wagon interior cutaway with exact transparent window/door portals. */
export function getBakedWagonInterior(): HTMLCanvasElement {
  if (wagonCache) return wagonCache

  const W = BAKE_WIDTH
  const H = BAKE_HEIGHT
  const [canvas, ctx] = makeCanvas(W, H)
  const rng = mulberry32(1912) // 1912 = opening year of the Hamburg Hochbahn!

  const ceilY = Math.round(WAGON_OPENINGS.ceilingY * H)
  const floorY = Math.round(WAGON_OPENINGS.floorY * H)

  // 1. Main interior wall panels (dark brushed steel + muted industrial charcoal-slate)
  const wallGrad = ctx.createLinearGradient(0, ceilY, 0, floorY)
  wallGrad.addColorStop(0, '#1e2736')
  wallGrad.addColorStop(0.18, '#283446')
  wallGrad.addColorStop(0.58, '#1e2837')
  wallGrad.addColorStop(0.86, '#151c27')
  wallGrad.addColorStop(1, '#0d121a')
  ctx.fillStyle = wallGrad
  ctx.fillRect(0, ceilY, W, floorY - ceilY)

  // Iconic subtle crimson DT5 horizontal accent strip beneath windows
  const bandGrad = ctx.createLinearGradient(0, H * 0.54, 0, H * 0.585)
  bandGrad.addColorStop(0, '#9f1239')
  bandGrad.addColorStop(1, '#4c0519')
  ctx.fillStyle = bandGrad
  ctx.fillRect(0, H * 0.54, W, H * 0.042)

  // Brushed horizontal metallic wall micro-scratches & panel seams
  ctx.fillStyle = 'rgba(255,255,255,0.03)'
  for (let i = 0; i < 650; i++) {
    ctx.fillRect(rng() * W, ceilY + rng() * (floorY - ceilY), 30 + rng() * 140, 1.1)
  }
  const seamXs = [0.154, 0.351, 0.649, 0.846]
  for (const sx of seamXs) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'
    ctx.fillRect(sx * W, ceilY, 3, floorY - ceilY)
    ctx.fillStyle = 'rgba(255,255,255,0.09)'
    ctx.fillRect(sx * W + 3, ceilY, 1.5, floorY - ceilY)
  }

  // 2. Curved vaulted brushed-steel ceiling with louver grilles & recessed fluorescent strips
  const ceilGrad = ctx.createLinearGradient(0, 0, 0, ceilY)
  ceilGrad.addColorStop(0, '#070a10')
  ceilGrad.addColorStop(0.42, '#131b27')
  ceilGrad.addColorStop(0.84, '#243041')
  ceilGrad.addColorStop(1, '#0d121a')
  ctx.fillStyle = ceilGrad
  ctx.fillRect(0, 0, W, ceilY + 8)

  // Ceiling panel curve shadow & ventilation slats
  ctx.fillStyle = 'rgba(0,0,0,0.5)'
  ctx.fillRect(0, ceilY - 6, W, 10)
  for (let vx = 40; vx < W - 40; vx += 240) {
    ctx.fillStyle = '#090d14'
    traceRoundedRect(ctx, vx, 24, 150, 14, 3)
    ctx.fill()
    ctx.fillStyle = 'rgba(148,163,184,0.16)'
    for (let s = 0; s < 14; s++) ctx.fillRect(vx + 8 + s * 10, 27, 4, 8)
  }

  // Dual recessed warm-white ceiling LED light fixtures
  const ledBands = [
    [55, 290],
    [390, 620],
    [710, 890],
    [980, 1210],
    [1310, 1545],
  ] as const
  for (const [x0, x1] of ledBands) {
    ctx.fillStyle = '#0a0e16'
    traceRoundedRect(ctx, x0 - 6, 58, x1 - x0 + 12, 18, 6)
    ctx.fill()
    const lg = ctx.createLinearGradient(0, 60, 0, 74)
    lg.addColorStop(0, '#fffbeb')
    lg.addColorStop(0.6, '#fef3c7')
    lg.addColorStop(1, '#fbbf24')
    ctx.fillStyle = lg
    traceRoundedRect(ctx, x0, 61, x1 - x0, 11, 4)
    ctx.fill()
  }

  // Mini glowing Hamburg U-Bahn dot-line route strip above both door portals
  const drawRouteStrip = (rx: number, ry: number, rw: number) => {
    ctx.save()
    ctx.fillStyle = '#0b1220'
    traceRoundedRect(ctx, rx, ry, rw, 22, 4)
    ctx.fill()
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 1.4
    ctx.stroke()
    ctx.strokeStyle = '#facc15'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(rx + 20, ry + 11)
    ctx.lineTo(rx + rw - 20, ry + 11)
    ctx.stroke()
    for (let d = 0; d < 8; d++) {
      const dx = rx + 20 + (d / 7) * (rw - 40)
      ctx.fillStyle = d % 3 === 0 ? '#ef4444' : '#fef9c3'
      ctx.beginPath()
      ctx.arc(dx, ry + 11, 3.6, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
  drawRouteStrip(WAGON_OPENINGS.leftDoor.x * W + 16, ceilY - 34, WAGON_OPENINGS.leftDoor.w * W - 32)
  drawRouteStrip(WAGON_OPENINGS.rightDoor.x * W + 16, ceilY - 34, WAGON_OPENINGS.rightDoor.w * W - 32)

  // Overhead horizontal yellow handrail bar with dangling black rubber straps
  const barY = ceilY - 8
  const barGrad = ctx.createLinearGradient(0, barY - 4, 0, barY + 5)
  barGrad.addColorStop(0, '#fef08a')
  barGrad.addColorStop(0.5, '#eab308')
  barGrad.addColorStop(1, '#713f12')
  ctx.fillStyle = barGrad
  ctx.fillRect(0, barY - 3, W, 7)

  const strapXs = [110, 210, 440, 560, 1040, 1160, 1390, 1490]
  for (const sx of strapXs) {
    ctx.save()
    ctx.translate(sx, barY + 2)
    ctx.rotate((rng() - 0.5) * 0.08)
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(-3, 0, 6, 30)
    ctx.strokeStyle = '#1e293b'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(0, 41, 11, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = '#eab308'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.arc(0, 41, 11, 0.3, Math.PI - 0.3)
    ctx.stroke()
    ctx.restore()
  }

  // 3. UNEXPECTEDLY RICH GRAFFITI, TAGS, POSTERS & STICKERS INSIDE THE WAGON!
  // Ceiling cove tags
  drawTagScrawl(ctx, 180, 96, 'ABFAHRT!', 19, -0.05, '#22d3ee', rng, 0.78)
  drawTagScrawl(ctx, 800, 96, 'KEIN KAFFEE = ?', 17, 0.02, '#fde047', rng, 0.75)
  drawTagScrawl(ctx, 1420, 96, 'U3 RULZ', 19, 0.06, '#f472b6', rng, 0.78)

  // Lower wall graffiti behind & below the seats
  drawWildstylePiece(
    ctx,
    {
      x: 125,
      y: 590,
      text: 'HH',
      size: 62,
      angle: -0.08,
      fillTop: '#bef264',
      fillMid: '#22d3ee',
      fillBot: '#0284c7',
      extrude: '#06090f',
      halo: '#f43f5e',
      alpha: 0.85,
    },
    rng,
  )
  drawWildstylePiece(
    ctx,
    {
      x: 798,
      y: 590,
      text: 'MOIN!',
      size: 74,
      angle: 0.02,
      fillTop: '#f472b6',
      fillMid: '#fb923c',
      fillBot: '#facc15',
      extrude: '#09050f',
      halo: '#38bdf8',
      alpha: 0.84,
    },
    rng,
  )
  drawWildstylePiece(
    ctx,
    {
      x: 1475,
      y: 590,
      text: 'AB!',
      size: 62,
      angle: 0.07,
      fillTop: '#fde047',
      fillMid: '#f43f5e',
      fillBot: '#9333ea',
      extrude: '#09050f',
      halo: '#22d3ee',
      alpha: 0.85,
    },
    rng,
  )

  // Cheeky stickers & tiny framed safety notice on narrow wall pillars between doors & windows
  drawSticker(ctx, 248, 250, 26, 20, -0.2, '#facc15', '#111827', 'U3')
  drawSticker(ctx, 560, 275, 28, 18, 0.14, '#f43f5e', '#ffffff', '60€')
  drawSticker(ctx, 560, 345, 28, 36, -0.04, '#fef3c7', '#111827', 'SOS', '21 SP')
  drawSticker(ctx, 560, 445, 26, 16, -0.18, '#22d3ee', '#083344', 'MOIN')
  drawSticker(ctx, 1040, 280, 28, 36, 0.05, '#fef3c7', '#7f1d1d', 'STOP', '89 SP')
  drawSticker(ctx, 1040, 385, 28, 16, -0.15, '#bef264', '#111827', 'BIEP')
  drawSticker(ctx, 1040, 455, 26, 18, 0.18, '#f472b6', '#111827', 'HVV')
  drawSticker(ctx, 1352, 310, 26, 18, 0.12, '#fb923c', '#111827', 'KIEZ')
  drawTagScrawl(ctx, 795, 512, 'NOTBREMSE NUR BEI 21 SP', 14, -0.01, '#fde047', rng, 0.82)

  // 4. Cantilevered crimson-burgundy German U-Bahn fabric bench seats under the 3 windows
  const drawSeatBench = (sx: number, sw: number) => {
    const sy = Math.round(H * 0.562)
    const sh = 46
    ctx.save()
    // Deep cast shadow on floor & lower wall underneath cantilevered seat
    const shGrad = ctx.createLinearGradient(0, sy + sh, 0, floorY + 18)
    shGrad.addColorStop(0, 'rgba(0,0,0,0.78)')
    shGrad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = shGrad
    ctx.fillRect(sx - 6, sy + sh - 4, sw + 12, floorY - sy - sh + 22)

    // Backrest cushion
    const backGrad = ctx.createLinearGradient(0, sy - 42, 0, sy)
    backGrad.addColorStop(0, '#9f1239')
    backGrad.addColorStop(1, '#580a20')
    ctx.fillStyle = backGrad
    traceRoundedRect(ctx, sx + 4, sy - 40, sw - 8, 42, 8)
    ctx.fill()
    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 3
    ctx.stroke()

    // Seat cushion (perspective slight top rim catching warm overhead light)
    const seatGrad = ctx.createLinearGradient(0, sy, 0, sy + sh)
    seatGrad.addColorStop(0, '#e11d48')
    seatGrad.addColorStop(0.28, '#be123c')
    seatGrad.addColorStop(0.75, '#7f1d1d')
    seatGrad.addColorStop(1, '#3b0712')
    ctx.fillStyle = seatGrad
    traceRoundedRect(ctx, sx, sy, sw, sh, 7)
    ctx.fill()
    ctx.strokeStyle = '#0f172a'
    ctx.lineWidth = 2.5
    ctx.stroke()

    // Iconic subtle German ÖPNV seat moquette confetti dots!
    ctx.save()
    traceRoundedRect(ctx, sx + 4, sy - 36, sw - 8, sh + 30, 5)
    ctx.clip()
    const moqCols = ['#fda4af', '#fbbf24', '#38bdf8', '#1e293b']
    for (let m = 0; m < Math.round(sw * 0.45); m++) {
      ctx.fillStyle = moqCols[Math.floor(rng() * moqCols.length)]
      ctx.globalAlpha = 0.28
      ctx.fillRect(sx + 6 + rng() * (sw - 12), sy - 34 + rng() * (sh + 24), 4, 2.5)
    }
    ctx.restore()

    // Steel support underside frame & seat dividers
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(sx + 10, sy + sh - 5, sw - 20, 7)
    const divs = Math.max(1, Math.round(sw / 95) - 1)
    ctx.strokeStyle = 'rgba(0,0,0,0.42)'
    ctx.lineWidth = 2
    for (let d = 1; d <= divs; d++) {
      const dx = sx + (d / (divs + 1)) * sw
      ctx.beginPath()
      ctx.moveTo(dx, sy - 36)
      ctx.lineTo(dx, sy + sh - 4)
      ctx.stroke()
    }
    ctx.restore()
  }

  drawSeatBench(WAGON_OPENINGS.leftWin.x * W - 6, WAGON_OPENINGS.leftWin.w * W + 12)
  drawSeatBench(WAGON_OPENINGS.centerWin.x * W + 8, WAGON_OPENINGS.centerWin.w * W - 16)
  drawSeatBench(WAGON_OPENINGS.rightWin.x * W - 6, WAGON_OPENINGS.rightWin.w * W + 12)

  // 5. Scuffed dark speckled terrazzo-rubber wagon floor (perspective surface)
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, H)
  floorGrad.addColorStop(0, '#0c1017')
  floorGrad.addColorStop(0.16, '#171f2b')
  floorGrad.addColorStop(0.58, '#1e2736')
  floorGrad.addColorStop(1, '#0c1118')
  ctx.fillStyle = floorGrad
  ctx.fillRect(0, floorY, W, H - floorY)

  // Terrazzo rubber speckle dots (growing slightly larger in foreground for perspective!)
  for (let i = 0; i < 2600; i++) {
    const t = rng()
    const fy = floorY + t * (H - floorY)
    const fx = rng() * W
    const r = 0.7 + t * 1.8
    const bright = rng()
    ctx.fillStyle =
      bright > 0.72
        ? 'rgba(203,213,225,0.16)'
        : bright > 0.45
          ? 'rgba(100,116,139,0.22)'
          : 'rgba(2,6,23,0.4)'
    ctx.fillRect(fx, fy, r * 1.6, r)
  }

  // Subtle metallic baseboard trim along wall-floor seam
  ctx.fillStyle = '#090d14'
  ctx.fillRect(0, floorY - 5, W, 9)
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.fillRect(0, floorY - 5, W, 1.5)

  // Ribbed stainless-steel door threshold tread plates right under both door portals
  for (const door of [WAGON_OPENINGS.leftDoor, WAGON_OPENINGS.rightDoor]) {
    const dx = door.x * W - 6
    const dw = door.w * W + 12
    const plateGrad = ctx.createLinearGradient(0, floorY - 2, 0, floorY + 26)
    plateGrad.addColorStop(0, '#64748b')
    plateGrad.addColorStop(0.4, '#334155')
    plateGrad.addColorStop(1, '#1e293b')
    ctx.fillStyle = plateGrad
    ctx.beginPath()
    ctx.moveTo(dx, floorY - 2)
    ctx.lineTo(dx + dw, floorY - 2)
    ctx.lineTo(dx + dw + 14, floorY + 24)
    ctx.lineTo(dx - 14, floorY + 24)
    ctx.closePath()
    ctx.fill()
    // Warning yellow edge stripe on threshold
    ctx.fillStyle = '#eab308'
    ctx.globalAlpha = 0.78
    ctx.fillRect(dx - 8, floorY + 21, dw + 16, 4)
    ctx.globalAlpha = 1
    // Tread groove lines
    ctx.strokeStyle = 'rgba(15,23,42,0.65)'
    ctx.lineWidth = 1.6
    for (let gy = floorY + 3; gy < floorY + 19; gy += 4) {
      ctx.beginPath()
      ctx.moveTo(dx - 4, gy)
      ctx.lineTo(dx + dw + 4, gy)
      ctx.stroke()
    }
  }

  // 6. Punch EXACT transparent cutouts for all 3 windows + 2 double-door portals!
  const openings: RectOpening[] = [
    WAGON_OPENINGS.leftWin,
    WAGON_OPENINGS.leftDoor,
    WAGON_OPENINGS.centerWin,
    WAGON_OPENINGS.rightDoor,
    WAGON_OPENINGS.rightWin,
  ]
  for (const op of openings) {
    const ox = op.x * W
    const oy = op.y * H
    const ow = op.w * W
    const oh = op.h * H
    const or = op.r * W

    // Heavy outer brushed-steel/rubber bezel frame around the opening
    ctx.fillStyle = '#090d14'
    traceRoundedRect(ctx, ox - 8, oy - 8, ow + 16, oh + 14, or + 6)
    ctx.fill()
    ctx.strokeStyle = 'rgba(148,163,184,0.28)'
    ctx.lineWidth = 2
    ctx.stroke()

    // Clear transparent interior hole
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    traceRoundedRect(ctx, ox, oy, ow, oh, or)
    ctx.fill()
    ctx.restore()

    // Inner beveled rim highlight (warm top edge, dark recessed shadow)
    ctx.strokeStyle = 'rgba(0,0,0,0.8)'
    ctx.lineWidth = 4
    traceRoundedRect(ctx, ox + 1, oy + 1, ow - 2, oh - 2, or)
    ctx.stroke()
  }

  // Subtle etched scratchiti & tinted corner reflection on the 3 fixed windows (never obscures score!)
  for (const win of [WAGON_OPENINGS.leftWin, WAGON_OPENINGS.centerWin, WAGON_OPENINGS.rightWin]) {
    const ox = win.x * W
    const oy = win.y * H
    const ow = win.w * W
    const oh = win.h * H
    const or = win.r * W
    ctx.save()
    traceRoundedRect(ctx, ox, oy, ow, oh, or)
    ctx.clip()
    const tint = ctx.createLinearGradient(ox, oy, ox, oy + oh)
    tint.addColorStop(0, 'rgba(186,230,253,0.11)')
    tint.addColorStop(0.3, 'rgba(15,23,42,0.02)')
    tint.addColorStop(1, 'rgba(15,23,42,0.16)')
    ctx.fillStyle = tint
    ctx.fillRect(ox, oy, ow, oh)
    // Crisp slanted specular glare band
    ctx.fillStyle = 'rgba(255,255,255,0.055)'
    ctx.beginPath()
    ctx.moveTo(ox + ow * 0.08, oy)
    ctx.lineTo(ox + ow * 0.2, oy)
    ctx.lineTo(ox + ow * 0.02, oy + oh)
    ctx.lineTo(ox - ow * 0.08, oy + oh)
    ctx.closePath()
    ctx.fill()
    // Tiny scratchiti tag in bottom-left glass corner
    ctx.strokeStyle = 'rgba(226,232,240,0.2)'
    ctx.lineWidth = 1
    ctx.font = 'italic 700 14px cursive'
    ctx.strokeText(win === WAGON_OPENINGS.centerWin ? 'u3-crew' : 'moin', ox + 14, oy + oh - 14)
    ctx.restore()
  }

  // 7. Iconic glossy YELLOW Hamburg DT5 vertical grab poles flanking the doors!
  const poleXs = [0.155, 0.349, 0.651, 0.845]
  for (const pxNorm of poleXs) {
    const px = pxNorm * W
    const pw = 13
    // Soft cast shadow behind pole
    ctx.fillStyle = 'rgba(0,0,0,0.52)'
    ctx.fillRect(px + 9, ceilY - 4, 10, floorY - ceilY + 26)
    // Cylindrical glossy yellow metal pole gradient
    const pg = ctx.createLinearGradient(px - pw / 2, 0, px + pw / 2, 0)
    pg.addColorStop(0, '#713f12')
    pg.addColorStop(0.28, '#fef08a')
    pg.addColorStop(0.58, '#eab308')
    pg.addColorStop(0.85, '#a16207')
    pg.addColorStop(1, '#38bdf8') // cool subway rim edge glint!
    ctx.fillStyle = pg
    ctx.fillRect(px - pw / 2, ceilY - 12, pw, floorY - ceilY + 34)
    // Floor rubber mounting flange
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.ellipse(px, floorY + 22, 13, 5, 0, 0, Math.PI * 2)
    ctx.fill()
    // Subtle sticker wrapped around mid pole
    ctx.fillStyle = pxNorm < 0.5 ? '#ef4444' : '#38bdf8'
    ctx.fillRect(px - pw / 2, floorY - 175, pw, 16)
  }

  addSurfaceNoise(ctx, 0, 0, W, ceilY, rng, 1100, 0.04)
  addSurfaceNoise(ctx, 0, floorY, W, H - floorY, rng, 1800, 0.045)

  wagonCache = canvas
  return wagonCache
}
