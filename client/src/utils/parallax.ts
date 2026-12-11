const FALSE_VALUES = new Set(['0', 'false', 'off', 'no'])
const TRUE_VALUES = new Set(['1', 'true', 'on', 'yes'])

export const PARALLAX_STORAGE_KEY = 'parallaxEnabled'

export function parseParallaxParam(search: string): boolean | null {
  const params = new URLSearchParams(search)
  const raw = params.get('parallax')
  if (raw === null) return null
  const normalized = raw.trim().toLowerCase()
  if (FALSE_VALUES.has(normalized)) return false
  if (TRUE_VALUES.has(normalized)) return true
  return null
}

export function getStoredParallax(): boolean | null {
  try {
    const raw = localStorage.getItem(PARALLAX_STORAGE_KEY)
    if (raw === 'true') return true
    if (raw === 'false') return false
    return null
  } catch {
    return null
  }
}

export function saveStoredParallax(enabled: boolean): void {
  try {
    localStorage.setItem(PARALLAX_STORAGE_KEY, JSON.stringify(enabled))
  } catch {
    // Ignore storage quota errors in restricted browsers
  }
}

export function isParallaxEnabled(
  search: string,
  reducedMotion = false,
  stored: boolean | null = null,
): boolean {
  const override = parseParallaxParam(search)
  if (override !== null) return override
  if (stored !== null) return stored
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
