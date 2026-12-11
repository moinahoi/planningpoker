export const PARALLAX_STORAGE_KEY = 'parallaxEnabled'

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
  reducedMotion = false,
  stored: boolean | null = getStoredParallax(),
): boolean {
  if (stored !== null) return stored
  return !reducedMotion
}
