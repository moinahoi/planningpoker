const FALSE_VALUES = new Set(['0', 'false', 'off', 'no'])
const TRUE_VALUES = new Set(['1', 'true', 'on', 'yes'])

export function parseParallaxParam(search: string): boolean | null {
  const params = new URLSearchParams(search)
  const raw = params.get('parallax')
  if (raw === null) return null
  const normalized = raw.trim().toLowerCase()
  if (FALSE_VALUES.has(normalized)) return false
  if (TRUE_VALUES.has(normalized)) return true
  return null
}

export function isParallaxEnabled(search: string, reducedMotion = false): boolean {
  const override = parseParallaxParam(search)
  if (override !== null) return override
  return !reducedMotion
}

export function getParallaxSearch(search: string): string {
  const params = new URLSearchParams(search)
  const raw = params.get('parallax')
  if (raw === null) return ''
  const next = new URLSearchParams()
  next.set('parallax', raw)
  return `?${next.toString()}`
}
