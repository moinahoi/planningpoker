export type AvatarId =
  | 'dealer'
  | 'aztec'
  | 'spinner'
  | 'kontrolleur'
  | 'automat'
  | 'parkandride'
  | 'frozen'
  | 'escooter'
  | 'taptoni'
  | 'schwarzfahrer'
  | 'sam'
  | 'franzbroetchen'

export interface AvatarDefinition {
  id: AvatarId
  name: string
  role: string
  tagline: string
  accent: string
  badgeClass: string
}

export const AVATAR_STORAGE_KEY = 'playerAvatar'
export const DEFAULT_AVATAR: AvatarId = 'dealer'

export const AVATARS: readonly AvatarDefinition[] = [
  {
    id: 'dealer',
    name: 'Kalle vom Kiez',
    role: 'Ticket-Dealer',
    tagline: '„Pssst… Einzelkarte, Tageskarte, ich verticke alles.“',
    accent: '#f59e0b',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
  },
  {
    id: 'aztec',
    name: 'Biep-Bernd',
    role: 'Aztec-Brummbär',
    tagline: '„Happy, rund & scannt erst ab 100 % Display-Helligkeit.“',
    accent: '#22d3ee',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40',
  },
  {
    id: 'spinner',
    name: 'Rocco Rotier',
    role: 'Schild-Wirbler',
    tagline: '„TARIFZONE AB! HIER ENTLANG! *wirbel-schwitz*“',
    accent: '#fb7185',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
  },
  {
    id: 'kontrolleur',
    name: 'Undercover-Uwe',
    role: '„Normaler Fahrgast“',
    tagline: '„Moin moin… ganz zufällig die Fahrscheine bitte!“',
    accent: '#fb923c',
    badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-400/40',
  },
  {
    id: 'automat',
    name: 'Münz-Manni',
    role: 'Fahrkartenautomat',
    tagline: '„5er zu knitterig. Bitte 3,80 € in 5-Cent-Stücken.“',
    accent: '#ef4444',
    badgeClass: 'bg-red-500/20 text-red-300 border-red-400/40',
  },
  {
    id: 'parkandride',
    name: 'Petra Park & Ride',
    role: 'P+R-Pendlerin',
    tagline: '„Auto in Ohlsdorf abgestellt, Schranke klemmt — jetzt Sprint!“',
    accent: '#3b82f6',
    badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-400/40',
  },
  {
    id: 'frozen',
    name: 'Señor Frozen',
    role: 'Eis-Rabatt-Magier',
    tagline: '„¡Billete Rabato! Bei Eisregen friere ich sogar die Weichen ein.“',
    accent: '#7dd3fc',
    badgeClass: 'bg-sky-400/20 text-sky-200 border-sky-300/45',
  },
  {
    id: 'escooter',
    name: 'Flitz-Fiete',
    role: 'Verbotener E-Scooter',
    tagline: '„Akku 100 %! Pssst… eigentlich hab ich Hausverbot in der U-Bahn.“',
    accent: '#84cc16',
    badgeClass: 'bg-lime-500/20 text-lime-300 border-lime-400/40',
  },
  {
    id: 'taptoni',
    name: 'Tap Toni',
    role: 'Check-In-Tapper',
    tagline: '„Kurz ranhalten, *BIEP* — eingecheckt! Auschecken? Ach ja…“',
    accent: '#14b8a6',
    badgeClass: 'bg-teal-500/20 text-teal-300 border-teal-400/40',
  },
  {
    id: 'schwarzfahrer',
    name: 'Schleich-Sören',
    role: 'Ohne Fahrschein',
    tagline: '„Ich schwör, mein Handy-Akku ging gerade bei 1 % aus…“',
    accent: '#a855f7',
    badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-400/40',
  },
  {
    id: 'sam',
    name: 'SAM Signiermaschine',
    role: 'Rechenzentrum-HSM',
    tagline: '„2048-Bit-Signatur in 0,4 ms — ohne mein Siegel fährt hier nichts.“',
    accent: '#10b981',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
  },
  {
    id: 'franzbroetchen',
    name: 'Franzi-Franzbrötchen',
    role: 'Zimt-Legende',
    tagline: '„Warm, klebrig, extra Zimt — ohne mich startet kein Sprint!“',
    accent: '#d97706',
    badgeClass: 'bg-amber-600/20 text-amber-200 border-amber-500/45',
  },
] as const

export const AVATAR_MAP: Record<AvatarId, AvatarDefinition> = Object.fromEntries(
  AVATARS.map((avatar) => [avatar.id, avatar]),
) as Record<AvatarId, AvatarDefinition>

export function isValidAvatar(value: unknown): value is AvatarId {
  return typeof value === 'string' && value in AVATAR_MAP
}

export function normalizeAvatar(value: unknown): AvatarId {
  return isValidAvatar(value) ? value : DEFAULT_AVATAR
}

export function getStoredAvatar(): AvatarId | null {
  try {
    const raw = localStorage.getItem(AVATAR_STORAGE_KEY)
    return isValidAvatar(raw) ? raw : null
  } catch {
    return null
  }
}

export function saveStoredAvatar(avatar: AvatarId): void {
  try {
    localStorage.setItem(AVATAR_STORAGE_KEY, avatar)
  } catch {
    // Ignore storage quota errors in restricted browsers
  }
}

export interface HamburgStation {
  id: string
  line: 'U1' | 'U2' | 'U3' | 'U4'
  lineColor: string
  lineText: string
  name: string
  signSub: string
  tileBase: string
  tileAlt: string
  grout: string
  pillarColor: string
  lampWarm: string
  ambientTint: string
  signBg: string
  signBorder: string
  graffitiWords: readonly [string, string, string]
  adTitle: string
  adCopy: string
  seed: number
}

export const HAMBURG_STATIONS: readonly HamburgStation[] = [
  {
    id: 'landungsbruecken',
    line: 'U3',
    lineColor: '#facc15',
    lineText: '#111827',
    name: 'Landungsbrücken',
    signSub: 'Elbpanorama · Möwen klauen Story Points',
    tileBase: '#20454e',
    tileAlt: '#1a3942',
    grout: '#0c1c21',
    pillarColor: '#1f2933',
    lampWarm: '#ffb547',
    ambientTint: 'rgba(255, 178, 72, 0.24)',
    signBg: '#0f2744',
    signBorder: '#e2e8f0',
    graffitiWords: ['MOIN!', 'ELBE', 'U3'],
    adTitle: 'PROFI-TIPP',
    adCopy: '5€-Schein vor dem Automaten kurz bügeln!',
    seed: 103,
  },
  {
    id: 'st-pauli',
    line: 'U3',
    lineColor: '#facc15',
    lineText: '#111827',
    name: 'St. Pauli',
    signSub: 'Kiez-Express · Keine Fischbrötchen in die Tür',
    tileBase: '#2d243b',
    tileAlt: '#241c31',
    grout: '#100c18',
    pillarColor: '#251e2c',
    lampWarm: '#ff6ba9',
    ambientTint: 'rgba(255, 86, 158, 0.22)',
    signBg: '#1c1026',
    signBorder: '#f472b6',
    graffitiWords: ['KIEZ', '60€!', 'ROCK'],
    adTitle: 'NACHTLINIE',
    adCopy: 'Tageskarte gilt bis der letzte Bug schläft.',
    seed: 207,
  },
  {
    id: 'hafencity',
    line: 'U4',
    lineColor: '#0098a1',
    lineText: '#ffffff',
    name: 'HafenCity Univ.',
    signSub: 'Container-Lichtshow · Alle Augen auf Prod',
    tileBase: '#1b2c40',
    tileAlt: '#152334',
    grout: '#08101a',
    pillarColor: '#24303e',
    lampWarm: '#38bdf8',
    ambientTint: 'rgba(56, 189, 248, 0.22)',
    signBg: '#0b2239',
    signBorder: '#38bdf8',
    graffitiWords: ['PORT', 'U4', 'BIEP'],
    adTitle: 'SONDERFAHRT',
    adCopy: 'Direkt ins Sprint-Review ohne Umstieg!',
    seed: 311,
  },
  {
    id: 'feldstrasse',
    line: 'U3',
    lineColor: '#facc15',
    lineText: '#111827',
    name: 'Feldstraße',
    signSub: 'Bunker-Funkloch · Heiligengeistfeld',
    tileBase: '#333731',
    tileAlt: '#2a2e28',
    grout: '#121511',
    pillarColor: '#2f2d28',
    lampWarm: '#fb923c',
    ambientTint: 'rgba(251, 146, 60, 0.22)',
    signBg: '#1f2421',
    signBorder: '#a3e635',
    graffitiWords: ['FCSP', 'DOM!', '1910'],
    adTitle: 'HAMBURGER DOM',
    adCopy: 'Riesenrad, Wilde Maus & Achterbahn im Backlog.',
    seed: 419,
  },
  {
    id: 'schlump',
    line: 'U2',
    lineColor: '#dc2626',
    lineText: '#ffffff',
    name: 'Schlump',
    signSub: '70er-Fliesen Deluxe · Umstieg U2 / U3',
    tileBase: '#5d3420',
    tileAlt: '#4e2b1a',
    grout: '#1e1009',
    pillarColor: '#1f363d',
    lampWarm: '#fbbf24',
    ambientTint: 'rgba(251, 191, 36, 0.24)',
    signBg: '#7c2d12',
    signBorder: '#fde68a',
    graffitiWords: ['70S!', 'U2', 'AB'],
    adTitle: '9-UHR-KARTE',
    adCopy: 'Um 08:59:59 einsteigen? Uwe sieht alles.',
    seed: 523,
  },
  {
    id: 'jungfernstieg',
    line: 'U1',
    lineColor: '#006bb6',
    lineText: '#ffffff',
    name: 'Jungfernstieg',
    signSub: 'Unter der Alster · Bitte ganz durchrücken',
    tileBase: '#193b37',
    tileAlt: '#13302c',
    grout: '#071715',
    pillarColor: '#1e293b',
    lampWarm: '#fde047',
    ambientTint: 'rgba(52, 211, 153, 0.19)',
    signBg: '#0c2340',
    signBorder: '#f8fafc',
    graffitiWords: ['ALST', 'U1', 'VIP'],
    adTitle: 'ALSTER-PASS',
    adCopy: 'Gilt auch bei spontaner Scope-Flut.',
    seed: 631,
  },
  {
    id: 'berliner-tor',
    line: 'U1',
    lineColor: '#006bb6',
    lineText: '#ffffff',
    name: 'Berliner Tor',
    signSub: 'Gleiswechsel-Lotterie · Viel Erfolg!',
    tileBase: '#2c3643',
    tileAlt: '#242c38',
    grout: '#0e131a',
    pillarColor: '#37302a',
    lampWarm: '#f59e0b',
    ambientTint: 'rgba(245, 158, 11, 0.21)',
    signBg: '#1e293b',
    signBorder: '#fbbf24',
    graffitiWords: ['TOR!', 'SEV', 'ZONE'],
    adTitle: 'UMLEITUNG',
    adCopy: 'Heute Schienenersatzverkehr zum Release.',
    seed: 739,
  },
  {
    id: 'roedingsmarkt',
    line: 'U3',
    lineColor: '#facc15',
    lineText: '#111827',
    name: 'Rödingsmarkt',
    signSub: 'Hochbahn-Feeling · Schietwetter draußen',
    tileBase: '#3f2a2a',
    tileAlt: '#342222',
    grout: '#170d0d',
    pillarColor: '#25262b',
    lampWarm: '#fdba74',
    ambientTint: 'rgba(251, 146, 60, 0.24)',
    signBg: '#172554',
    signBorder: '#fcd34d',
    graffitiWords: ['MOIN', 'HH', 'RING'],
    adTitle: 'FRANZBRÖTCHEN',
    adCopy: 'Zimt-Zuschlag in Tarifzone A inklusive.',
    seed: 853,
  },
] as const

export function getStation(index: number | undefined): HamburgStation {
  const safe = Number.isFinite(index) ? Math.trunc(index as number) : 0
  const mod = ((safe % HAMBURG_STATIONS.length) + HAMBURG_STATIONS.length) % HAMBURG_STATIONS.length
  return HAMBURG_STATIONS[mod]
}

export type CardValue = number | string
export type EstimationDeck = 'fibonacci' | 'tshirt' | 'custom'

export interface CustomDeckConfig {
  name: string
  values: readonly CardValue[]
}

export interface TicketCardDefinition {
  value: CardValue
  label: string
  zone: string
  stripe: string
  accent: string
}

export interface DeckDefinition {
  id: EstimationDeck
  name: string
  shortLabel: string
  preview: string
  isNumeric: boolean
  cards: readonly TicketCardDefinition[]
}

export const DEFAULT_DECK: EstimationDeck = 'fibonacci'
export const CUSTOM_DECK_MIN_VALUES = 2
export const CUSTOM_DECK_MAX_VALUES = 15
export const CUSTOM_DECK_MAX_NAME_LEN = 32
export const CUSTOM_DECK_MAX_VALUE_LEN = 12

const NUMERIC_TOKEN_RE = /^-?\d+(?:\.\d+)?$/

const CUSTOM_CARD_PALETTE: readonly { stripe: string; accent: string }[] = [
  { stripe: '#0ea5e9', accent: '#7dd3fc' },
  { stripe: '#06b6d4', accent: '#67e8f9' },
  { stripe: '#10b981', accent: '#6ee7b7' },
  { stripe: '#84cc16', accent: '#bef264' },
  { stripe: '#f59e0b', accent: '#fcd34d' },
  { stripe: '#f97316', accent: '#fdba74' },
  { stripe: '#e11d48', accent: '#fda4af' },
  { stripe: '#ec4899', accent: '#f9a8d4' },
  { stripe: '#6366f1', accent: '#a5b4fc' },
]

export const TICKET_CARDS: readonly TicketCardDefinition[] = [
  { value: 0, label: 'Schwarz', zone: '0 €*', stripe: '#64748b', accent: '#cbd5e1' },
  { value: 1, label: 'Kurzstrecke', zone: '3 Halt', stripe: '#0ea5e9', accent: '#7dd3fc' },
  { value: 2, label: 'Nahbereich', zone: 'Ring A', stripe: '#06b6d4', accent: '#67e8f9' },
  { value: 3, label: 'Einzelkarte', zone: 'AB', stripe: '#10b981', accent: '#6ee7b7' },
  { value: 5, label: '9-Uhr-Tag', zone: 'AB', stripe: '#f59e0b', accent: '#fcd34d' },
  { value: 8, label: 'Tageskarte', zone: 'AB', stripe: '#f97316', accent: '#fdba74' },
  { value: 13, label: 'Wochenkarte', zone: 'A–C', stripe: '#e11d48', accent: '#fda4af' },
  { value: 21, label: 'Monats-Abo', zone: 'A–F', stripe: '#dc2626', accent: '#fca5a5' },
  { value: '?', label: 'Tarifdschungel', zone: 'HÄ?!', stripe: '#8b5cf6', accent: '#c4b5fd' },
  { value: '☕', label: 'Franzbrötchen', zone: 'PAUSE', stripe: '#d97706', accent: '#fde68a' },
] as const

export const TSHIRT_TICKET_CARDS: readonly TicketCardDefinition[] = [
  { value: 'S', label: 'Kurzstrecke', zone: 'SIZE S', stripe: '#0ea5e9', accent: '#7dd3fc' },
  { value: 'M', label: 'Einzelkarte', zone: 'SIZE M', stripe: '#10b981', accent: '#6ee7b7' },
  { value: 'L', label: 'Tageskarte', zone: 'SIZE L', stripe: '#f59e0b', accent: '#fcd34d' },
  { value: 'XL', label: 'Gesamtnetz', zone: 'SIZE XL', stripe: '#e11d48', accent: '#fda4af' },
  { value: '?', label: 'Tarifdschungel', zone: 'HÄ?!', stripe: '#8b5cf6', accent: '#c4b5fd' },
  { value: '☕', label: 'Franzbrötchen', zone: 'PAUSE', stripe: '#d97706', accent: '#fde68a' },
] as const

export const DECKS: readonly DeckDefinition[] = [
  {
    id: 'fibonacci',
    name: 'Fibonacci',
    shortLabel: 'Fibonacci',
    preview: '0 · 1 · 2 · 3 · 5 · 8 · 13 · 21',
    isNumeric: true,
    cards: TICKET_CARDS,
  },
  {
    id: 'tshirt',
    name: 'T-Shirt-Größen',
    shortLabel: 'T-Shirt',
    preview: 'S · M · L · XL',
    isNumeric: false,
    cards: TSHIRT_TICKET_CARDS,
  },
] as const

export const DECK_MAP: Record<'fibonacci' | 'tshirt', DeckDefinition> = Object.fromEntries(
  DECKS.map((deck) => [deck.id, deck]),
) as Record<'fibonacci' | 'tshirt', DeckDefinition>

export function parseCustomMetricValues(raw: string): CardValue[] {
  const hasDelimiter = /[,;\n]/.test(raw)
  const parts = raw.split(hasDelimiter ? /[,;\n]+/ : /\s+/)
  const seen = new Set<string>()
  const result: CardValue[] = []
  for (const part of parts) {
    const trimmed = part.trim().slice(0, CUSTOM_DECK_MAX_VALUE_LEN)
    if (!trimmed || trimmed === '?' || trimmed === '☕') continue
    const value: CardValue =
      NUMERIC_TOKEN_RE.test(trimmed) && Number.isFinite(Number(trimmed)) ? Number(trimmed) : trimmed
    const key = String(value)
    if (seen.has(key)) continue
    seen.add(key)
    result.push(value)
    if (result.length >= CUSTOM_DECK_MAX_VALUES) break
  }
  return result
}

export function isValidDeck(value: unknown): value is EstimationDeck {
  return value === 'fibonacci' || value === 'tshirt' || value === 'custom'
}

export function normalizeDeck(value: unknown): EstimationDeck {
  return isValidDeck(value) ? value : DEFAULT_DECK
}

export function buildCustomDeckDefinition(customDeck: CustomDeckConfig): DeckDefinition {
  const name = customDeck.name.trim().slice(0, CUSTOM_DECK_MAX_NAME_LEN) || 'Eigene Metrik'
  const coreValues = customDeck.values.filter((v) => v !== '?' && v !== '☕')
  const isNumeric = coreValues.length > 0 && coreValues.every((v) => typeof v === 'number')
  const cards: TicketCardDefinition[] = customDeck.values.map((value, idx) => {
    if (value === '?') {
      return { value: '?', label: 'Tarifdschungel', zone: 'HÄ?!', stripe: '#8b5cf6', accent: '#c4b5fd' }
    }
    if (value === '☕') {
      return { value: '☕', label: 'Franzbrötchen', zone: 'PAUSE', stripe: '#d97706', accent: '#fde68a' }
    }
    const colors = CUSTOM_CARD_PALETTE[idx % CUSTOM_CARD_PALETTE.length]
    return {
      value,
      label: name,
      zone: `#${idx + 1}`,
      stripe: colors.stripe,
      accent: colors.accent,
    }
  })

  return {
    id: 'custom',
    name,
    shortLabel: name,
    preview: coreValues.map(String).join(' · '),
    isNumeric,
    cards,
  }
}

export function getDeckDefinition(value: unknown, customDeck?: CustomDeckConfig | null): DeckDefinition {
  const deck = normalizeDeck(value)
  if (deck === 'custom' && customDeck && customDeck.values.length > 0) {
    return buildCustomDeckDefinition(customDeck)
  }
  return deck === 'tshirt' ? DECK_MAP.tshirt : DECK_MAP.fibonacci
}

export interface PlayerSlot {
  left: number // % of stage width
  top: number // % of stage height (anchor around avatar center)
  scale: number
  depth: 'back' | 'front'
  zIndex: number
}

// Hand-placed standing/seated spots inside the DT5 wagon that frame the central panoramic
// window (left 37%..63%, top 16%..52%) so the glowing tunnel score & departure board stay unobstructed.
const ALL_SLOTS: readonly PlayerSlot[] = [
  { left: 26, top: 71, scale: 1.0, depth: 'front', zIndex: 15 }, // 0: left doorway foreground
  { left: 74, top: 71, scale: 1.0, depth: 'front', zIndex: 15 }, // 1: right doorway foreground
  { left: 9.5, top: 67, scale: 0.94, depth: 'front', zIndex: 14 }, // 2: far-left seat/pole
  { left: 90.5, top: 67, scale: 0.94, depth: 'front', zIndex: 14 }, // 3: far-right seat/pole
  { left: 42, top: 73, scale: 1.02, depth: 'front', zIndex: 16 }, // 4: center-left foreground
  { left: 58, top: 73, scale: 1.02, depth: 'front', zIndex: 16 }, // 5: center-right foreground
  { left: 19.5, top: 51, scale: 0.8, depth: 'back', zIndex: 11 }, // 6: left doorway back-left
  { left: 80.5, top: 51, scale: 0.8, depth: 'back', zIndex: 11 }, // 7: right doorway back-right
  { left: 32.5, top: 51, scale: 0.8, depth: 'back', zIndex: 11 }, // 8: left doorway back-right
  { left: 67.5, top: 51, scale: 0.8, depth: 'back', zIndex: 11 }, // 9: right doorway back-left
  { left: 50, top: 73, scale: 1.02, depth: 'front', zIndex: 16 }, // 10: symmetrical center foreground
  { left: 12, top: 53, scale: 0.78, depth: 'back', zIndex: 11 }, // 11: far-left back
  { left: 88, top: 53, scale: 0.78, depth: 'back', zIndex: 11 }, // 12: far-right back
  { left: 34, top: 61, scale: 0.86, depth: 'back', zIndex: 12 }, // 13: mid-left inner
  { left: 66, top: 61, scale: 0.86, depth: 'back', zIndex: 12 }, // 14: mid-right inner
  { left: 18, top: 62, scale: 0.88, depth: 'back', zIndex: 13 }, // 15: mid-left outer
  { left: 82, top: 62, scale: 0.88, depth: 'back', zIndex: 13 }, // 16: mid-right outer
  { left: 50, top: 62, scale: 0.86, depth: 'back', zIndex: 12 }, // 17: center-mid below LED board
  { left: 34, top: 80, scale: 0.94, depth: 'front', zIndex: 17 }, // 18: front-left lower
  { left: 66, top: 80, scale: 0.94, depth: 'front', zIndex: 17 }, // 19: front-right lower
  { left: 18, top: 79, scale: 0.92, depth: 'front', zIndex: 17 }, // 20: front far-left lower
]

// Compact balanced slot selections by player count (1..10) so small rooms feel cozy;
// larger crowds (11..20) expand into the extended mid/lower tiers cleanly.
const SLOT_ORDERS: Record<number, readonly number[]> = {
  1: [10],
  2: [0, 1],
  3: [0, 10, 1],
  4: [2, 0, 1, 3],
  5: [2, 0, 10, 1, 3],
  6: [2, 0, 4, 5, 1, 3],
  7: [2, 6, 0, 10, 1, 7, 3],
  8: [2, 6, 0, 4, 5, 1, 7, 3],
  9: [2, 6, 8, 0, 4, 5, 1, 7, 3],
  10: [2, 6, 8, 0, 4, 5, 9, 1, 7, 3],
}

const CROWD_SLOT_ORDER: readonly number[] = [
  2, 6, 8, 0, 4, 5, 9, 1, 7, 3,
  17, 13, 14, 15, 16, 11, 12, 18, 19, 20,
]

export function getPlayerSlot(index: number, total: number): PlayerSlot {
  const clamped = Math.max(1, Math.min(CROWD_SLOT_ORDER.length, total))
  const order = clamped <= 10 ? SLOT_ORDERS[clamped] : CROWD_SLOT_ORDER.slice(0, clamped)
  const slotIdx = order[index % order.length]
  const base = ALL_SLOTS[slotIdx]
  if (clamped <= 10) return base
  const crowdFactor = clamped > 14 ? 0.82 : 0.9
  return { ...base, scale: Number((base.scale * crowdFactor).toFixed(2)) }
}

const TSHIRT_ORDER = ['S', 'M', 'L', 'XL'] as const

export function getScoreVerdict(
  average: string | null,
  cards: readonly (number | string | null | true)[],
  deck: EstimationDeck = DEFAULT_DECK,
  customDeck?: CustomDeckConfig | null,
): string {
  if (deck === 'custom') {
    const core = (customDeck?.values ?? []).filter((v) => v !== '?' && v !== '☕')
    const played = cards.filter(
      (c): c is number | string => c !== null && c !== true && c !== '?' && c !== '☕',
    )
    if (average === null || played.length === 0) {
      return 'Anschlusszug verpasst — erst mal ein Franzbrötchen!'
    }
    const uniquePlayed = new Set(played.map(String))
    if (played.length >= 2 && uniquePlayed.size === 1) {
      return 'Pünktlicher als die U3 — alle exakt einig!'
    }
    if (core.length >= 3) {
      const coreStrings = core.map(String)
      const ranks = played.map((v) => coreStrings.indexOf(String(v))).filter((r) => r >= 0)
      if (ranks.length >= 2 && Math.max(...ranks) - Math.min(...ranks) >= Math.max(2, Math.floor(core.length * 0.6))) {
        return 'Schienenersatzverkehr nötig — wilde Tarif-Streuung!'
      }
    }
    const label = customDeck?.name?.trim() || 'Eigene Metrik'
    return `${label}: Kurs steht auf ${average} — nächster Halt Sprint!`
  }

  if (deck === 'tshirt') {
    const sizes = cards.filter(
      (c): c is (typeof TSHIRT_ORDER)[number] =>
        typeof c === 'string' && (TSHIRT_ORDER as readonly string[]).includes(c),
    )
    if (average === null || sizes.length === 0) {
      return 'Anschlusszug verpasst — erst mal ein Franzbrötchen!'
    }
    const ranks = sizes.map((s) => TSHIRT_ORDER.indexOf(s))
    const min = Math.min(...ranks)
    const max = Math.max(...ranks)
    if (sizes.length >= 2 && min === max) {
      return 'Pünktlicher als die U3 — alle exakt einig!'
    }
    if (sizes.length >= 2 && max - min >= 3) {
      return 'Schienenersatzverkehr nötig — wilde Tarif-Streuung!'
    }
    if (average === 'S') return 'Kurzstrecke (S) — zwei Stationen, fix erledigt.'
    if (average === 'M') return 'Einzelkarte AB (M) — entspannte Tour durch die City.'
    if (average === 'L') return 'Ganztageskarte Großbereich (L) — Proviant einpacken!'
    return 'Gesamtbereich A–F (XL) — bitte Story aufteilen!'
  }

  const nums = cards.filter((c): c is number => typeof c === 'number')
  if (average === null || nums.length === 0) {
    return 'Anschlusszug verpasst — erst mal ein Franzbrötchen!'
  }
  const avg = Number(average)
  const min = Math.min(...nums)
  const max = Math.max(...nums)

  if (nums.length >= 2 && min === max) {
    return 'Pünktlicher als die U3 — alle exakt einig!'
  }
  if (nums.length >= 2 && max - min >= 10) {
    return 'Schienenersatzverkehr nötig — wilde Tarif-Streuung!'
  }
  if (avg === 0) return 'Schwarzfahrt — glatt durchgewunken (aber pssst!).'
  if (avg <= 2) return 'Kurzstrecke — zwei Stationen, fix erledigt.'
  if (avg <= 4) return 'Einzelkarte AB — entspannte Tour durch die City.'
  if (avg <= 7) return '9-Uhr-Tageskarte — solide Fahrt ohne Umstieg.'
  if (avg <= 12) return 'Ganztageskarte Großbereich — Proviant einpacken!'
  return 'Gesamtbereich A–F bis Stade — bitte Story aufteilen!'
}
