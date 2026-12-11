import { useId } from 'react'
import { AVATAR_MAP, normalizeAvatar, type AvatarId } from '../data/hamburgTransit'

interface SubwayAvatarProps {
  avatar: AvatarId | string | undefined
  className?: string
  animated?: boolean
  voted?: boolean
  revealed?: boolean
  size?: 'badge' | 'picker' | 'scene'
  label?: string
}

// Crisp Aztec-style concentric finder + deterministic module matrix for Biep-Bernd
const AZTEC_MODULES: readonly [number, number][] = [
  [0, 0], [1, 0], [3, 0], [4, 0], [6, 0], [8, 0], [10, 0],
  [0, 1], [2, 1], [5, 1], [7, 1], [9, 1], [10, 1],
  [1, 2], [9, 2], [10, 2],
  [0, 3], [1, 3], [9, 3],
  [0, 4], [10, 4],
  [1, 5], [9, 5],
  [0, 6], [1, 6], [10, 6],
  [0, 7], [2, 7], [8, 7], [9, 7], [10, 7],
  [1, 8], [3, 8], [5, 8], [7, 8], [10, 8],
  [0, 9], [2, 9], [4, 9], [6, 9], [8, 9], [9, 9],
]

const SubwayAvatar = ({
  avatar,
  className = '',
  animated = true,
  voted = false,
  revealed = false,
  size = 'scene',
  label,
}: SubwayAvatarProps) => {
  const id = normalizeAvatar(avatar)
  const uid = useId().replace(/:/g, '')
  const meta = AVATAR_MAP[id]
  const isBadge = size === 'badge'
  const viewBox = isBadge ? '34 14 152 152' : '0 0 220 260'

  return (
    <svg
      viewBox={viewBox}
      className={`overflow-visible select-none ${animated && !isBadge ? 'avatar-breathe' : ''} ${
        revealed && animated ? 'avatar-celebrate' : ''
      } ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-avatar={id}
      data-voted={voted ? 'true' : undefined}
    >
      <title>{meta.name}</title>
      <defs>
        {/* Subtle tactile painterly micro-grain shared across all avatars */}
        <filter id={`${uid}-glow`} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`${uid}-soft`} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <linearGradient id={`${uid}-rim-cool`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.85" />
          <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-key-warm`} x1="0" y1="0" x2="1" y2="0.9">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.55" />
          <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-shimmer`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="45%" stopColor="#fef08a" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Subtle warm-cool ambient backlight halo when player stamped their ticket */}
      {voted && !isBadge && (
        <ellipse
          cx="110"
          cy="145"
          rx="74"
          ry="86"
          fill={meta.accent}
          opacity="0.14"
          filter={`url(#${uid}-soft)`}
        />
      )}

      {id === 'dealer' && <DealerArt uid={uid} animated={animated && !isBadge} voted={voted} />}
      {id === 'aztec' && <AztecArt uid={uid} animated={animated && !isBadge} />}
      {id === 'spinner' && <SpinnerArt uid={uid} animated={animated && !isBadge} />}
      {id === 'kontrolleur' && <KontrolleurArt uid={uid} animated={animated && !isBadge} />}
      {id === 'automat' && <AutomatArt uid={uid} animated={animated && !isBadge} />}
      {id === 'parkandride' && <ParkAndRideArt uid={uid} animated={animated && !isBadge} />}
      {id === 'frozen' && <FrozenArt uid={uid} animated={animated && !isBadge} />}
      {id === 'escooter' && <EscooterArt uid={uid} animated={animated && !isBadge} />}
      {id === 'taptoni' && <TapToniArt uid={uid} animated={animated && !isBadge} />}
      {id === 'schwarzfahrer' && <SchwarzfahrerArt uid={uid} animated={animated && !isBadge} />}
      {id === 'sam' && <SamArt uid={uid} animated={animated && !isBadge} />}
      {id === 'franzbroetchen' && <FranzbroetchenArt uid={uid} animated={animated && !isBadge} />}
    </svg>
  )
}

/* -------------------------------------------------------------------------- */
/* 1. KALLE VOM KIEZ — Düsterer Ticket-Dealer im Hoodie                       */
/* -------------------------------------------------------------------------- */
function DealerArt({ uid, animated, voted }: { uid: string; animated: boolean; voted: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-coat`} x1="0.1" y1="0" x2="0.95" y2="1">
          <stop offset="0%" stopColor="#374151" />
          <stop offset="32%" stopColor="#1f2937" />
          <stop offset="72%" stopColor="#111827" />
          <stop offset="100%" stopColor="#070b12" />
        </linearGradient>
        <linearGradient id={`${uid}-lining`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4c1d24" />
          <stop offset="50%" stopColor="#2c1018" />
          <stop offset="100%" stopColor="#16080d" />
        </linearGradient>
        <linearGradient id={`${uid}-hood-void`} x1="0.3" y1="0" x2="0.7" y2="1">
          <stop offset="0%" stopColor="#030508" />
          <stop offset="68%" stopColor="#090d14" />
          <stop offset="100%" stopColor="#1c1917" />
        </linearGradient>
        <linearGradient id={`${uid}-skin`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#d6a584" />
          <stop offset="55%" stopColor="#a67558" />
          <stop offset="100%" stopColor="#614030" />
        </linearGradient>
        <linearGradient id={`${uid}-pants`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#262b35" />
          <stop offset="50%" stopColor="#141821" />
          <stop offset="100%" stopColor="#0a0d12" />
        </linearGradient>
      </defs>

      {/* Baggy cargo pants & scuffed high-top sneakers */}
      <g>
        {/* Left leg */}
        <path d="M77 184 L68 233 L95 235 L103 190 Z" fill={`url(#${uid}-pants)`} stroke="#05070b" strokeWidth="2.5" />
        <path d="M72 204 L89 206 L87 221 L70 219 Z" fill="#1e2430" stroke="#0b0f17" strokeWidth="1.5" />
        {/* Right leg */}
        <path d="M117 190 L124 235 L152 233 L143 184 Z" fill={`url(#${uid}-pants)`} stroke="#05070b" strokeWidth="2.5" />
        <path d="M132 204 L148 202 L150 218 L134 220 Z" fill="#1a202b" stroke="#0b0f17" strokeWidth="1.5" />
        {/* Graffiti paint specks on cuffs */}
        <circle cx="76" cy="227" r="2.2" fill="#f43f5e" opacity="0.8" />
        <circle cx="81" cy="230" r="1.4" fill="#38bdf8" opacity="0.85" />
        <circle cx="141" cy="225" r="2" fill="#facc15" opacity="0.8" />
        <circle cx="136" cy="229" r="1.3" fill="#e879f9" opacity="0.75" />
        {/* Left sneaker */}
        <path d="M64 231 C56 234 50 241 51 247 L96 247 C97 239 95 233 90 231 Z" fill="#1f2937" stroke="#05070b" strokeWidth="2.4" />
        <path d="M51 244 L96 244 L95 249 L52 249 Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.4" />
        <path d="M67 236 L77 235 M64 240 L75 239" stroke="#cbd5e1" strokeWidth="1.8" strokeLinecap="round" />
        {/* Right sneaker */}
        <path d="M126 231 C123 235 123 241 124 247 L169 247 C170 240 163 233 154 231 Z" fill="#18212f" stroke="#05070b" strokeWidth="2.4" />
        <path d="M124 244 L169 244 L168 249 L125 249 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.4" />
        <path d="M142 235 L153 236 M145 239 L156 240" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      {/* Dark back trench hem */}
      <path
        d="M52 106 L38 202 C60 212 160 212 182 202 L168 106 Z"
        fill="#0b0f17"
        stroke="#030508"
        strokeWidth="2.5"
      />

      {/* Inner hoodie sweater torso */}
      <path d="M78 96 L142 96 L148 192 L72 192 Z" fill="#171e2b" />
      <path d="M84 128 L136 128 L132 188 L88 188 Z" fill="#0f1520" opacity="0.65" />
      {/* Gold chain subtly peeking */}
      <path d="M96 101 Q110 116 124 101" fill="none" stroke="#f59e0b" strokeWidth="2.4" opacity="0.9" />

      {/* Open coat linings stuffed with glowing illicit Hamburg tickets */}
      <g className={animated ? 'avatar-coat-flash' : ''} style={{ transformOrigin: '110px 140px' }}>
        {/* Left open coat flap lining */}
        <path
          d={voted ? 'M82 96 L22 108 L18 199 L78 192 Z' : 'M84 96 L30 112 L27 198 L80 192 Z'}
          fill={`url(#${uid}-lining)`}
          stroke="#05070b"
          strokeWidth="2.6"
        />
        {/* Right open coat flap lining */}
        <path
          d={voted ? 'M138 96 L198 108 L202 199 L142 192 Z' : 'M136 96 L190 112 L193 198 L140 192 Z'}
          fill={`url(#${uid}-lining)`}
          stroke="#05070b"
          strokeWidth="2.6"
        />

        {/* Pinned glowing Hamburg tickets — LEFT SIDE */}
        <g filter={voted ? `url(#${uid}-glow)` : undefined}>
          {/* Einzelkarte */}
          <g transform="translate(38 119) rotate(-8)">
            <rect width="34" height="19" rx="2.5" fill="#fef3c7" stroke="#b45309" strokeWidth="1.2" />
            <rect width="34" height="5" rx="1" fill="#dc2626" />
            <rect x="3" y="8" width="12" height="8" fill="#1e293b" opacity="0.8" />
            <text x="17" y="15" fontSize="6.2" fontWeight="900" fill="#7f1d1d" fontFamily="monospace">AB</text>
          </g>
          {/* Tageskarte */}
          <g transform="translate(35 144) rotate(4)">
            <rect width="36" height="20" rx="2.5" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.2" />
            <rect width="36" height="5" rx="1" fill="#0284c7" />
            <line x1="4" y1="10" x2="21" y2="10" stroke="#0c4a6e" strokeWidth="2" />
            <line x1="4" y1="14" x2="16" y2="14" stroke="#0c4a6e" strokeWidth="1.4" />
            <text x="22" y="16" fontSize="5.8" fontWeight="900" fill="#0369a1" fontFamily="monospace">TAG</text>
          </g>
          {/* 9-Uhr-Karte */}
          <g transform="translate(38 169) rotate(-5)">
            <rect width="35" height="18" rx="2.5" fill="#fde68a" stroke="#d97706" strokeWidth="1.2" />
            <rect width="9" height="18" rx="1" fill="#f59e0b" />
            <text x="12" y="12.5" fontSize="6.5" fontWeight="900" fill="#78350f" fontFamily="monospace">9UHR</text>
          </g>
        </g>

        {/* Pinned glowing Hamburg tickets — RIGHT SIDE */}
        <g filter={voted ? `url(#${uid}-glow)` : undefined}>
          {/* ProfiCard / Gold */}
          <g transform="translate(147 116) rotate(7)">
            <rect width="36" height="19" rx="2.5" fill="#ffe4e6" stroke="#be123c" strokeWidth="1.2" />
            <rect width="36" height="5" rx="1" fill="#e11d48" />
            <text x="4" y="15" fontSize="5.8" fontWeight="900" fill="#881337" fontFamily="monospace">EINZEL</text>
          </g>
          {/* Gruppenkarte */}
          <g transform="translate(148 142) rotate(-5)">
            <rect width="36" height="20" rx="2.5" fill="#fef9c3" stroke="#ca8a04" strokeWidth="1.2" />
            <rect width="36" height="5.5" rx="1" fill="#111827" />
            <text x="4" y="15.5" fontSize="5.6" fontWeight="900" fill="#854d0e" fontFamily="monospace">GRUPPE</text>
          </g>
          {/* D-Ticket neon */}
          <g transform="translate(146 168) rotate(6)">
            <rect width="35" height="18" rx="2.5" fill="#f3e8ff" stroke="#7e22ce" strokeWidth="1.2" />
            <rect width="35" height="5" rx="1" fill="#9333ea" />
            <text x="4" y="14.5" fontSize="5.8" fontWeight="900" fill="#581c87" fontFamily="monospace">A–F</text>
          </g>
        </g>

        {/* Golden ticket stash shimmer lines */}
        <rect x="34" y="116" width="40" height="72" fill={`url(#${uid}-shimmer)`} opacity="0.24" />
        <rect x="145" y="115" width="40" height="72" fill={`url(#${uid}-shimmer)`} opacity="0.24" />

        {/* Outer sleeves & lapel edges */}
        <path
          d="M72 86 C48 92 26 106 20 132 L38 142 L56 116 L76 112 Z"
          fill={`url(#${uid}-coat)`}
          stroke="#04060a"
          strokeWidth="2.5"
        />
        <path
          d="M148 86 C172 92 194 106 200 132 L182 142 L164 116 L144 112 Z"
          fill={`url(#${uid}-coat)`}
          stroke="#04060a"
          strokeWidth="2.5"
        />
        {/* Warm amber top-left shoulder highlight + cool cyan right rim */}
        <path d="M72 88 C50 93 31 106 24 127" fill="none" stroke="#fbbf24" strokeWidth="2.4" opacity="0.55" strokeLinecap="round" />
        <path d="M148 88 C170 93 189 106 196 127" fill="none" stroke="#38bdf8" strokeWidth="2.4" opacity="0.65" strokeLinecap="round" />

        {/* Hands in fingerless gloves gripping the coat open */}
        <g>
          {/* Left hand */}
          <path d="M23 134 C16 138 16 148 24 152 L39 149 L38 134 Z" fill="#1e293b" stroke="#05070b" strokeWidth="2" />
          <ellipse cx="38" cy="138" rx="4.2" ry="3.2" fill={`url(#${uid}-skin)`} />
          <ellipse cx="39" cy="143" rx="4.2" ry="3" fill={`url(#${uid}-skin)`} />
          <ellipse cx="37" cy="148" rx="3.8" ry="2.8" fill={`url(#${uid}-skin)`} />
          <circle cx="38" cy="143" r="1.4" fill="#fbbf24" />
          {/* Right hand */}
          <path d="M197 134 C204 138 204 148 196 152 L181 149 L182 134 Z" fill="#1e293b" stroke="#05070b" strokeWidth="2" />
          <ellipse cx="182" cy="138" rx="4.2" ry="3.2" fill={`url(#${uid}-skin)`} />
          <ellipse cx="181" cy="143" rx="4.2" ry="3" fill={`url(#${uid}-skin)`} />
          <ellipse cx="183" cy="148" rx="3.8" ry="2.8" fill={`url(#${uid}-skin)`} />
          {/* Watch glint */}
          <rect x="188" y="131" width="7" height="4" rx="1" fill="#e2e8f0" stroke="#475569" strokeWidth="0.8" />
        </g>
      </g>

      {/* Oversized dramatic hoodie cowl & deep film-noir shadow */}
      <g>
        <path
          d="M66 96 C62 64 74 28 110 24 C146 28 158 64 154 96 C140 109 80 109 66 96 Z"
          fill={`url(#${uid}-coat)`}
          stroke="#04060a"
          strokeWidth="3"
        />
        {/* Cowl cloth fold shadows */}
        <path d="M77 45 C68 62 69 80 76 94" fill="none" stroke="#090d14" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M143 45 C152 62 151 80 144 94" fill="none" stroke="#090d14" strokeWidth="3.5" strokeLinecap="round" />
        {/* Dramatic warm key & cool rim lighting on hood */}
        <path d="M75 47 C82 32 95 27 109 27" fill="none" stroke="#fde68a" strokeWidth="3" opacity="0.58" strokeLinecap="round" />
        <path d="M116 27 C137 29 149 48 151 74" fill="none" stroke="#38bdf8" strokeWidth="2.8" opacity="0.7" strokeLinecap="round" />
        {/* Deep dark shadow void inside hood */}
        <path
          d="M80 91 C76 68 85 40 110 38 C135 40 144 68 140 91 C128 100 92 100 80 91 Z"
          fill={`url(#${uid}-hood-void)`}
          stroke="#020305"
          strokeWidth="2"
        />
        {/* Lower face emerging from hood shadow with stubble & sly smirk */}
        <path
          d="M88 76 C89 92 98 101 110 101 C122 101 131 92 132 76 C122 80 98 80 88 76 Z"
          fill={`url(#${uid}-skin)`}
        />
        {/* Stubble shade */}
        <path
          d="M90 83 C92 95 100 101 110 101 C120 101 128 95 130 83 C121 88 99 88 90 83 Z"
          fill="#292524"
          opacity="0.34"
        />
        {/* Nose tip catching warm light */}
        <path d="M107 71 L110 80 L114 78" fill="none" stroke="#d6a584" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        {/* Crooked sly smirk + gold tooth glint */}
        <path d="M98 87 Q110 95 123 84" fill="none" stroke="#1c1917" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M112 88 L119 86 L118 90 L112 91 Z" fill="#fef3c7" />
        <rect x="115.5" y="86.8" width="2.8" height="3.2" fill="#fbbf24" rx="0.5" />

        {/* Glowing mischievous eyes deep in the shadow */}
        <g className={animated ? 'avatar-blink' : ''} style={{ transformOrigin: '110px 66px' }} filter={`url(#${uid}-glow)`}>
          <path d="M92 64 Q99 60 105 66 Q99 69 92 64 Z" fill="#fbbf24" />
          <path d="M128 64 Q121 60 115 66 Q121 69 128 64 Z" fill="#fbbf24" />
          <circle cx="100" cy="65" r="1.8" fill="#fef9c3" />
          <circle cx="120" cy="65" r="1.8" fill="#fef9c3" />
        </g>

        {/* Hoodie collar & knotted drawstrings */}
        <path d="M74 94 Q110 111 146 94 L141 108 Q110 120 79 108 Z" fill="#1f2937" stroke="#04060a" strokeWidth="2.2" />
        <path d="M98 106 C96 122 92 132 95 144" fill="none" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M122 106 C124 122 127 131 124 141" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="93.5" y="142" width="3.2" height="5" rx="1" fill="#f59e0b" />
        <rect x="122.4" y="139" width="3.2" height="5" rx="1" fill="#f59e0b" />
      </g>

      {/* Subtle mini badge pinned to hoodie */}
      <circle cx="109" cy="148" r="11" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.5" opacity="0.9" />
      <text x="109" y="151.5" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#fbbf24" fontFamily="monospace">
        24/7
      </text>
    </g>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. BIEP-BERND — Happy-brummeliger adipöser Aztec-Barcode                   */
/* -------------------------------------------------------------------------- */
function AztecArt({ uid, animated }: { uid: string; animated: boolean }) {
  return (
    <g>
      <defs>
        <radialGradient id={`${uid}-paper`} cx="0.34" cy="0.28" r="0.78">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="52%" stopColor="#eef2f6" />
          <stop offset="82%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </radialGradient>
        <linearGradient id={`${uid}-belly-shade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f172a" stopOpacity="0" />
          <stop offset="68%" stopColor="#0f172a" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.42" />
        </linearGradient>
        <linearGradient id={`${uid}-laser`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0" />
          <stop offset="18%" stopColor="#22d3ee" stopOpacity="0.9" />
          <stop offset="50%" stopColor="#ecfeff" stopOpacity="1" />
          <stop offset="82%" stopColor="#22d3ee" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${uid}-body-clip`}>
          <path d="M48 58 C46 34 72 28 110 28 C148 28 174 34 172 58 C184 98 188 152 174 182 C164 202 138 208 110 208 C82 208 56 202 46 182 C32 152 36 98 48 58 Z" />
        </clipPath>
      </defs>

      {/* Chunky short legs & oversized retro red-white sneakers */}
      <g>
        <path d="M74 198 L70 229 L96 229 L98 198 Z" fill="#1e293b" stroke="#06090f" strokeWidth="2.6" />
        <path d="M122 198 L124 229 L150 229 L146 198 Z" fill="#111827" stroke="#06090f" strokeWidth="2.6" />
        {/* Left sneaker */}
        <path d="M51 232 C50 224 64 221 96 225 L98 245 L46 245 C44 239 46 235 51 232 Z" fill="#dc2626" stroke="#090d14" strokeWidth="2.6" />
        <path d="M46 241 L98 241 L97 248 L47 248 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
        <path d="M59 233 Q67 228 76 231" fill="none" stroke="#fef2f2" strokeWidth="2.4" strokeLinecap="round" />
        {/* Right sneaker */}
        <path d="M169 232 C170 224 156 221 124 225 L122 245 L174 245 C176 239 174 235 169 232 Z" fill="#b91c1c" stroke="#090d14" strokeWidth="2.6" />
        <path d="M122 241 L174 241 L173 248 L123 248 Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.6" />
        <path d="M161 233 Q153 228 144 231" fill="none" stroke="#fee2e2" strokeWidth="2.4" strokeLinecap="round" />
      </g>

      {/* Stubby arms — left proudly on chubby hip, right giving cheerful wave */}
      <g>
        <path
          d="M44 128 C21 132 18 158 37 167"
          fill="none"
          stroke="#1e293b"
          strokeWidth="15"
          strokeLinecap="round"
        />
        <path
          d="M44 128 C21 132 18 158 37 167"
          fill="none"
          stroke="#334155"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <circle cx="38" cy="167" r="9" fill="#0f172a" stroke="#020617" strokeWidth="2" />

        <path
          d="M175 128 C195 120 202 104 196 92"
          fill="none"
          stroke="#0f172a"
          strokeWidth="15"
          strokeLinecap="round"
        />
        <path
          d="M175 128 C195 120 202 104 196 92"
          fill="none"
          stroke="#263349"
          strokeWidth="9"
          strokeLinecap="round"
        />
        {/* White cartoon glove hand */}
        <circle cx="195" cy="89" r="10" fill="#f1f5f9" stroke="#0f172a" strokeWidth="2.4" />
        <ellipse cx="187" cy="86" rx="4" ry="3" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.6" />
      </g>

      {/* Rotund pillow-shaped 3D Aztec barcode torso */}
      <path
        d="M48 58 C46 34 72 28 110 28 C148 28 174 34 172 58 C184 98 188 152 174 182 C164 202 138 208 110 208 C82 208 56 202 46 182 C32 152 36 98 48 58 Z"
        fill={`url(#${uid}-paper)`}
        stroke="#090d14"
        strokeWidth="3.2"
      />

      {/* Inside clipped rotund body: crisp Aztec barcode grid + concentric bullseye + thermal creases */}
      <g clipPath={`url(#${uid}-body-clip)`}>
        {/* Ticket top thermal notch & orange edge strip */}
        <rect x="30" y="26" width="160" height="10" fill="#0284c7" opacity="0.25" />

        {/* Outer Aztec pixel modules framing the plump torso */}
        <g fill="#0f172a" opacity="0.93">
          {AZTEC_MODULES.map(([col, row]) => (
            <rect
              key={`${col}-${row}`}
              x={44 + col * 12}
              y={40 + row * 15}
              width="10.2"
              height="12.5"
              rx="1.4"
            />
          ))}
        </g>

        {/* Iconic concentric Aztec bullseye finder square sitting proudly on his chubby belly */}
        <g transform="translate(110 144)">
          <rect x="-32" y="-29" width="64" height="58" rx="4" fill="#f8fafc" />
          <rect x="-27" y="-24" width="54" height="48" rx="3" fill="#0f172a" />
          <rect x="-20" y="-17.5" width="40" height="35" rx="2.5" fill="#f8fafc" />
          <rect x="-13" y="-11.5" width="26" height="23" rx="2" fill="#0f172a" />
          <rect x="-6.5" y="-6" width="13" height="12" rx="1.2" fill="#f8fafc" />
          <rect x="-2.8" y="-2.5" width="5.6" height="5" rx="0.6" fill="#0f172a" />
        </g>

        {/* Subtle chubby belly roll crease & thermal paper shading */}
        <path d="M52 174 Q110 194 168 174" fill="none" stroke="#475569" strokeWidth="2.5" opacity="0.45" />
        <path d="M62 114 Q110 124 158 114" fill="none" stroke="#94a3b8" strokeWidth="1.8" opacity="0.5" />
        {/* Warm key sheen & deep belly volume shadow */}
        <ellipse cx="78" cy="70" rx="52" ry="44" fill={`url(#${uid}-key-warm)`} />
        <rect x="28" y="24" width="164" height="190" fill={`url(#${uid}-belly-shade)`} />
        {/* Cyan right-side subway rim light */}
        <path d="M168 48 C184 98 184 152 169 184" fill="none" stroke="#38bdf8" strokeWidth="8" opacity="0.32" filter={`url(#${uid}-soft)`} />

        {/* Live animated cyan scanner laser sweeping across his belly */}
        <g className={animated ? 'avatar-scan-beam' : ''}>
          <rect x="34" y="130" width="152" height="12" fill="#22d3ee" opacity="0.22" filter={`url(#${uid}-soft)`} />
          <rect x="34" y="135" width="152" height="2.8" fill={`url(#${uid}-laser)`} />
        </g>
      </g>

      {/* Dog-eared folded corner on top-right */}
      <path d="M152 29 L172 47 L154 49 Z" fill="#cbd5e1" stroke="#334155" strokeWidth="1.6" strokeLinejoin="round" />

      {/* Expressive happy-grumpy face panel integrated cleanly in upper torso */}
      <g>
        <rect x="64" y="55" width="92" height="58" rx="18" fill="#f8fafc" opacity="0.96" />
        <rect x="64" y="55" width="92" height="58" rx="18" fill="none" stroke="#0f172a" strokeWidth="1.5" opacity="0.16" />

        {/* Plump rosy pink cheeks */}
        <ellipse cx="78" cy="87" rx="11" ry="7" fill="#fb7185" opacity="0.55" />
        <ellipse cx="142" cy="87" rx="11" ry="7" fill="#fb7185" opacity="0.55" />
        <circle cx="75" cy="85" r="2.2" fill="#ffe4e6" opacity="0.8" />
        <circle cx="139" cy="85" r="2.2" fill="#ffe4e6" opacity="0.8" />

        {/* Happy twinkling squinting eyes under grumpy brows */}
        <g className={animated ? 'avatar-blink' : ''} style={{ transformOrigin: '110px 77px' }}>
          <ellipse cx="90" cy="77" rx="7.5" ry="7.2" fill="#0f172a" />
          <ellipse cx="130" cy="77" rx="7.5" ry="7.2" fill="#0f172a" />
          <circle cx="88" cy="74.5" r="2.6" fill="#ffffff" />
          <circle cx="128" cy="74.5" r="2.6" fill="#ffffff" />
          <circle cx="92.5" cy="79" r="1.1" fill="#38bdf8" />
          <circle cx="132.5" cy="79" r="1.1" fill="#38bdf8" />
        </g>

        {/* Thick grumpy furrowed V-eyebrows (the comic contrast with his happy grin!) */}
        <path d="M74 63 L103 72 L100 65 L77 57 Z" fill="#0f172a" stroke="#020617" strokeWidth="1" strokeLinejoin="round" />
        <path d="M146 63 L117 72 L120 65 L143 57 Z" fill="#0f172a" stroke="#020617" strokeWidth="1" strokeLinejoin="round" />

        {/* Stubby cute nose */}
        <path d="M107 80 Q110 86 114 81" fill="none" stroke="#475569" strokeWidth="2.4" strokeLinecap="round" />

        {/* Big stubborn happy-grumpy wide grin with tiny underbite tooth */}
        <path
          d="M86 91 C96 105 124 106 135 89 C125 94 96 94 86 91 Z"
          fill="#7f1d1d"
          stroke="#0f172a"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path d="M101 99 Q110 96 119 99 Q110 103 101 99 Z" fill="#fb7185" />
        {/* Cheeky underbite tooth */}
        <path d="M119 93 L125 92 L123 97 L119 96 Z" fill="#ffffff" stroke="#0f172a" strokeWidth="1" />
      </g>

      {/* Tiny bright "BIEP!" tag sticker at top corner */}
      <g transform="translate(52 24) rotate(-11)">
        <rect width="34" height="14" rx="3" fill="#22d3ee" stroke="#083344" strokeWidth="1.6" />
        <text x="17" y="10" textAnchor="middle" fontSize="7.6" fontWeight="900" fill="#083344" fontFamily="monospace">
          BIEP!
        </text>
      </g>
    </g>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. ROCCO ROTIER — Ticket-Straßenwerber mit rotierendem Pfeilschild         */
/* -------------------------------------------------------------------------- */
function SpinnerArt({ uid, animated }: { uid: string; animated: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-ticket-gold`} x1="0.1" y1="0" x2="0.95" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={`${uid}-ticket-red`} x1="0" y1="0" x2="1" y2="0.8">
          <stop offset="0%" stopColor="#f43f5e" />
          <stop offset="55%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
        <linearGradient id={`${uid}-denim`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="55%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={`${uid}-arrow`} x1="0" y1="0" x2="1" y2="0.5">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="50%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#facc15" />
        </linearGradient>
      </defs>

      {/* Wide dynamic hip-hop street stance legs & skate sneakers */}
      <g>
        <path d="M84 185 L58 232 L85 236 L104 192 Z" fill={`url(#${uid}-denim)`} stroke="#06090f" strokeWidth="2.6" />
        <path d="M116 192 L134 236 L160 232 L136 185 Z" fill={`url(#${uid}-denim)`} stroke="#06090f" strokeWidth="2.6" />
        {/* Cuffed denim rims */}
        <path d="M58 227 L86 231 L85 236 L57 232 Z" fill="#64748b" stroke="#0f172a" strokeWidth="1.2" />
        <path d="M133 231 L160 227 L161 232 L134 236 Z" fill="#475569" stroke="#0f172a" strokeWidth="1.2" />
        {/* Wallet chain */}
        <path d="M77 192 Q66 208 75 218" fill="none" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="3 2" />
        {/* Left skate shoe */}
        <path d="M40 245 C40 234 54 228 84 233 L86 248 L40 248 Z" fill="#facc15" stroke="#090d14" strokeWidth="2.4" />
        <path d="M40 244 L86 244 L86 249 L40 249 Z" fill="#0f172a" />
        <path d="M55 236 L67 238" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" />
        {/* Right skate shoe */}
        <path d="M178 245 C178 234 164 228 134 233 L132 248 L178 248 Z" fill="#eab308" stroke="#090d14" strokeWidth="2.4" />
        <path d="M132 244 L178 244 L178 249 L132 249 Z" fill="#0f172a" />
        <path d="M163 236 L151 238" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      {/* Left arm balancing out dynamically */}
      <g>
        <path d="M56 126 C32 134 22 152 20 166" fill="none" stroke="#0f172a" strokeWidth="16" strokeLinecap="round" />
        <path d="M56 126 C32 134 22 152 20 166" fill="none" stroke="#1e3a5f" strokeWidth="10" strokeLinecap="round" />
        {/* Peace/cool hand in fingerless glove */}
        <circle cx="19" cy="168" r="8.5" fill="#111827" stroke="#020617" strokeWidth="2" />
        <path d="M14 173 L11 182 M20 175 L21 183" stroke="#e2b494" strokeWidth="3.2" strokeLinecap="round" />
      </g>

      {/* 3D Cardboard Side Depth Bevel of giant perforated Ticket Costume */}
      <path
        d="M159 68 L168 74 L166 106 A12 12 0 0 0 166 130 L165 189 L156 193 Z"
        fill="#78350f"
        stroke="#090d14"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Giant Oversized Perforated Paper Ticket Costume */}
      <g transform="rotate(-3 108 130)">
        <path
          d="M55 64 L158 64 L158 106 A13 13 0 0 0 158 132 L158 190 L55 190 L55 132 A13 13 0 0 0 55 106 Z"
          fill={`url(#${uid}-ticket-gold)`}
          stroke="#090d14"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Crimson Hochbahn top & bottom ticket bands */}
        <path d="M57 66 L156 66 L156 87 L57 87 Z" fill={`url(#${uid}-ticket-red)`} />
        <path d="M57 166 L156 166 L156 188 L57 188 Z" fill={`url(#${uid}-ticket-red)`} />
        {/* Inner vintage border frame */}
        <rect x="64" y="92" width="85" height="69" rx="5" fill="#fef3c7" stroke="#92400e" strokeWidth="1.8" strokeDasharray="4 2" />
        {/* Horizontal perforation line through side notches */}
        <line x1="68" y1="119" x2="145" y2="119" stroke="#b45309" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.45" />

        {/* Header text on ticket costume */}
        <text x="106" y="80" textAnchor="middle" fontSize="11" fontWeight="900" fill="#fef9c3" letterSpacing="1.6" fontFamily="monospace">
          ★ HVV-TIPP ★
        </text>
        <text x="106" y="180" textAnchor="middle" fontSize="9.2" fontWeight="900" fill="#fde68a" letterSpacing="1" fontFamily="monospace">
          RING AB · ENTW.
        </text>

        {/* Peeling tape patch & mini graffiti tag for worn street vibe */}
        <rect x="132" y="148" width="22" height="8" rx="1" fill="#e2e8f0" opacity="0.7" transform="rotate(24 143 152)" />
        <text x="69" y="157" fontSize="6.5" fontWeight="900" fill="#0ea5e9" fontFamily="monospace">HH</text>

        {/* Hyped-up grinning winking mascot face inside ticket cutout */}
        <g>
          {/* Left energetic eye */}
          <ellipse cx="91" cy="115" rx="7" ry="8.5" fill="#0f172a" />
          <circle cx="89" cy="112" r="2.8" fill="#ffffff" />
          {/* Right winking eye */}
          <path d="M114 115 Q122 108 130 115" fill="none" stroke="#0f172a" strokeWidth="3.6" strokeLinecap="round" />
          {/* Raised excited brows */}
          <path d="M81 103 Q91 98 99 103" fill="none" stroke="#7c2d12" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M114 102 Q122 97 131 103" fill="none" stroke="#7c2d12" strokeWidth="2.8" strokeLinecap="round" />
          {/* Rosy cheeks + tiny hustle sweatdrop */}
          <ellipse cx="78" cy="126" rx="7" ry="4.5" fill="#fb7185" opacity="0.6" />
          <ellipse cx="134" cy="126" rx="7" ry="4.5" fill="#fb7185" opacity="0.6" />
          <path d="M141 102 C144 108 145 111 141 112 C137 111 138 108 141 102 Z" fill="#38bdf8" />
          {/* Huge enthusiastic grin */}
          <path d="M85 129 Q106 156 128 129 Z" fill="#7f1d1d" stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M88 130 L125 130 L122 136 L91 136 Z" fill="#ffffff" />
          <path d="M98 142 Q106 138 115 142 Q106 149 98 142 Z" fill="#fb7185" />
        </g>

        {/* Warm top-left key highlight */}
        <path d="M58 66 L108 66 L64 112 L58 95 Z" fill="#ffffff" opacity="0.16" />

        {/* Cocked street knit beanie perched on upper-left ticket corner */}
        <g transform="translate(76 47) rotate(-16)">
          <path d="M-24 18 C-22 -8 22 -8 24 18 Z" fill="#dc2626" stroke="#090d14" strokeWidth="2.6" />
          <path d="M-19 10 L19 10" stroke="#fef3c7" strokeWidth="4" />
          <rect x="-27" y="14" width="54" height="10" rx="4" fill="#1e293b" stroke="#090d14" strokeWidth="2.2" />
          <circle cx="0" cy="-4" r="6" fill="#facc15" stroke="#090d14" strokeWidth="2" />
        </g>
      </g>

      {/* Chunky DJ headphones dangling loosely near bottom edge */}
      <g transform="translate(106 186)">
        <path d="M-22 -4 Q0 12 22 -4" fill="none" stroke="#94a3b8" strokeWidth="3.5" />
        <rect x="-28" y="-10" width="10" height="15" rx="4" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.6" />
        <rect x="18" y="-10" width="10" height="15" rx="4" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.6" />
      </g>

      {/* Raised right arm spinning the GIANT street-advertising ARROW sign */}
      <g>
        <path d="M155 112 C175 98 179 78 164 52" fill="none" stroke="#0f172a" strokeWidth="16" strokeLinecap="round" />
        <path d="M155 112 C175 98 179 78 164 52" fill="none" stroke="#1e3a5f" strokeWidth="10" strokeLinecap="round" />
        {/* Cyan rim light on raised sleeve */}
        <path d="M161 108 C176 96 180 78 168 56" fill="none" stroke="#38bdf8" strokeWidth="2.5" opacity="0.65" strokeLinecap="round" />
      </g>

      {/* LIVE CONTINUOUSLY ROTATING / SPINNING GIANT ARROW STREET SIGN */}
      <g transform="translate(158 46)">
        {/* Subtle motion blur spin ring */}
        <ellipse
          cx="0"
          cy="0"
          rx="42"
          ry="42"
          fill="none"
          stroke="#fde047"
          strokeWidth="2.2"
          strokeDasharray="12 16 6 20"
          opacity={animated ? '0.48' : '0.2'}
        />
        <g className={animated ? 'avatar-sign-spin' : ''}>
          {/* Wooden board shadow backplate */}
          <path
            d="M-52 -15 L12 -15 L12 -27 L56 2 L12 31 L12 19 L-52 19 L-42 2 Z"
            fill="#450a0a"
            transform="translate(2 3)"
          />
          {/* Giant glowing neon-striped arrow sign */}
          <path
            d="M-52 -16 L12 -16 L12 -28 L56 0 L12 28 L12 16 L-52 16 L-41 0 Z"
            fill={`url(#${uid}-arrow)`}
            stroke="#090d14"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Inner cream racing stripe */}
          <path
            d="M-40 -10 L15 -10 L15 -19 L46 0 L15 19 L15 10 L-40 10 L-33 0 Z"
            fill="#fffbeb"
            stroke="#b91c1c"
            strokeWidth="1.6"
          />
          <text
            x="1"
            y="4"
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="900"
            fill="#991b1b"
            letterSpacing="0.8"
            fontFamily="sans-serif"
          >
            TARIF!
          </text>
          {/* Retro marquee lightbulb dots along arrow rim */}
          <circle cx="-36" cy="-13" r="2.2" fill="#fef08a" />
          <circle cx="-12" cy="-13" r="2.2" fill="#fef08a" />
          <circle cx="10" cy="-13" r="2.2" fill="#fef08a" />
          <circle cx="-36" cy="13" r="2.2" fill="#fef08a" />
          <circle cx="-12" cy="13" r="2.2" fill="#fef08a" />
          <circle cx="10" cy="13" r="2.2" fill="#fef08a" />
          <circle cx="49" cy="0" r="2.5" fill="#ffffff" />
        </g>
        {/* Spinning gloved hand pivot */}
        <circle cx="0" cy="0" r="7.5" fill="#111827" stroke="#facc15" strokeWidth="1.8" />
      </g>
    </g>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. UNDERCOVER-UWE — Sehr „unauffälliger“ Zivil-Kontrolleur                 */
/* -------------------------------------------------------------------------- */
function KontrolleurArt({ uid, animated }: { uid: string; animated: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-bomber`} x1="0.1" y1="0" x2="0.95" y2="1">
          <stop offset="0%" stopColor="#881337" />
          <stop offset="48%" stopColor="#4c0519" />
          <stop offset="100%" stopColor="#1e1b2e" />
        </linearGradient>
        <linearGradient id={`${uid}-uwe-skin`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#f0c4a4" />
          <stop offset="55%" stopColor="#cf9873" />
          <stop offset="100%" stopColor="#8c5c40" />
        </linearGradient>
        <linearGradient id={`${uid}-shades`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="35%" stopColor="#090d14" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
      </defs>

      {/* Straight sensible jeans & rugged hiking boots */}
      <g>
        <path d="M77 183 L74 233 L103 233 L106 186 Z" fill="#1e3a5f" stroke="#06090f" strokeWidth="2.6" />
        <path d="M114 186 L117 233 L146 233 L143 183 Z" fill="#172c49" stroke="#06090f" strokeWidth="2.6" />
        <rect x="74" y="227" width="29" height="6" fill="#475569" stroke="#0f172a" strokeWidth="1.2" />
        <rect x="117" y="227" width="29" height="6" fill="#334155" stroke="#0f172a" strokeWidth="1.2" />
        {/* Hiking boots */}
        <path d="M62 239 C62 232 72 230 103 232 L104 248 L59 248 Z" fill="#5c3a21" stroke="#090d14" strokeWidth="2.5" />
        <path d="M59 244 L104 244 L104 249 L59 249 Z" fill="#111827" />
        <path d="M158 239 C158 232 148 230 117 232 L116 248 L161 248 Z" fill="#452915" stroke="#090d14" strokeWidth="2.5" />
        <path d="M116 244 L161 244 L161 249 L116 249 Z" fill="#111827" />
      </g>

      {/* Stocky burgundy/navy retro bomber jacket */}
      <g>
        {/* Right arm resting casually on hip */}
        <path d="M63 116 C38 128 35 162 63 173" fill="none" stroke="#0f172a" strokeWidth="20" strokeLinecap="round" />
        <path d="M63 116 C38 128 35 162 63 173" fill="none" stroke="#1e293b" strokeWidth="14" strokeLinecap="round" />
        <circle cx="65" cy="173" r="9.5" fill={`url(#${uid}-uwe-skin)`} stroke="#0f172a" strokeWidth="2.2" />

        {/* Left arm holding folded "casual" newspaper */}
        <path d="M157 116 C181 128 184 156 162 169" fill="none" stroke="#090d14" strokeWidth="20" strokeLinecap="round" />
        <path d="M157 116 C181 128 184 156 162 169" fill="none" stroke="#182234" strokeWidth="14" strokeLinecap="round" />

        {/* Folded newspaper ("MOIN POST" upside down!) */}
        <g transform="translate(154 139) rotate(14)">
          <rect width="38" height="28" rx="2" fill="#e2e8f0" stroke="#1e293b" strokeWidth="2" />
          <rect x="4" y="4" width="30" height="5" fill="#0f172a" />
          <line x1="4" y1="13" x2="21" y2="13" stroke="#475569" strokeWidth="2" />
          <line x1="4" y1="18" x2="32" y2="18" stroke="#64748b" strokeWidth="1.6" />
          <line x1="4" y1="22" x2="26" y2="22" stroke="#64748b" strokeWidth="1.6" />
          <text x="19" y="8.2" textAnchor="middle" fontSize="4.6" fontWeight="900" fill="#f8fafc" fontFamily="serif">
            MOIN POST
          </text>
        </g>
        <circle cx="160" cy="168" r="9" fill={`url(#${uid}-uwe-skin)`} stroke="#0f172a" strokeWidth="2.2" />

        {/* Main bomber torso */}
        <path
          d="M64 104 C82 96 138 96 156 104 L161 180 C140 190 80 190 59 180 Z"
          fill={`url(#${uid}-bomber)`}
          stroke="#090d14"
          strokeWidth="3"
        />
        {/* Warm shoulder highlight + cyan rim */}
        <path d="M67 107 C76 102 89 100 98 100" fill="none" stroke="#fda4af" strokeWidth="2.4" opacity="0.55" strokeLinecap="round" />
        <path d="M155 107 L159 175" fill="none" stroke="#38bdf8" strokeWidth="2.6" opacity="0.55" strokeLinecap="round" />

        {/* Center ribbed collar & metallic zipper */}
        <path d="M88 99 Q110 112 132 99 L128 110 Q110 119 92 110 Z" fill="#0f172a" stroke="#020617" strokeWidth="1.8" />
        <line x1="110" y1="114" x2="110" y2="185" stroke="#cbd5e1" strokeWidth="2.2" strokeDasharray="3 2" opacity="0.65" />
        {/* Ribbed jacket waistband */}
        <path d="M60 176 Q110 186 160 176 L158 188 Q110 197 62 188 Z" fill="#0f172a" stroke="#020617" strokeWidth="2" />

        {/* DEAD GIVEAWAY #1: Official bright blue "PRÜFDIENST" lanyard badge blatantly dangling out */}
        <g transform="translate(106 116) rotate(4)">
          <line x1="0" y1="-6" x2="4" y2="16" stroke="#0284c7" strokeWidth="3.6" />
          <rect x="-10" y="15" width="28" height="20" rx="2.5" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.8" />
          <rect x="-10" y="15" width="28" height="6" rx="1" fill="#0284c7" />
          <text x="4" y="29" textAnchor="middle" fontSize="6.4" fontWeight="900" fill="#0c4a6e" fontFamily="monospace">
            PRÜF!
          </text>
        </g>

        {/* DEAD GIVEAWAY #2: Rugged black HVV Prüfgerät (barcode scanner) sticking out of chest pocket! */}
        <g transform="translate(65 110) rotate(-14)">
          <rect width="23" height="36" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="2" />
          {/* Glowing scanner screen */}
          <rect
            x="3.5"
            y="4"
            width="16"
            height="14"
            rx="1.5"
            fill="#06b6d4"
            className={animated ? 'avatar-led-pulse' : ''}
            filter={`url(#${uid}-glow)`}
          />
          <text x="11.5" y="13" textAnchor="middle" fontSize="4.8" fontWeight="900" fill="#083344" fontFamily="monospace">
            SCAN
          </text>
          {/* Red laser emitter top window */}
          <rect x="6" y="-2.5" width="11" height="3.5" rx="1" fill="#ef4444" />
          <circle cx="8" cy="23" r="1.6" fill="#94a3b8" />
          <circle cx="15" cy="23" r="1.6" fill="#22c55e" />
        </g>
        {/* Pocket flap trying and failing to cover it */}
        <rect x="66" y="134" width="26" height="17" rx="2" fill="#6b0f2a" stroke="#090d14" strokeWidth="1.8" />

        {/* Overly loud "fellow kids" neon-orange diagonal fanny pack (Bauchtasche) */}
        <path d="M62 152 L152 108" stroke="#111827" strokeWidth="8.5" strokeLinecap="round" />
        <g transform="translate(120 144) rotate(-22)">
          <path d="M-28 -10 Q0 -16 28 -10 L25 12 Q0 18 -25 12 Z" fill="#f97316" stroke="#090d14" strokeWidth="2.4" />
          <path d="M-22 -2 Q0 -7 22 -2" fill="none" stroke="#111827" strokeWidth="2.4" />
          <rect x="-4" y="-6" width="8" height="4" rx="1" fill="#fde047" />
          <text x="0" y="9" textAnchor="middle" fontSize="6.2" fontWeight="900" fill="#431407" fontFamily="sans-serif">
            COOL
          </text>
        </g>
      </g>

      {/* Head with subtle suspicious glance animation */}
      <g className={animated ? 'avatar-head-tilt' : ''} style={{ transformOrigin: '110px 92px' }}>
        {/* Neck */}
        <rect x="97" y="88" width="26" height="16" rx="4" fill="#b77f5c" stroke="#090d14" strokeWidth="2" />
        {/* Ears */}
        <ellipse cx="75" cy="67" rx="6.5" ry="9" fill="#c98e6b" stroke="#090d14" strokeWidth="2.2" />
        <ellipse cx="145" cy="67" rx="6.5" ry="9" fill="#a87050" stroke="#090d14" strokeWidth="2.2" />
        {/* Square stern weathered face */}
        <path
          d="M78 52 C78 30 142 30 142 52 L140 81 C138 96 124 101 110 101 C96 101 82 96 80 81 Z"
          fill={`url(#${uid}-uwe-skin)`}
          stroke="#090d14"
          strokeWidth="2.8"
        />
        {/* Grey-brown side hair tufts peeking under the backwards cap */}
        <path d="M77 54 C72 58 73 66 78 67 Z" fill="#6b7280" stroke="#1f2937" strokeWidth="1.2" />
        <path d="M143 54 C148 58 147 66 142 67 Z" fill="#4b5563" stroke="#1f2937" strokeWidth="1.2" />

        {/* Backwards mustard-yellow snapback cap */}
        <g>
          {/* Cap brim sticking backwards to the right */}
          <path d="M134 45 L167 48 C168 55 160 58 138 56 Z" fill="#a16207" stroke="#090d14" strokeWidth="2.5" />
          {/* Dome */}
          <path d="M75 51 C73 24 147 24 145 51 Z" fill="#eab308" stroke="#090d14" strokeWidth="2.8" />
          <path d="M84 36 C95 29 112 27 124 30" fill="none" stroke="#fef08a" strokeWidth="2.8" opacity="0.65" strokeLinecap="round" />
          {/* Cutout arch & plastic snapback strap facing FRONT on his forehead */}
          <path d="M95 51 A15 11 0 0 1 125 51 Z" fill="#d9a482" stroke="#090d14" strokeWidth="2" />
          <rect x="92" y="46" width="36" height="6" rx="2" fill="#1e293b" stroke="#090d14" strokeWidth="1.5" />
          <circle cx="104" cy="49" r="1.2" fill="#94a3b8" />
          <circle cx="110" cy="49" r="1.2" fill="#94a3b8" />
          <circle cx="116" cy="49" r="1.2" fill="#94a3b8" />
        </g>

        {/* Skeptical raised left eyebrow peeking over aviator shades */}
        <path d="M84 56 Q94 51 103 57" fill="none" stroke="#374151" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M117 58 L135 55" fill="none" stroke="#374151" strokeWidth="3.2" strokeLinecap="round" />

        {/* Dark reflective aviator sunglasses */}
        <g>
          <path
            d="M80 61 L107 61 L105 74 C102 79 84 79 81 72 Z"
            fill={`url(#${uid}-shades)`}
            stroke="#fbbf24"
            strokeWidth="2.2"
          />
          <path
            d="M113 61 L140 61 L139 72 C136 79 118 79 115 74 Z"
            fill={`url(#${uid}-shades)`}
            stroke="#fbbf24"
            strokeWidth="2.2"
          />
          <line x1="106" y1="62" x2="114" y2="62" stroke="#fbbf24" strokeWidth="2.4" />
          {/* Glossy diagonal reflections */}
          <path d="M84 63 L93 63 L87 74 L82 72 Z" fill="#38bdf8" opacity="0.45" />
          <path d="M117 63 L126 63 L120 74 L115 72 Z" fill="#fde68a" opacity="0.4" />
        </g>

        {/* Broad nose */}
        <path d="M106 72 C104 79 107 82 110 82 C113 82 116 79 114 72" fill="#c98e6b" stroke="#5c3a21" strokeWidth="1.8" />

        {/* Enormous bushy handlebar mustache */}
        <path
          d="M110 81 C97 78 85 83 82 92 C90 95 96 90 110 89 C124 90 130 95 138 92 C135 83 123 78 110 81 Z"
          fill="#4b5563"
          stroke="#111827"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M91 86 Q100 83 108 85 M113 85 Q122 83 130 86" fill="none" stroke="#9ca3af" strokeWidth="1.5" strokeLinecap="round" />

        {/* Deadpan subtle smirk beneath mustache */}
        <path d="M102 94 Q111 96 119 92" fill="none" stroke="#451a03" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </g>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. MÜNZ-MANNI — Launischer, zugeklebter Fahrkartenautomat                  */
/* -------------------------------------------------------------------------- */
function AutomatArt({ uid, animated }: { uid: string; animated: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-cab-red`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="48%" stopColor="#b91c1c" />
          <stop offset="100%" stopColor="#6b0f1a" />
        </linearGradient>
        <linearGradient id={`${uid}-cab-blue`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e3a5f" />
          <stop offset="55%" stopColor="#0f233c" />
          <stop offset="100%" stopColor="#07111f" />
        </linearGradient>
        <linearGradient id={`${uid}-crt`} x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0%" stopColor="#082f49" />
          <stop offset="55%" stopColor="#0c1929" />
          <stop offset="100%" stopColor="#030712" />
        </linearGradient>
      </defs>

      {/* Stubby hydraulic accordion legs & heavy steel tread boots */}
      <g>
        <rect x="73" y="198" width="22" height="32" rx="3" fill="#334155" stroke="#090d14" strokeWidth="2.6" />
        <path d="M74 206 L94 206 M74 214 L94 214 M74 222 L94 222" stroke="#0f172a" strokeWidth="2.4" />
        <rect x="121" y="198" width="22" height="32" rx="3" fill="#1e293b" stroke="#090d14" strokeWidth="2.6" />
        <path d="M122 206 L142 206 M122 214 L142 214 M122 222 L142 222" stroke="#0f172a" strokeWidth="2.4" />
        {/* Left steel boot */}
        <path d="M55 236 C56 227 72 226 98 228 L100 247 L52 247 Z" fill="#1e293b" stroke="#05070b" strokeWidth="2.6" />
        <rect x="52" y="242" width="48" height="6" fill="#facc15" stroke="#090d14" strokeWidth="1.4" />
        {/* Right steel boot */}
        <path d="M161 236 C160 227 144 226 118 228 L116 247 L164 247 Z" fill="#0f172a" stroke="#05070b" strokeWidth="2.6" />
        <rect x="116" y="242" width="48" height="6" fill="#eab308" stroke="#090d14" strokeWidth="1.4" />
      </g>

      {/* Left robotic arm sassily waving/rejecting a crumpled 5-Euro bill! */}
      <g className={animated ? 'avatar-bill-wag' : ''} style={{ transformOrigin: '54px 128px' }}>
        <path d="M54 128 C28 126 18 112 22 93" fill="none" stroke="#090d14" strokeWidth="13" strokeLinecap="round" />
        <path d="M54 128 C28 126 18 112 22 93" fill="none" stroke="#64748b" strokeWidth="8" strokeDasharray="4 3" strokeLinecap="round" />
        {/* Crumpled 5-Euro-style paper banknote */}
        <g transform="translate(2 64) rotate(-18)">
          <path d="M0 4 L12 0 L24 5 L34 1 L32 18 L20 22 L10 17 L1 20 Z" fill="#cbd5e1" stroke="#334155" strokeWidth="1.6" />
          <path d="M12 1 L10 17 M23 5 L20 21" stroke="#94a3b8" strokeWidth="1.1" />
          <text x="16" y="14" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#475569" fontFamily="sans-serif">
            5€
          </text>
          {/* Red X reject spark */}
          <path d="M27 -4 L34 3 M34 -4 L27 3" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" />
        </g>
        {/* Pincer claw */}
        <path d="M15 92 C14 82 28 80 29 90" fill="none" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="22" cy="94" r="5" fill="#475569" stroke="#090d14" strokeWidth="1.6" />
      </g>

      {/* Right robotic arm resting defiantly on steel hip */}
      <g>
        <path d="M166 130 C191 136 193 162 169 172" fill="none" stroke="#090d14" strokeWidth="13" strokeLinecap="round" />
        <path d="M166 130 C191 136 193 162 169 172" fill="none" stroke="#475569" strokeWidth="8" strokeDasharray="4 3" strokeLinecap="round" />
        <circle cx="168" cy="172" r="6" fill="#94a3b8" stroke="#090d14" strokeWidth="2" />
      </g>

      {/* 3D Side depth panel of vending machine cabinet */}
      <path d="M156 36 L172 44 L172 198 L156 202 Z" fill="#07111f" stroke="#04070d" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M158 106 L170 112 L170 194 L158 198 Z" fill="#3b0712" opacity="0.7" />
      {/* Cyan rim glint on back steel edge */}
      <line x1="170" y1="47" x2="170" y2="195" stroke="#38bdf8" strokeWidth="2.4" opacity="0.65" />

      {/* Main iconic Hamburg red & petrol-blue ticket vending machine body */}
      <rect x="52" y="34" width="106" height="168" rx="9" fill={`url(#${uid}-cab-blue)`} stroke="#05070b" strokeWidth="3.2" />
      {/* Bold crimson-red upper rain-hood header & lower armored chassis */}
      <path d="M52 43 C52 38 56 34 61 34 L149 34 C154 34 158 38 158 43 L158 63 L52 63 Z" fill={`url(#${uid}-cab-red)`} stroke="#05070b" strokeWidth="2.4" />
      <path d="M54 146 L156 146 L156 194 C156 198 152 200 148 200 L62 200 C58 200 54 198 54 194 Z" fill={`url(#${uid}-cab-red)`} stroke="#05070b" strokeWidth="2" />

      {/* Top illuminated "FAHRKARTEN" header marquee */}
      <rect x="61" y="41" width="88" height="15" rx="3" fill="#0f172a" stroke="#fca5a5" strokeWidth="1" />
      <text x="105" y="51.5" textAnchor="middle" fontSize="8.8" fontWeight="900" fill="#fde047" letterSpacing="1" fontFamily="monospace">
        FAHRKARTEN
      </text>

      {/* Warm amber overhead edge reflection */}
      <line x1="59" y1="37" x2="148" y2="37" stroke="#fde68a" strokeWidth="2.4" opacity="0.55" strokeLinecap="round" />

      {/* Recessed glowing CRT/Touchscreen Face */}
      <g>
        <rect x="62" y="71" width="86" height="58" rx="6" fill="#1e293b" stroke="#020617" strokeWidth="2.4" />
        <rect x="66" y="75" width="78" height="50" rx="4" fill={`url(#${uid}-crt)`} />
        {/* Subtle CRT scanlines */}
        <g stroke="#38bdf8" strokeWidth="0.6" opacity="0.12">
          <line x1="68" y1="81" x2="142" y2="81" />
          <line x1="68" y1="88" x2="142" y2="88" />
          <line x1="68" y1="95" x2="142" y2="95" />
          <line x1="68" y1="102" x2="142" y2="102" />
          <line x1="68" y1="109" x2="142" y2="109" />
          <line x1="68" y1="116" x2="142" y2="116" />
        </g>

        {/* Sassy annoyed-yet-smug glowing amber digital eyes */}
        <g className={animated ? 'avatar-blink' : ''} style={{ transformOrigin: '105px 94px' }} filter={`url(#${uid}-glow)`}>
          <path d="M77 88 L97 93 L95 100 L78 99 Z" fill="#fbbf24" />
          <path d="M133 88 L113 93 L115 100 L132 99 Z" fill="#fbbf24" />
          <rect x="85" y="94" width="4" height="4" fill="#fef9c3" />
          <rect x="121" y="94" width="4" height="4" fill="#fef9c3" />
        </g>

        {/* Cheeky crooked pixel grin */}
        <path
          d="M84 109 L94 112 L114 111 L126 104"
          fill="none"
          stroke="#fbbf24"
          strokeWidth="3"
          strokeLinecap="square"
          filter={`url(#${uid}-glow)`}
        />

        {/* Tiny defiant status ticker */}
        <text x="105" y="121.5" textAnchor="middle" fontSize="5.4" fontWeight="800" fill="#38bdf8" fontFamily="monospace">
          NUR PASSEND!
        </text>

        {/* Curved glossy glass glare arc */}
        <path d="M68 77 L106 77 L75 96 L68 96 Z" fill="#ffffff" opacity="0.1" />
      </g>

      {/* Keypad, coin slot & pulsing contactless NFC pad */}
      <g>
        <rect x="64" y="133" width="24" height="9" rx="1.5" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.2" />
        <rect x="93" y="133" width="14" height="9" rx="1.5" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
        <line x1="100" y1="135" x2="100" y2="140" stroke="#fde047" strokeWidth="1.8" />
        {/* Pulsing contactless NFC badge */}
        <rect
          x="114"
          y="132"
          width="31"
          height="11"
          rx="2"
          fill="#0c4a6e"
          stroke="#38bdf8"
          strokeWidth="1.2"
          className={animated ? 'avatar-led-pulse' : ''}
        />
        <text x="129.5" y="139.8" textAnchor="middle" fontSize="5.6" fontWeight="900" fill="#7dd3fc" fontFamily="monospace">
          NFC ✕
        </text>
      </g>

      {/* Lower armored dispenser chute spitting a curling ticket like a cheeky tongue! */}
      <g>
        <rect x="74" y="156" width="62" height="22" rx="4" fill="#090d14" stroke="#94a3b8" strokeWidth="2" />
        <rect x="78" y="159" width="54" height="7" fill="#1e293b" />
        {/* Curling ticket tongue */}
        <g className={animated ? 'avatar-tongue-flutter' : ''} style={{ transformOrigin: '105px 164px' }}>
          <path
            d="M91 163 L119 163 C121 174 123 185 113 189 C105 192 94 189 92 181 C90 174 91 168 91 163 Z"
            fill="#fef3c7"
            stroke="#0f172a"
            strokeWidth="1.6"
          />
          <rect x="92" y="168" width="27" height="4" fill="#e11d48" />
          <line x1="96" y1="177" x2="114" y2="177" stroke="#475569" strokeWidth="1.6" />
          <line x1="98" y1="182" x2="111" y2="182" stroke="#64748b" strokeWidth="1.3" />
        </g>
      </g>

      {/* Heavy authentic Hamburg graffiti tags, drips & peeling stickers! */}
      <g>
        {/* Tilted "MOIN" cyan sticker */}
        <g transform="translate(56 150) rotate(-14)">
          <rect width="20" height="10" rx="1.5" fill="#facc15" stroke="#090d14" strokeWidth="1" />
          <text x="10" y="7.4" textAnchor="middle" fontSize="5.6" fontWeight="900" fill="#111827" fontFamily="monospace">
            MOIN
          </text>
        </g>
        {/* "DEFECT" hot pink sticker */}
        <g transform="translate(131 151) rotate(11)">
          <rect width="24" height="9.5" rx="1.5" fill="#f472b6" stroke="#090d14" strokeWidth="1" />
          <text x="12" y="7" textAnchor="middle" fontSize="4.9" fontWeight="900" fill="#1f2937" fontFamily="monospace">
            NO EC!
          </text>
        </g>
        {/* Spray-paint wild tag + drip on lower rim */}
        <text x="61" y="194" fontSize="9.5" fontWeight="900" fill="#38bdf8" opacity="0.88" fontFamily="cursive">
          U3!
        </text>
        <path d="M68 194 L68 200 M142 183 L142 197" stroke="#fb923c" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
        <circle cx="144" cy="182" r="5" fill="#fb923c" opacity="0.7" />
        {/* Chipped metallic scratches exposing steel */}
        <path d="M56 88 L60 95 M151 99 L155 104 M58 179 L64 176" stroke="#cbd5e1" strokeWidth="1.4" opacity="0.65" strokeLinecap="round" />
      </g>
    </g>
  )
}

/* -------------------------------------------------------------------------- */
/* 6. PETRA PARK & RIDE — P+R-Pendlerin im Hamburger Regenparka               */
/* -------------------------------------------------------------------------- */
function ParkAndRideArt({ uid, animated }: { uid: string; animated: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-pr-parka`} x1="0.1" y1="0" x2="0.95" y2="1">
          <stop offset="0%" stopColor="#1d4ed8" />
          <stop offset="52%" stopColor="#1e3a8a" />
          <stop offset="100%" stopColor="#0f1d45" />
        </linearGradient>
        <linearGradient id={`${uid}-pr-skin`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#f5cfb4" />
          <stop offset="58%" stopColor="#daa684" />
          <stop offset="100%" stopColor="#9c6b4d" />
        </linearGradient>
        <linearGradient id={`${uid}-pr-hair`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#92400e" />
          <stop offset="55%" stopColor="#5c280a" />
          <stop offset="100%" stopColor="#2c1205" />
        </linearGradient>
        <linearGradient id={`${uid}-pr-sign`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>

      {/* Iconic blue P+R parking sign sticking out of commuter backpack behind right shoulder */}
      <g transform="translate(150 40) rotate(9)">
        <rect x="-3" y="34" width="6" height="58" rx="2" fill="#94a3b8" stroke="#090d14" strokeWidth="2" />
        <rect x="-24" y="-6" width="48" height="44" rx="6" fill={`url(#${uid}-pr-sign)`} stroke="#f8fafc" strokeWidth="3" />
        <rect x="-24" y="-6" width="48" height="44" rx="6" fill="none" stroke="#090d14" strokeWidth="1.6" />
        <text x="0" y="20" textAnchor="middle" fontSize="16" fontWeight="900" fill="#ffffff" fontFamily="sans-serif">
          P+R
        </text>
        <rect x="-17" y="26" width="34" height="7" rx="2" fill="#facc15" />
        <text x="0" y="31.5" textAnchor="middle" fontSize="5.4" fontWeight="900" fill="#0f172a" fontFamily="monospace">
          OHLSDORF
        </text>
      </g>

      {/* Mini red-white striped parking barrier boom peeking behind left shoulder */}
      <g transform="translate(52 68) rotate(-26)">
        <rect x="-26" y="-4" width="44" height="8" rx="3" fill="#f8fafc" stroke="#090d14" strokeWidth="2" />
        <path d="M-18 -4 L-12 4 M-4 -4 L2 4 M10 -4 L16 4" stroke="#ef4444" strokeWidth="4.5" />
      </g>

      {/* Practical commuter jeans & energetic white-blue running sneakers */}
      <g>
        <path d="M81 184 L75 232 L102 232 L106 186 Z" fill="#1e293b" stroke="#06090f" strokeWidth="2.6" />
        <path d="M114 186 L118 232 L145 232 L139 184 Z" fill="#0f172a" stroke="#06090f" strokeWidth="2.6" />
        {/* Left sneaker */}
        <path d="M58 238 C59 230 72 227 102 230 L103 247 L55 247 Z" fill="#f8fafc" stroke="#090d14" strokeWidth="2.5" />
        <path d="M55 243 L103 243 L102 248 L56 248 Z" fill="#2563eb" />
        <path d="M72 234 L84 235" stroke="#2563eb" strokeWidth="2.6" strokeLinecap="round" />
        {/* Right sneaker */}
        <path d="M162 238 C161 230 148 227 118 230 L117 247 L165 247 Z" fill="#e2e8f0" stroke="#090d14" strokeWidth="2.5" />
        <path d="M117 243 L165 243 L164 248 L118 248 Z" fill="#1d4ed8" />
        <path d="M148 234 L136 235" stroke="#1d4ed8" strokeWidth="2.6" strokeLinecap="round" />
      </g>

      {/* Left arm holding steaming commuter To-Go coffee cup */}
      <g>
        <path d="M67 114 C40 124 34 148 48 164" fill="none" stroke="#05070b" strokeWidth="18" strokeLinecap="round" />
        <path d="M67 114 C40 124 34 148 48 164" fill="none" stroke="#1e3a8a" strokeWidth="12" strokeLinecap="round" />
        {/* Reflective hi-vis rain cuff */}
        <path d="M40 151 L51 146" stroke="#fde047" strokeWidth="4.5" strokeLinecap="round" />
        {/* To-Go coffee cup */}
        <g transform="translate(24 132) rotate(-8)">
          <path d="M4 12 L24 12 L21 38 L7 38 Z" fill="#f8fafc" stroke="#090d14" strokeWidth="2.2" />
          <rect x="6" y="20" width="16" height="10" fill="#d97706" stroke="#78350f" strokeWidth="1" />
          <text x="14" y="27" textAnchor="middle" fontSize="5" fontWeight="900" fill="#fef3c7" fontFamily="monospace">
            MOIN
          </text>
          <path d="M2 12 L26 12 L24 7 L4 7 Z" fill="#1e293b" stroke="#090d14" strokeWidth="2" />
          {/* Steam curls */}
          <path d="M10 4 Q8 -1 12 -4 M17 4 Q19 -1 16 -5" fill="none" stroke="#e2e8f0" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
        </g>
        <circle cx="48" cy="161" r="8" fill={`url(#${uid}-pr-skin)`} stroke="#090d14" strokeWidth="2.1" />
      </g>

      {/* Right arm jingling car key fob + P+R chip */}
      <g>
        <path d="M153 114 C178 124 184 145 174 162" fill="none" stroke="#05070b" strokeWidth="18" strokeLinecap="round" />
        <path d="M153 114 C178 124 184 145 174 162" fill="none" stroke="#172d6e" strokeWidth="12" strokeLinecap="round" />
        <path d="M178 148 L168 143" stroke="#fde047" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="174" cy="161" r="8" fill={`url(#${uid}-pr-skin)`} stroke="#090d14" strokeWidth="2.1" />
        {/* Swinging car key fob + parking coin */}
        <g className={animated ? 'avatar-bill-wag' : ''} style={{ transformOrigin: '176px 166px' }}>
          <circle cx="176" cy="169" r="5" fill="none" stroke="#cbd5e1" strokeWidth="2.2" />
          {/* Black car key fob */}
          <g transform="translate(174 173) rotate(12)">
            <rect x="-7" y="0" width="14" height="22" rx="4" fill="#1e293b" stroke="#090d14" strokeWidth="1.8" />
            <circle cx="0" cy="7" r="2.2" fill="#38bdf8" />
            <circle cx="0" cy="14" r="1.8" fill="#ef4444" />
          </g>
          {/* Blue P+R RFID chip */}
          <g transform="translate(185 170) rotate(-18)">
            <circle cx="0" cy="9" r="7" fill="#2563eb" stroke="#090d14" strokeWidth="1.8" />
            <text x="0" y="11.5" textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#ffffff" fontFamily="sans-serif">
              P
            </text>
          </g>
        </g>
      </g>

      {/* Main Hamburg Waterproof Commuter Parka */}
      <g>
        <path
          d="M68 103 C84 96 136 96 152 103 L161 188 C138 197 82 197 59 188 Z"
          fill={`url(#${uid}-pr-parka)`}
          stroke="#05070b"
          strokeWidth="3"
        />
        {/* Warm key highlight & cyan rim light */}
        <path d="M71 106 C81 101 94 99 104 99" fill="none" stroke="#fde68a" strokeWidth="2.4" opacity="0.55" strokeLinecap="round" />
        <path d="M151 108 L158 182" fill="none" stroke="#38bdf8" strokeWidth="2.6" opacity="0.65" strokeLinecap="round" />
        {/* Center rain flap & buttons */}
        <line x1="110" y1="108" x2="110" y2="192" stroke="#0f172a" strokeWidth="2.8" />
        <circle cx="105" cy="126" r="2.2" fill="#facc15" />
        <circle cx="105" cy="146" r="2.2" fill="#facc15" />
        <circle cx="105" cy="166" r="2.2" fill="#facc15" />
        {/* Backpack straps across shoulders */}
        <path d="M81 100 L77 158 M139 100 L143 158" stroke="#0f172a" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M81 100 L77 158 M139 100 L143 158" stroke="#38bdf8" strokeWidth="1.4" strokeDasharray="4 4" opacity="0.7" />
        {/* Hi-vis reflective safety hem stripe */}
        <path d="M62 178 Q110 187 158 178" fill="none" stroke="#fde047" strokeWidth="4" opacity="0.9" />
        {/* Cozy amber commuter scarf */}
        <path
          d="M84 97 Q110 114 136 97 L139 112 Q110 125 81 112 Z"
          fill="#f59e0b"
          stroke="#090d14"
          strokeWidth="2.3"
        />
        <path d="M116 113 L125 144 L111 146 L106 116 Z" fill="#d97706" stroke="#090d14" strokeWidth="2" />
        {/* Mini P+R commuter pass pinned on chest */}
        <g transform="translate(86 122) rotate(-5)">
          <rect width="26" height="17" rx="2.5" fill="#ffffff" stroke="#1d4ed8" strokeWidth="1.8" />
          <rect width="26" height="6" rx="1" fill="#2563eb" />
          <text x="13" y="14" textAnchor="middle" fontSize="6.4" fontWeight="900" fill="#1e3a8a" fontFamily="monospace">
            P+R
          </text>
        </g>
      </g>

      {/* Head: energetic commuter with bob hair, windswept ponytail & glasses */}
      <g>
        {/* Windswept back ponytail */}
        <path
          d="M72 64 C56 72 52 92 64 100 C72 92 75 80 78 72 Z"
          fill={`url(#${uid}-pr-hair)`}
          stroke="#090d14"
          strokeWidth="2.4"
        />
        {/* Neck */}
        <rect x="98" y="88" width="24" height="15" rx="4" fill="#c6916f" stroke="#090d14" strokeWidth="2" />
        {/* Ears */}
        <ellipse cx="77" cy="68" rx="5.5" ry="7.5" fill="#daa684" stroke="#090d14" strokeWidth="2" />
        <ellipse cx="143" cy="68" rx="5.5" ry="7.5" fill="#c28c6a" stroke="#090d14" strokeWidth="2" />
        {/* Face */}
        <path
          d="M79 52 C79 30 141 30 141 52 L139 79 C136 94 123 100 110 100 C97 100 84 94 81 79 Z"
          fill={`url(#${uid}-pr-skin)`}
          stroke="#090d14"
          strokeWidth="2.8"
        />
        {/* Stylish chestnut bob & swept fringe */}
        <path
          d="M73 66 C71 34 89 22 111 22 C134 22 149 36 146 68 C141 58 136 47 129 44 C118 52 96 54 83 47 C79 54 77 60 73 66 Z"
          fill={`url(#${uid}-pr-hair)`}
          stroke="#090d14"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M88 30 C102 25 119 25 130 31" fill="none" stroke="#d97706" strokeWidth="2.4" opacity="0.5" strokeLinecap="round" />

        {/* Rosy cheeks */}
        <ellipse cx="88" cy="79" rx="6.5" ry="4" fill="#fb7185" opacity="0.45" />
        <ellipse cx="132" cy="79" rx="6.5" ry="4" fill="#fb7185" opacity="0.45" />

        {/* Blinking lively eyes behind glasses */}
        <g className={animated ? 'avatar-blink' : ''} style={{ transformOrigin: '110px 67px' }}>
          <ellipse cx="95" cy="67" rx="5" ry="5.5" fill="#0f172a" />
          <ellipse cx="125" cy="67" rx="5" ry="5.5" fill="#0f172a" />
          <circle cx="93.5" cy="65" r="2" fill="#ffffff" />
          <circle cx="123.5" cy="65" r="2" fill="#ffffff" />
        </g>

        {/* Expressive brows */}
        <path d="M85 57 Q95 53 103 57" fill="none" stroke="#451a03" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M117 57 Q125 53 135 57" fill="none" stroke="#451a03" strokeWidth="2.4" strokeLinecap="round" />

        {/* Smart dark commuter glasses */}
        <g>
          <rect x="82" y="59" width="25" height="16" rx="5" fill="#38bdf8" fillOpacity="0.16" stroke="#1e293b" strokeWidth="2.5" />
          <rect x="113" y="59" width="25" height="16" rx="5" fill="#38bdf8" fillOpacity="0.16" stroke="#1e293b" strokeWidth="2.5" />
          <line x1="107" y1="66" x2="113" y2="66" stroke="#1e293b" strokeWidth="2.4" />
          <path d="M85 62 L91 62 L87 68" fill="none" stroke="#ffffff" strokeWidth="1.4" opacity="0.65" strokeLinecap="round" />
          <path d="M116 62 L122 62 L118 68" fill="none" stroke="#ffffff" strokeWidth="1.4" opacity="0.65" strokeLinecap="round" />
        </g>

        {/* Cute nose & bright commuter grin */}
        <path d="M108 71 Q110 77 113 75" fill="none" stroke="#8c5c40" strokeWidth="2" strokeLinecap="round" />
        <path d="M97 84 Q110 95 123 84 Z" fill="#7f1d1d" stroke="#090d14" strokeWidth="2" strokeLinejoin="round" />
        <path d="M99 84.5 L121 84.5 L119 88 L101 88 Z" fill="#ffffff" />
      </g>
    </g>
  )
}

/* -------------------------------------------------------------------------- */
/* 7. SEÑOR FROZEN — Älterer Herr im glitzernden Eis-Kleid mit Billete Rabato */
/* -------------------------------------------------------------------------- */
function FrozenArt({ uid, animated }: { uid: string; animated: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-fr-gown`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#67e8f9" />
          <stop offset="42%" stopColor="#0ea5e9" />
          <stop offset="82%" stopColor="#0369a1" />
          <stop offset="100%" stopColor="#0c4a6e" />
        </linearGradient>
        <linearGradient id={`${uid}-fr-cape`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.82" />
          <stop offset="50%" stopColor="#7dd3fc" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id={`${uid}-fr-skin`} x1="0.2" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#f0c29e" />
          <stop offset="56%" stopColor="#ce926b" />
          <stop offset="100%" stopColor="#8d583c" />
        </linearGradient>
        <linearGradient id={`${uid}-fr-hair`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="58%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <radialGradient id={`${uid}-fr-flake`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#7dd3fc" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Flowing translucent ice-crystal cape billowing behind gown */}
      <path
        d="M66 105 C40 124 22 174 18 238 C56 248 164 248 202 238 C198 174 180 124 154 105 Z"
        fill={`url(#${uid}-fr-cape)`}
        stroke="#bae6fd"
        strokeWidth="2"
      />
      {/* Sparkling cape frost veins */}
      <path
        d="M52 152 L34 222 M168 152 L186 222 M44 190 L64 176 M176 190 L156 176"
        stroke="#e0f2fe"
        strokeWidth="1.4"
        opacity="0.65"
        strokeLinecap="round"
      />

      {/* Peeking polished shoes beneath flowing ice gown */}
      <g>
        <path d="M74 236 C68 238 66 244 68 248 L101 248 L99 236 Z" fill="#1e293b" stroke="#05070b" strokeWidth="2.2" />
        <path d="M146 236 C152 238 154 244 152 248 L119 248 L121 236 Z" fill="#0f172a" stroke="#05070b" strokeWidth="2.2" />
      </g>

      {/* Full sparkling ice-blue Frozen gown skirt & sweetheart crystalline bodice */}
      <g>
        <path
          d="M78 118 L142 118 L156 238 C134 247 86 247 64 238 Z"
          fill={`url(#${uid}-fr-gown)`}
          stroke="#062238"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Sheer icy mesh shoulders & upper neckline */}
        <path
          d="M68 104 C82 95 138 95 152 104 L144 126 C128 115 117 115 110 127 C103 115 92 115 76 126 Z"
          fill="#bae6fd"
          fillOpacity="0.62"
          stroke="#e0f2fe"
          strokeWidth="1.8"
        />
        {/* Sweetheart crystalline bodice top contour */}
        <path
          d="M76 124 C86 112 101 113 110 127 C119 113 134 112 144 124 L138 164 C122 170 98 170 82 164 Z"
          fill="#0284c7"
          stroke="#7dd3fc"
          strokeWidth="2.2"
        />
        {/* Faceted ice crystal shimmer lines on bodice & skirt */}
        <path d="M84 128 L110 154 L136 128" fill="none" stroke="#bae6fd" strokeWidth="1.6" opacity="0.8" />
        <path d="M90 144 L110 165 L130 144" fill="none" stroke="#e0f2fe" strokeWidth="1.2" opacity="0.6" />
        <path d="M95 170 L84 236 M110 169 L110 241 M125 170 L136 236" stroke="#7dd3fc" strokeWidth="1.4" opacity="0.48" />
        {/* Tiny snowflake ornaments on gown */}
        <g stroke="#e0f2fe" strokeWidth="1.3" strokeLinecap="round" opacity="0.85">
          <path d="M110 137 L110 147 M105 142 L115 142 M106.5 138.5 L113.5 145.5 M113.5 138.5 L106.5 145.5" />
          <path d="M92 204 L92 212 M88 208 L96 208" />
          <path d="M128 194 L128 202 M124 198 L132 198" />
        </g>
        {/* Cool icy rim light */}
        <path d="M144 128 L154 232" fill="none" stroke="#e0f2fe" strokeWidth="2.6" opacity="0.65" strokeLinecap="round" />
      </g>

      {/* Left arm (viewer's left) raised dramatically conjuring glowing ice-snowflake magic */}
      <g>
        <path d="M72 114 C50 120 38 118 32 98" fill="none" stroke="#062238" strokeWidth="16" strokeLinecap="round" />
        <path d="M72 114 C50 120 38 118 32 98" fill="none" stroke="#7dd3fc" strokeWidth="11" strokeLinecap="round" opacity="0.85" />
        {/* Splayed wizard hand */}
        <g fill={`url(#${uid}-fr-skin)`} stroke="#090d14" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M24 98 C21 90 22 81 26 80 C28 80 29 86 29 90 C30 83 32 76 35 77 C37 78 36 86 35 90 C38 84 42 80 44 82 C46 84 42 92 39 98 C37 104 27 104 24 98 Z" />
        </g>
        {/* Glowing magical ice snowflake floating over his splayed fingers */}
        <g transform="translate(36 62)">
          <circle cx="0" cy="0" r="24" fill={`url(#${uid}-fr-flake)`} />
          <g className={animated ? 'avatar-frost-pulse' : ''} filter={`url(#${uid}-glow)`}>
            <g stroke="#e0f2fe" strokeWidth="2.2" strokeLinecap="round">
              <line x1="0" y1="-19" x2="0" y2="19" />
              <line x1="-16.5" y1="-9.5" x2="16.5" y2="9.5" />
              <line x1="-16.5" y1="9.5" x2="16.5" y2="-9.5" />
            </g>
            <g stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round">
              <path d="M-4 -13 L0 -9 L4 -13 M-4 13 L0 9 L4 13" fill="none" />
              <path d="M-12 -3 L-8 -5 L-10 -9 M12 3 L8 5 L10 9" fill="none" />
              <path d="M-10 9 L-8 5 L-12 3 M10 -9 L8 -5 L12 -3" fill="none" />
            </g>
            <circle cx="0" cy="0" r="3.4" fill="#ffffff" />
          </g>
        </g>
      </g>

      {/* Right arm (viewer's right) proudly presenting the golden BILLETE RABATO ticket */}
      <g>
        <path d="M148 114 C168 126 178 134 185 118" fill="none" stroke="#062238" strokeWidth="16" strokeLinecap="round" />
        <path d="M148 114 C168 126 178 134 185 118" fill="none" stroke="#38bdf8" strokeWidth="11" strokeLinecap="round" opacity="0.88" />
        {/* Golden/cream "BILLETE RABATO" paper ticket directly honoring reference art */}
        <g transform="translate(158 70) rotate(-6)">
          <path
            d="M0 2 C0 0.8 1 0 2.5 0 L38.5 0 C40 0 41 0.8 41 2 L41 53 L36 50 L31 53 L26 50 L21 53 L16 50 L11 53 L6 50 L0 53 Z"
            fill="#f7d98b"
            stroke="#5c3a14"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="2" y="2" width="37" height="10" fill="#eab308" opacity="0.32" />
          <text x="20.5" y="10" textAnchor="middle" fontSize="6.4" fontWeight="900" fill="#451a03" fontFamily="monospace">
            BILLETE
          </text>
          <text x="20.5" y="24" textAnchor="middle" fontSize="9.2" fontWeight="900" fill="#dc2626" fontFamily="sans-serif">
            RABATO
          </text>
          <line x1="6" y1="30" x2="35" y2="30" stroke="#78350f" strokeWidth="1.6" strokeDasharray="4 2 2 2" />
          {/* Tiny barcode */}
          <g stroke="#1c1917" strokeWidth="1.2">
            <line x1="7" y1="35" x2="7" y2="44" />
            <line x1="10" y1="35" x2="10" y2="44" strokeWidth="2" />
            <line x1="14" y1="35" x2="14" y2="44" />
            <line x1="17" y1="35" x2="17" y2="44" />
            <line x1="21" y1="35" x2="21" y2="44" strokeWidth="2" />
            <line x1="25" y1="35" x2="25" y2="44" />
            <line x1="28" y1="35" x2="28" y2="44" strokeWidth="1.8" />
            <line x1="33" y1="35" x2="33" y2="44" />
          </g>
        </g>
        {/* Hand gripping the lower edge of the Rabato ticket */}
        <path
          d="M178 112 C188 108 197 112 195 122 C193 128 181 129 175 123 Z"
          fill={`url(#${uid}-fr-skin)`}
          stroke="#090d14"
          strokeWidth="2"
        />
      </g>

      {/* Distinguished Elderly Gentleman's Head & White Mustache */}
      <g>
        {/* Neck & collarbones */}
        <path d="M97 88 L123 88 L126 112 Q110 120 94 112 Z" fill={`url(#${uid}-fr-skin)`} stroke="#090d14" strokeWidth="2.2" />
        {/* Ears */}
        <ellipse cx="77" cy="68" rx="6.5" ry="9.5" fill="#d9a17a" stroke="#090d14" strokeWidth="2.2" />
        <ellipse cx="143" cy="68" rx="6.5" ry="9.5" fill="#bc825d" stroke="#090d14" strokeWidth="2.2" />
        {/* Weathered kind gentleman's face */}
        <path
          d="M80 48 C81 26 139 26 140 48 L139 78 C137 94 124 102 110 102 C96 102 83 94 81 78 Z"
          fill={`url(#${uid}-fr-skin)`}
          stroke="#090d14"
          strokeWidth="2.8"
        />
        {/* Combed silver-white hair */}
        <path
          d="M77 61 C74 34 89 19 112 19 C133 19 146 33 143 61 C140 50 135 41 128 38 C117 34 99 35 88 42 C82 46 80 54 77 61 Z"
          fill={`url(#${uid}-fr-hair)`}
          stroke="#090d14"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path d="M91 27 Q110 22 128 29 M85 35 Q104 29 124 34" fill="none" stroke="#cbd5e1" strokeWidth="1.8" strokeLinecap="round" />

        {/* Subtle wise forehead creases */}
        <path d="M95 45 Q110 43 125 45 M99 49 Q110 48 121 49" fill="none" stroke="#9a6445" strokeWidth="1.2" opacity="0.65" strokeLinecap="round" />

        {/* Expressive bushy white eyebrows */}
        <path d="M86 57 Q95 52 104 56" fill="none" stroke="#f8fafc" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M116 56 Q125 52 134 57" fill="none" stroke="#f8fafc" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M86 57 Q95 52 104 56" fill="none" stroke="#64748b" strokeWidth="1" strokeLinecap="round" />
        <path d="M116 56 Q125 52 134 57" fill="none" stroke="#64748b" strokeWidth="1" strokeLinecap="round" />

        {/* Warm dramatic eyes */}
        <g className={animated ? 'avatar-blink' : ''} style={{ transformOrigin: '110px 66px' }}>
          <ellipse cx="96" cy="66" rx="5.2" ry="4.4" fill="#f8fafc" stroke="#475569" strokeWidth="1.3" />
          <ellipse cx="124" cy="66" rx="5.2" ry="4.4" fill="#f8fafc" stroke="#475569" strokeWidth="1.3" />
          <circle cx="97" cy="66" r="2.9" fill="#1e293b" />
          <circle cx="125" cy="66" r="2.9" fill="#1e293b" />
          <circle cx="96" cy="64.8" r="1.1" fill="#ffffff" />
          <circle cx="124" cy="64.8" r="1.1" fill="#ffffff" />
        </g>

        {/* Character nose & laugh lines */}
        <path d="M108 64 L106 76 Q110 80 115 76" fill="none" stroke="#7c472d" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M90 77 Q87 83 90 88 M130 77 Q133 83 130 88" fill="none" stroke="#8d583c" strokeWidth="1.4" opacity="0.6" strokeLinecap="round" />

        {/* Iconic proud bushy white mustache */}
        <path
          d="M110 80 C98 78 88 83 87 91 C94 93 102 89 110 89 C118 89 126 93 133 91 C132 83 122 78 110 80 Z"
          fill={`url(#${uid}-fr-hair)`}
          stroke="#475569"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M94 86 Q102 83 109 85 M112 85 Q120 83 127 86" fill="none" stroke="#94a3b8" strokeWidth="1.3" strokeLinecap="round" />

        {/* Subtle dignified mouth beneath mustache */}
        <path d="M103 94 Q110 96 117 94" fill="none" stroke="#7c472d" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      {/* Ambient drifting snow & frost crystals */}
      <g fill="#e0f2fe" opacity="0.85">
        <circle cx="62" cy="36" r="2.2" />
        <circle cx="152" cy="38" r="2" />
        <circle cx="192" cy="54" r="1.8" />
        <circle cx="24" cy="134" r="2" />
        <polygon points="154,54 157,59 154,64 151,59" fill="#bae6fd" />
        <polygon points="56,92 59,97 56,102 53,97" fill="#bae6fd" />
      </g>
    </g>
  )
}

/* -------------------------------------------------------------------------- */
/* 8. FLITZ-FIETE — Rebellischer, verbotener U-Bahn-E-Scooter                 */
/* -------------------------------------------------------------------------- */
function EscooterArt({ uid, animated }: { uid: string; animated: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-sc-lime`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#bef264" />
          <stop offset="48%" stopColor="#84cc16" />
          <stop offset="100%" stopColor="#4d7c0f" />
        </linearGradient>
        <linearGradient id={`${uid}-sc-dark`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="55%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#090d14" />
        </linearGradient>
        <linearGradient id={`${uid}-sc-dash`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
      </defs>

      {/* Scooter footboard deck & chunky treaded rubber wheels */}
      <g>
        {/* Rear wheel */}
        <circle cx="156" cy="229" r="18" fill="#0f172a" stroke="#05070b" strokeWidth="3" />
        <circle cx="156" cy="229" r="9.5" fill="#475569" stroke="#0f172a" strokeWidth="2" />
        <circle cx="156" cy="229" r="3.5" fill="#a3e635" />
        {/* Front wheel */}
        <circle cx="64" cy="229" r="18" fill="#0f172a" stroke="#05070b" strokeWidth="3" />
        <circle cx="64" cy="229" r="9.5" fill="#475569" stroke="#0f172a" strokeWidth="2" />
        <circle cx="64" cy="229" r="3.5" fill="#a3e635" />
        {/* Rear mudguard & glowing red brake light */}
        <path d="M139 216 C148 205 168 206 175 218" fill="none" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
        <circle cx="174" cy="218" r="4" fill="#ef4444" filter={`url(#${uid}-glow)`} />
        {/* Front fork connecting stem to wheel */}
        <path d="M84 195 L64 229" stroke="#1e293b" strokeWidth="10" strokeLinecap="round" />
        <path d="M84 195 L64 229" stroke={`url(#${uid}-sc-lime)`} strokeWidth="4.5" strokeLinecap="round" />
        {/* Angled standing deck */}
        <path
          d="M66 213 L154 213 C162 213 165 224 156 227 L64 227 C55 224 58 213 66 213 Z"
          fill={`url(#${uid}-sc-dark)`}
          stroke="#05070b"
          strokeWidth="2.8"
        />
        <rect x="76" y="216" width="68" height="4.5" rx="2" fill={`url(#${uid}-sc-lime)`} />
        {/* Little rebellious kickstand leg */}
        <path d="M112 227 L102 246 L94 246" fill="none" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Bendy brake-cable arms */}
      <g>
        {/* Left cable arm waving a cheeky red warning tag */}
        <path d="M84 128 C54 126 38 112 40 94" fill="none" stroke="#05070b" strokeWidth="11" strokeLinecap="round" />
        <path d="M84 128 C54 126 38 112 40 94" fill="none" stroke="#475569" strokeWidth="6" strokeLinecap="round" />
        {/* Rubber hand waving "pssst!" */}
        <circle cx="39" cy="91" r="8" fill="#1e293b" stroke="#05070b" strokeWidth="2.2" />
        <path d="M36 84 L33 74" stroke="#bef264" strokeWidth="4" strokeLinecap="round" />
        {/* Tiny electric spark above finger */}
        <path
          d="M27 72 L32 63 L30 69 L36 66 L31 74"
          fill="#facc15"
          stroke="#854d0e"
          strokeWidth="0.9"
          className={animated ? 'avatar-led-pulse' : ''}
        />

        {/* Right cable arm resting defiantly on battery hip */}
        <path d="M136 128 C166 134 170 162 146 172" fill="none" stroke="#05070b" strokeWidth="11" strokeLinecap="round" />
        <path d="M136 128 C166 134 170 162 146 172" fill="none" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
        <circle cx="145" cy="172" r="8" fill="#1e293b" stroke="#05070b" strokeWidth="2.2" />
      </g>

      {/* Main Lime-Green & Matte-Black Steering Stem + Chunky Lithium Battery Torso */}
      <g>
        <path
          d="M84 98 L136 98 L142 206 C130 212 90 212 78 206 Z"
          fill={`url(#${uid}-sc-dark)`}
          stroke="#05070b"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Signature neon-lime side bumper panels */}
        <path d="M84 102 L94 102 L91 206 L80 203 Z" fill={`url(#${uid}-sc-lime)`} stroke="#05070b" strokeWidth="2" />
        <path d="M136 102 L126 102 L129 206 L140 203 Z" fill={`url(#${uid}-sc-lime)`} stroke="#05070b" strokeWidth="2" />
        {/* Cyan rim glint */}
        <line x1="138" y1="106" x2="141" y2="200" stroke="#38bdf8" strokeWidth="2.2" opacity="0.6" strokeLinecap="round" />

        {/* Glowing Battery Pack Gauge */}
        <rect x="96" y="114" width="28" height="46" rx="4" fill="#020617" stroke="#475569" strokeWidth="1.8" />
        <g className={animated ? 'avatar-led-pulse' : ''}>
          <rect x="100" y="119" width="20" height="6" rx="1" fill="#84cc16" />
          <rect x="100" y="128" width="20" height="6" rx="1" fill="#84cc16" />
          <rect x="100" y="137" width="20" height="6" rx="1" fill="#a3e635" />
          <rect x="100" y="146" width="20" height="6" rx="1" fill="#facc15" />
        </g>
        <text x="110" y="158" textAnchor="middle" fontSize="5.2" fontWeight="900" fill="#bef264" fontFamily="monospace">
          LI-ION
        </text>

        {/* HUGE CROOKED RED "VERBOTEN!" PROHIBITION BADGE SLAPPED ON CHEST */}
        <g transform="translate(112 178) rotate(-10)">
          <circle cx="0" cy="0" r="24" fill="#fef2f2" stroke="#dc2626" strokeWidth="5.2" />
          <circle cx="0" cy="0" r="26.5" fill="none" stroke="#090d14" strokeWidth="1.6" />
          {/* Tiny scooter silhouette inside prohibition circle */}
          <path d="M-9 7 L8 7 M5 7 L8 -6 L12 -6" fill="none" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="-8" cy="10" r="3" fill="#0f172a" />
          <circle cx="8" cy="10" r="3" fill="#0f172a" />
          {/* Bold diagonal prohibition slash */}
          <line x1="-16" y1="-16" x2="16" y2="16" stroke="#dc2626" strokeWidth="5.2" strokeLinecap="round" />
          {/* Peeling yellow "NO U-BAHN" warning strip */}
          <rect x="-25" y="14" width="50" height="11" rx="2" fill="#facc15" stroke="#090d14" strokeWidth="1.5" />
          <text x="0" y="21.5" textAnchor="middle" fontSize="6.4" fontWeight="900" fill="#991b1b" fontFamily="monospace">
            VERBOTEN!
          </text>
        </g>
      </g>

      {/* Handlebar Head & Expressive Glowing Console Face (centered nicely inside badge crop) */}
      <g>
        {/* Horizontal T-bar handlebar tube */}
        <rect x="44" y="45" width="132" height="13" rx="6.5" fill="#1e293b" stroke="#05070b" strokeWidth="2.8" />
        {/* Left & right textured rubber grips with lime rings */}
        <rect x="34" y="42" width="28" height="19" rx="5" fill="#0f172a" stroke="#05070b" strokeWidth="2.6" />
        <rect x="158" y="42" width="28" height="19" rx="5" fill="#0f172a" stroke="#05070b" strokeWidth="2.6" />
        <rect x="58" y="43" width="6" height="17" rx="1.5" fill="#84cc16" />
        <rect x="156" y="43" width="6" height="17" rx="1.5" fill="#84cc16" />
        {/* Grip texture ribs */}
        <path d="M40 46 L40 57 M46 46 L46 57 M52 46 L52 57 M168 46 L168 57 M174 46 L174 57 M180 46 L180 57" stroke="#334155" strokeWidth="1.8" />
        {/* Brake levers & brass bell */}
        <path d="M62 61 Q52 67 42 64" fill="none" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
        <path d="M158 61 Q168 67 178 64" fill="none" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
        <path d="M144 45 C144 35 157 35 157 45 Z" fill="#facc15" stroke="#090d14" strokeWidth="2" />

        {/* Central Dashboard Console Head */}
        <rect x="70" y="34" width="80" height="72" rx="16" fill={`url(#${uid}-sc-lime)`} stroke="#05070b" strokeWidth="3.2" />
        <rect x="77" y="42" width="66" height="54" rx="11" fill={`url(#${uid}-sc-dash)`} stroke="#090d14" strokeWidth="2.2" />
        {/* Top glowing LED headlight jewel */}
        <circle cx="110" cy="36" r="7" fill="#ecfeff" stroke="#090d14" strokeWidth="2" filter={`url(#${uid}-glow)`} />
        <circle cx="110" cy="36" r="3.5" fill="#38bdf8" />

        {/* Mischievous glowing eyes on speedometer console */}
        <g className={animated ? 'avatar-blink' : ''} style={{ transformOrigin: '110px 63px' }} filter={`url(#${uid}-glow)`}>
          <path d="M84 57 L104 62 L101 69 L85 68 Z" fill="#a3e635" />
          <path d="M136 57 L116 62 L119 69 L135 68 Z" fill="#a3e635" />
          <circle cx="94" cy="64" r="2.2" fill="#ffffff" />
          <circle cx="126" cy="64" r="2.2" fill="#ffffff" />
        </g>

        {/* Cheeky rebel pixel smirk + tiny 20 KM/H badge */}
        <path
          d="M90 77 Q110 89 131 74"
          fill="none"
          stroke="#bef264"
          strokeWidth="3.2"
          strokeLinecap="round"
          filter={`url(#${uid}-glow)`}
        />
        <text x="110" y="92" textAnchor="middle" fontSize="6" fontWeight="900" fill="#38bdf8" fontFamily="monospace">
          20 KM/H · HH
        </text>
      </g>
    </g>
  )
}

/* -------------------------------------------------------------------------- */
/* 9. TAP TONI — Kontaktloser Check-In/Be-Out-Tap-Fan                         */
/* -------------------------------------------------------------------------- */
function TapToniArt({ uid, animated }: { uid: string; animated: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-tt-jacket`} x1="0.1" y1="0" x2="0.95" y2="1">
          <stop offset="0%" stopColor="#14b8a6" />
          <stop offset="50%" stopColor="#0f766e" />
          <stop offset="100%" stopColor="#134e4a" />
        </linearGradient>
        <linearGradient id={`${uid}-tt-skin`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#e8b896" />
          <stop offset="56%" stopColor="#c9916d" />
          <stop offset="100%" stopColor="#8b5a3c" />
        </linearGradient>
        <linearGradient id={`${uid}-tt-hair`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="55%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#090d14" />
        </linearGradient>
      </defs>

      {/* Tapered commuter joggers & sleek teal-white sneakers */}
      <g>
        <path d="M80 183 L74 232 L101 232 L106 186 Z" fill="#1e293b" stroke="#05070b" strokeWidth="2.6" />
        <path d="M114 186 L119 232 L146 232 L140 183 Z" fill="#0f172a" stroke="#05070b" strokeWidth="2.6" />
        <rect x="74" y="226" width="27" height="6" rx="2" fill="#0f766e" stroke="#05070b" strokeWidth="1.2" />
        <rect x="119" y="226" width="27" height="6" rx="2" fill="#115e59" stroke="#05070b" strokeWidth="1.2" />
        {/* Sneakers */}
        <path d="M56 238 C58 230 72 227 102 230 L103 247 L53 247 Z" fill="#0f172a" stroke="#05070b" strokeWidth="2.5" />
        <path d="M53 243 L103 243 L102 248 L54 248 Z" fill="#2dd4bf" />
        <path d="M164 238 C162 230 148 227 118 230 L117 247 L167 247 Z" fill="#090d14" stroke="#05070b" strokeWidth="2.5" />
        <path d="M117 243 L167 243 L166 248 L118 248 Z" fill="#14b8a6" />
      </g>

      {/* Left arm flashing a contactless bank/transit card */}
      <g>
        <path d="M67 114 C40 120 28 134 32 152" fill="none" stroke="#05070b" strokeWidth="18" strokeLinecap="round" />
        <path d="M67 114 C40 120 28 134 32 152" fill="none" stroke="#0f766e" strokeWidth="12" strokeLinecap="round" />
        <circle cx="33" cy="153" r="8" fill={`url(#${uid}-tt-skin)`} stroke="#05070b" strokeWidth="2.1" />
        {/* Contactless NFC transit card */}
        <g transform="translate(8 124) rotate(-14)">
          <rect width="36" height="23" rx="3.5" fill="#0f172a" stroke="#2dd4bf" strokeWidth="1.8" />
          <rect x="4" y="6" width="8" height="6" rx="1.2" fill="#fbbf24" />
          <path d="M24 9 Q28 12 24 15 M27 7 Q33 12 27 17" fill="none" stroke="#2dd4bf" strokeWidth="1.6" strokeLinecap="round" />
          <text x="5" y="19.5" fontSize="4.8" fontWeight="900" fill="#99f6e4" fontFamily="monospace">
            TAP·GO
          </text>
        </g>
      </g>

      {/* Main Modern Techwear Zip-Jacket with Glowing Contactless Chest Emblem */}
      <g>
        <path
          d="M66 103 C84 95 136 95 154 103 L158 186 C136 195 84 195 62 186 Z"
          fill={`url(#${uid}-tt-jacket)`}
          stroke="#05070b"
          strokeWidth="3"
        />
        {/* Dark navy chest colorblock panel */}
        <path d="M74 108 L146 108 L142 156 L78 156 Z" fill="#0f172a" stroke="#05070b" strokeWidth="2" />
        {/* Warm key highlight & cyan rim */}
        <path d="M70 106 C81 100 94 99 104 99" fill="none" stroke="#fde68a" strokeWidth="2.4" opacity="0.55" strokeLinecap="round" />
        <path d="M153 108 L156 180" fill="none" stroke="#5eead4" strokeWidth="2.6" opacity="0.68" strokeLinecap="round" />
        {/* Glowing giant NFC wave symbol on chest */}
        <g transform="translate(110 132)" filter={`url(#${uid}-glow)`}>
          <circle cx="-11" cy="0" r="3" fill="#2dd4bf" />
          <path d="M-4 -6 Q2 0 -4 6" fill="none" stroke="#2dd4bf" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M2 -11 Q11 0 2 11" fill="none" stroke="#5eead4" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M8 -16 Q20 0 8 16" fill="none" stroke="#99f6e4" strokeWidth="2.6" strokeLinecap="round" />
        </g>
        {/* Hoodie collar & ribbed waist */}
        <path d="M86 98 Q110 112 134 98 L129 109 Q110 118 91 109 Z" fill="#0f172a" stroke="#05070b" strokeWidth="2" />
        <path d="M63 177 Q110 186 157 177 L156 187 Q110 196 64 187 Z" fill="#0f172a" stroke="#05070b" strokeWidth="2" />
      </g>

      {/* Right arm tapping glowing smartphone against Check-In NFC Reader Pad! */}
      <g>
        <path d="M152 114 C172 116 178 106 176 92" fill="none" stroke="#05070b" strokeWidth="18" strokeLinecap="round" />
        <path d="M152 114 C172 116 178 106 176 92" fill="none" stroke="#14b8a6" strokeWidth="12" strokeLinecap="round" />
        {/* Glowing smartwatch band on wrist */}
        <rect x="167" y="96" width="14" height="7" rx="2" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" transform="rotate(-12 174 99)" />

        {/* Pulsing concentric NFC tap rings right at the check-in contact point! */}
        <g transform="translate(182 70)" className={animated ? 'avatar-nfc-pulse' : ''}>
          <circle cx="0" cy="0" r="24" fill="none" stroke="#2dd4bf" strokeWidth="2.2" strokeDasharray="7 5" opacity="0.85" />
          <circle cx="0" cy="0" r="15" fill="none" stroke="#5eead4" strokeWidth="2.5" opacity="0.9" />
          <circle cx="0" cy="0" r="7" fill="#99f6e4" opacity="0.55" filter={`url(#${uid}-glow)`} />
        </g>

        {/* Sleek vertical Check-In Smartphone showing emerald "✓ IN" confirmation */}
        <g transform="translate(161 54) rotate(12)">
          <rect width="26" height="44" rx="5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2" />
          <rect x="3" y="5" width="20" height="33" rx="2.5" fill="#042f2e" />
          <circle cx="13" cy="18" r="7.5" fill="#10b981" filter={`url(#${uid}-glow)`} />
          <path d="M9.5 18 L12 20.8 L16.8 15" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="13" y="33.5" textAnchor="middle" fontSize="5.4" fontWeight="900" fill="#5eead4" fontFamily="monospace">
            CHECK-IN
          </text>
        </g>
        {/* Hand holding phone */}
        <circle cx="172" cy="92" r="8" fill={`url(#${uid}-tt-skin)`} stroke="#05070b" strokeWidth="2.1" />
        {/* Floating crisp *BIEP!* tap tag */}
        <g transform="translate(154 27) rotate(8)">
          <rect width="34" height="14" rx="3.5" fill="#2dd4bf" stroke="#042f2e" strokeWidth="1.6" />
          <text x="17" y="10" textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#042f2e" fontFamily="monospace">
            *TAP!*
          </text>
        </g>
      </g>

      {/* Head: upbeat modern commuter with wireless earbuds & bright grin */}
      <g>
        <rect x="98" y="88" width="24" height="15" rx="4" fill="#b7805e" stroke="#05070b" strokeWidth="2" />
        {/* Ears + crisp white wireless earbuds */}
        <ellipse cx="77" cy="68" rx="5.5" ry="7.5" fill="#c9916d" stroke="#05070b" strokeWidth="2" />
        <ellipse cx="143" cy="68" rx="5.5" ry="7.5" fill="#b07a58" stroke="#05070b" strokeWidth="2" />
        <path d="M75 69 L75 78 M145 69 L145 78" stroke="#f8fafc" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="76" cy="69" r="2.6" fill="#2dd4bf" stroke="#0f172a" strokeWidth="1" />
        <circle cx="144" cy="69" r="2.6" fill="#2dd4bf" stroke="#0f172a" strokeWidth="1" />

        {/* Face */}
        <path
          d="M79 52 C79 30 141 30 141 52 L139 79 C136 94 123 100 110 100 C97 100 84 94 81 79 Z"
          fill={`url(#${uid}-tt-skin)`}
          stroke="#05070b"
          strokeWidth="2.8"
        />

        {/* Trendy voluminous swept dark hair */}
        <path
          d="M76 58 C72 34 86 20 110 19 C134 19 148 33 144 58 C140 46 132 39 121 40 C110 42 96 47 84 44 C80 48 78 53 76 58 Z"
          fill={`url(#${uid}-tt-hair)`}
          stroke="#05070b"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M90 27 Q110 22 130 29" fill="none" stroke="#2dd4bf" strokeWidth="2" opacity="0.55" strokeLinecap="round" />

        {/* Sparkling upbeat eyes */}
        <g className={animated ? 'avatar-blink' : ''} style={{ transformOrigin: '110px 66px' }}>
          <ellipse cx="95" cy="66" rx="5.5" ry="6" fill="#0f172a" />
          <ellipse cx="125" cy="66" rx="5.5" ry="6" fill="#0f172a" />
          <circle cx="93.5" cy="64" r="2.2" fill="#ffffff" />
          <circle cx="123.5" cy="64" r="2.2" fill="#ffffff" />
          <circle cx="97" cy="68" r="1" fill="#2dd4bf" />
          <circle cx="127" cy="68" r="1" fill="#2dd4bf" />
        </g>

        {/* Upbeat brows & cheeks */}
        <path d="M86 55 Q95 50 103 55" fill="none" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M117 55 Q125 50 134 55" fill="none" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" />
        <ellipse cx="87" cy="77" rx="6" ry="3.8" fill="#fb7185" opacity="0.45" />
        <ellipse cx="133" cy="77" rx="6" ry="3.8" fill="#fb7185" opacity="0.45" />

        {/* Nose & huge friendly confident grin */}
        <path d="M108 69 Q110 75 113 73" fill="none" stroke="#8b5a3c" strokeWidth="2" strokeLinecap="round" />
        <path d="M95 82 Q110 96 125 82 Z" fill="#7f1d1d" stroke="#05070b" strokeWidth="2.1" strokeLinejoin="round" />
        <path d="M97 82.5 L123 82.5 L121 87 L99 87 Z" fill="#ffffff" />
      </g>
    </g>
  )
}

/* -------------------------------------------------------------------------- */
/* 10. SCHLEICH-SÖREN — Nervöser Schwarzfahrer mit 1%-Akku-Ausrede            */
/* -------------------------------------------------------------------------- */
function SchwarzfahrerArt({ uid, animated }: { uid: string; animated: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-sf-coat`} x1="0.1" y1="0" x2="0.95" y2="1">
          <stop offset="0%" stopColor="#581c87" />
          <stop offset="48%" stopColor="#3b0764" />
          <stop offset="100%" stopColor="#170726" />
        </linearGradient>
        <linearGradient id={`${uid}-sf-skin`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#f3cbb0" />
          <stop offset="56%" stopColor="#d39c7a" />
          <stop offset="100%" stopColor="#946246" />
        </linearGradient>
      </defs>

      {/* Sneaky tiptoeing legs & silent stealth sneakers */}
      <g>
        {/* Left planted stealth leg */}
        <path d="M77 185 L68 232 L95 234 L103 188 Z" fill="#1e293b" stroke="#05070b" strokeWidth="2.6" />
        {/* Right lifted tiptoeing leg */}
        <path d="M115 188 L128 228 L154 221 L141 182 Z" fill="#0f172a" stroke="#05070b" strokeWidth="2.6" />
        {/* Left sneaker */}
        <path d="M51 238 C53 230 68 228 96 231 L97 247 L49 247 Z" fill="#4c1d95" stroke="#05070b" strokeWidth="2.5" />
        <path d="M49 243 L97 243 L96 248 L50 248 Z" fill="#e2e8f0" />
        {/* Right tiptoe sneaker (heel raised!) */}
        <path d="M126 226 C138 221 154 220 165 232 L159 246 L124 235 Z" fill="#3b0764" stroke="#05070b" strokeWidth="2.5" />
        <path d="M124 233 L161 244 L159 248 L122 237 Z" fill="#cbd5e1" />
      </g>

      {/* Empty inside-out white trouser pocket pulled out on left hip (no ticket!) */}
      <g transform="translate(52 178) rotate(14)">
        <path d="M8 0 C-6 2 -12 14 -4 22 C4 26 14 20 18 8 Z" fill="#f1f5f9" stroke="#334155" strokeWidth="2" />
        <text x="4" y="15" textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#64748b" fontFamily="monospace">
          0€
        </text>
      </g>

      {/* Hunched stealth trench jacket with oversized upturned collar */}
      <g>
        <path
          d="M62 106 C80 96 140 96 158 106 L160 188 C136 196 84 196 60 188 Z"
          fill={`url(#${uid}-sf-coat)`}
          stroke="#05070b"
          strokeWidth="3"
        />
        {/* Warm key highlight & neon purple rim */}
        <path d="M67 109 C78 103 91 101 102 101" fill="none" stroke="#fde68a" strokeWidth="2.2" opacity="0.45" strokeLinecap="round" />
        <path d="M156 110 L158 182" fill="none" stroke="#c084fc" strokeWidth="2.6" opacity="0.6" strokeLinecap="round" />
        {/* Double-breasted coat buttons */}
        <circle cx="96" cy="134" r="2.6" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
        <circle cx="124" cy="134" r="2.6" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
        <circle cx="96" cy="156" r="2.6" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
        <circle cx="124" cy="156" r="2.6" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
        {/* Crooked nervous "60€?!" fine warning fluttering from breast pocket */}
        <g transform="translate(83 142) rotate(-7)">
          <rect width="38" height="15" rx="2.5" fill="#fef08a" stroke="#b91c1c" strokeWidth="1.5" strokeDasharray="3 1.5" />
          <text x="19" y="10.2" textAnchor="middle" fontSize="6.8" fontWeight="900" fill="#b91c1c" fontFamily="monospace">
            60 € ?!
          </text>
        </g>
      </g>

      {/* Left arm clutching popped coat collar defensively */}
      <g>
        <path d="M64 118 C40 128 40 144 64 134" fill="none" stroke="#05070b" strokeWidth="18" strokeLinecap="round" />
        <path d="M64 118 C40 128 40 144 64 134" fill="none" stroke="#3b0764" strokeWidth="12" strokeLinecap="round" />
        <circle cx="67" cy="130" r="8" fill={`url(#${uid}-sf-skin)`} stroke="#05070b" strokeWidth="2.1" />
      </g>

      {/* Right arm frantically holding up dead "1% battery" smartphone as excuse! */}
      <g>
        <path d="M156 118 C178 122 184 110 179 94" fill="none" stroke="#05070b" strokeWidth="18" strokeLinecap="round" />
        <path d="M156 118 C178 122 184 110 179 94" fill="none" stroke="#4c1d95" strokeWidth="12" strokeLinecap="round" />
        {/* Smartphone with flashing red 1% battery */}
        <g transform="translate(164 56) rotate(10)">
          <rect width="27" height="45" rx="5" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
          <rect x="3" y="5" width="21" height="34" rx="2.5" fill="#18080b" />
          <g className={animated ? 'avatar-led-pulse' : ''} filter={`url(#${uid}-glow)`}>
            {/* Empty red battery outline + tiny red sliver */}
            <rect x="7" y="11" width="13" height="14" rx="1.5" fill="none" stroke="#ef4444" strokeWidth="1.8" />
            <rect x="11" y="8.5" width="5" height="2.5" rx="0.8" fill="#ef4444" />
            <rect x="8.8" y="21.5" width="9.4" height="2" fill="#ef4444" />
            <text x="13.5" y="34.5" textAnchor="middle" fontSize="7.8" fontWeight="900" fill="#fca5a5" fontFamily="monospace">
              1%
            </text>
          </g>
        </g>
        <circle cx="176" cy="95" r="8" fill={`url(#${uid}-sf-skin)`} stroke="#05070b" strokeWidth="2.1" />
      </g>

      {/* Nervous Head tucked down inside dramatic popped collar */}
      <g>
        {/* Ears */}
        <ellipse cx="77" cy="69" rx="5.5" ry="8" fill="#d39c7a" stroke="#05070b" strokeWidth="2.1" />
        <ellipse cx="143" cy="69" rx="5.5" ry="8" fill="#b88160" stroke="#05070b" strokeWidth="2.1" />
        {/* Face */}
        <path
          d="M79 53 C79 31 141 31 141 53 L139 83 C136 96 123 102 110 102 C97 102 84 96 81 83 Z"
          fill={`url(#${uid}-sf-skin)`}
          stroke="#05070b"
          strokeWidth="2.8"
        />

        {/* Pulled-low dark striped sneaky knit beanie */}
        <g>
          <path d="M75 56 C74 25 146 25 145 56 Z" fill="#1e1b4b" stroke="#05070b" strokeWidth="2.8" />
          <path d="M78 44 Q110 38 142 44" fill="none" stroke="#a855f7" strokeWidth="4.5" />
          <rect x="72" y="49" width="76" height="11" rx="4.5" fill="#0f172a" stroke="#05070b" strokeWidth="2.4" />
          <path d="M84 51 L84 58 M97 51 L97 58 M110 51 L110 58 M123 51 L123 58 M136 51 L136 58" stroke="#334155" strokeWidth="1.5" />
        </g>

        {/* Worried arched eyebrows */}
        <path d="M84 65 Q94 60 103 63" fill="none" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M136 65 Q126 60 117 63" fill="none" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" />

        {/* Big wide paranoid eyes darting left and right looking for Undercover-Uwe! */}
        <g>
          <ellipse cx="95" cy="72" rx="8.5" ry="7.2" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
          <ellipse cx="125" cy="72" rx="8.5" ry="7.2" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
          <g className={animated ? 'avatar-eye-dart' : ''}>
            <circle cx="95" cy="72" r="3.4" fill="#0f172a" />
            <circle cx="125" cy="72" r="3.4" fill="#0f172a" />
            <circle cx="93.8" cy="70.5" r="1.2" fill="#ffffff" />
            <circle cx="123.8" cy="70.5" r="1.2" fill="#ffffff" />
          </g>
        </g>

        {/* Big glistening blue nervous sweat drops! */}
        <path d="M68 58 C64 65 65 71 69 71 C73 71 74 65 68 58 Z" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.4" />
        <path d="M150 52 C147 57 148 61 151 61 C154 61 154 57 150 52 Z" fill="#7dd3fc" stroke="#0369a1" strokeWidth="1.2" />

        {/* Nose & awkward nervous tight-lipped grimace */}
        <path d="M108 75 Q110 81 113 79" fill="none" stroke="#8b5a3c" strokeWidth="2" strokeLinecap="round" />
        <path d="M98 87 Q104 84 110 87 Q116 90 122 86" fill="none" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" />

        {/* Oversized dramatic popped coat collar shielding lower chin */}
        <path
          d="M67 84 L82 114 Q110 124 138 114 L153 84 L132 95 Q110 101 88 95 Z"
          fill="#2e1065"
          stroke="#05070b"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path d="M72 88 L85 110 M148 88 L135 110" stroke="#a855f7" strokeWidth="1.8" opacity="0.6" strokeLinecap="round" />
      </g>
    </g>
  )
}

/* -------------------------------------------------------------------------- */
/* 11. SAM SIGNIERMASCHINE — Rechenzentrum-HSM für Ticket-Signaturen          */
/* -------------------------------------------------------------------------- */
function SamArt({ uid, animated }: { uid: string; animated: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-sam-steel`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="48%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#090d14" />
        </linearGradient>
        <linearGradient id={`${uid}-sam-bezel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#064e3b" />
          <stop offset="45%" stopColor="#022c22" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
        <linearGradient id={`${uid}-sam-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>

      {/* Sprouting Data-Center Fiber-Optic Patch Cables (Yellow OS2 & Aqua OM4) */}
      <g fill="none" strokeLinecap="round">
        <path d="M84 42 C78 24 64 20 56 29" stroke="#facc15" strokeWidth="4.2" />
        <path d="M98 42 C96 22 108 16 118 24" stroke="#22d3ee" strokeWidth="4.2" />
        <path d="M126 42 C134 24 148 22 154 31" stroke="#10b981" strokeWidth="3.8" />
        <circle cx="56" cy="29" r="3" fill="#0f172a" stroke="#facc15" strokeWidth="1.5" />
        <circle cx="118" cy="24" r="3" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.5" />
        <circle cx="154" cy="31" r="3" fill="#0f172a" stroke="#10b981" strokeWidth="1.5" />
      </g>

      {/* Heavy Braided Server-Rack Legs & ESD Grounded Steel Boots */}
      <g>
        <rect x="74" y="197" width="22" height="33" rx="3" fill="#1e293b" stroke="#05070b" strokeWidth="2.6" />
        <path d="M75 205 L95 205 M75 213 L95 213 M75 221 L95 221" stroke="#10b981" strokeWidth="1.8" opacity="0.65" />
        <rect x="120" y="197" width="22" height="33" rx="3" fill="#0f172a" stroke="#05070b" strokeWidth="2.6" />
        <path d="M121 205 L141 205 M121 213 L141 213 M121 221 L141 221" stroke="#10b981" strokeWidth="1.8" opacity="0.65" />
        {/* Grounded steel feet */}
        <path d="M56 236 C58 228 72 226 98 228 L100 247 L53 247 Z" fill="#1e293b" stroke="#05070b" strokeWidth="2.6" />
        <rect x="53" y="242" width="47" height="5.5" fill="#10b981" stroke="#05070b" strokeWidth="1.4" />
        <path d="M160 236 C158 228 144 226 118 228 L116 247 L163 247 Z" fill="#0f172a" stroke="#05070b" strokeWidth="2.6" />
        <rect x="116" y="242" width="47" height="5.5" fill="#059669" stroke="#05070b" strokeWidth="1.4" />
      </g>

      {/* Left Robotic Cable-Arm holding a fresh Hamburg ticket ready for signing */}
      <g>
        <path d="M52 132 C29 130 22 114 28 96" fill="none" stroke="#05070b" strokeWidth="13" strokeLinecap="round" />
        <path d="M52 132 C29 130 22 114 28 96" fill="none" stroke="#475569" strokeWidth="8" strokeDasharray="4 3" strokeLinecap="round" />
        {/* Freshly signed ticket with glowing emerald seal */}
        <g transform="translate(6 66) rotate(-14)">
          <rect width="36" height="24" rx="2.5" fill="#fef3c7" stroke="#0f172a" strokeWidth="1.8" />
          <rect width="36" height="5.5" rx="1" fill="#059669" />
          <line x1="4" y1="12" x2="18" y2="12" stroke="#334155" strokeWidth="1.8" />
          <line x1="4" y1="17" x2="15" y2="17" stroke="#64748b" strokeWidth="1.4" />
          {/* Glowing emerald crypto signature stamp */}
          <circle cx="27" cy="15" r="6.5" fill="#10b981" stroke="#022c22" strokeWidth="1.4" filter={`url(#${uid}-glow)`} />
          <path d="M24.2 15 L26.2 17.2 L30 13" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <circle cx="28" cy="95" r="6" fill="#64748b" stroke="#05070b" strokeWidth="1.8" />
      </g>

      {/* Right Robotic Arm wielding a glowing cryptographic key/seal stamper */}
      <g className={animated ? 'avatar-bill-wag' : ''} style={{ transformOrigin: '164px 132px' }}>
        <path d="M164 132 C188 128 194 112 186 92" fill="none" stroke="#05070b" strokeWidth="13" strokeLinecap="round" />
        <path d="M164 132 C188 128 194 112 186 92" fill="none" stroke="#475569" strokeWidth="8" strokeDasharray="4 3" strokeLinecap="round" />
        {/* Cryptographic Golden HSM Key / Stamp */}
        <g transform="translate(178 66) rotate(14)">
          <circle cx="8" cy="10" r="8.5" fill={`url(#${uid}-sam-gold)`} stroke="#05070b" strokeWidth="2" />
          <circle cx="8" cy="10" r="3" fill="#022c22" />
          <rect x="5.5" y="18" width="5" height="17" rx="1.5" fill={`url(#${uid}-sam-gold)`} stroke="#05070b" strokeWidth="1.8" />
          <path d="M10.5 26 L16 26 M10.5 31 L15 31" stroke="#f59e0b" strokeWidth="2.8" strokeLinecap="round" />
        </g>
        <circle cx="186" cy="95" r="6" fill="#64748b" stroke="#05070b" strokeWidth="1.8" />
      </g>

      {/* 3D Rackmount HSM Server Chassis Side Depth */}
      <path d="M158 42 L172 49 L172 196 L158 200 Z" fill="#050912" stroke="#03050a" strokeWidth="2.5" strokeLinejoin="round" />
      <line x1="170" y1="52" x2="170" y2="193" stroke="#10b981" strokeWidth="2.4" opacity="0.65" />

      {/* 19-inch Rackmount Side Mounting Ears with Screw Holes */}
      <g fill="#475569" stroke="#05070b" strokeWidth="2">
        <rect x="44" y="44" width="10" height="152" rx="2.5" />
        <rect x="156" y="44" width="10" height="152" rx="2.5" />
        <circle cx="49" cy="56" r="2.2" fill="#090d14" stroke="none" />
        <circle cx="49" cy="184" r="2.2" fill="#090d14" stroke="none" />
        <circle cx="161" cy="56" r="2.2" fill="#090d14" stroke="none" />
        <circle cx="161" cy="184" r="2.2" fill="#090d14" stroke="none" />
      </g>

      {/* Main Armored HSM Appliance Chassis */}
      <rect x="52" y="40" width="106" height="160" rx="8" fill={`url(#${uid}-sam-steel)`} stroke="#05070b" strokeWidth="3.2" />
      {/* Top Emerald Header Band */}
      <path d="M52 48 C52 43 56 40 61 40 L149 40 C154 40 158 43 158 48 L158 63 L52 63 Z" fill="#065f46" stroke="#05070b" strokeWidth="2.2" />
      <text x="105" y="55" textAnchor="middle" fontSize="8.8" fontWeight="900" fill="#a7f3d0" letterSpacing="1" fontFamily="monospace">
        SAM · HSM-9000
      </text>

      {/* Recessed Glowing Emerald OLED Matrix Face */}
      <g>
        <rect x="61" y="69" width="88" height="56" rx="6" fill="#0f172a" stroke="#020617" strokeWidth="2.4" />
        <rect x="65" y="73" width="80" height="48" rx="4" fill={`url(#${uid}-sam-bezel)`} />
        {/* Crisp Matrix Grid Scanlines */}
        <g stroke="#10b981" strokeWidth="0.6" opacity="0.16">
          <line x1="67" y1="80" x2="143" y2="80" />
          <line x1="67" y1="88" x2="143" y2="88" />
          <line x1="67" y1="96" x2="143" y2="96" />
          <line x1="67" y1="104" x2="143" y2="104" />
          <line x1="67" y1="112" x2="143" y2="112" />
        </g>

        {/* Focused Confident Cryptographic Visor Eyes */}
        <g className={animated ? 'avatar-blink' : ''} style={{ transformOrigin: '105px 91px' }} filter={`url(#${uid}-glow)`}>
          <rect x="77" y="85" width="21" height="11" rx="3" fill="#10b981" />
          <rect x="112" y="85" width="21" height="11" rx="3" fill="#10b981" />
          <rect x="85" y="88" width="5" height="5" rx="1" fill="#ecfdf5" />
          <rect x="120" y="88" width="5" height="5" rx="1" fill="#ecfdf5" />
        </g>

        {/* Glowing Digital Signature Waveform Smile */}
        <path
          d="M80 107 L88 107 L93 103 L99 111 L106 105 L112 110 L118 106 L130 106"
          fill="none"
          stroke="#34d399"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={`url(#${uid}-glow)`}
        />
        <text x="105" y="118.5" textAnchor="middle" fontSize="5" fontWeight="800" fill="#6ee7b7" fontFamily="monospace">
          SHA-256 · SIGNED ✓
        </text>
      </g>

      {/* Middle Hardware Row: Physical Brass HSM Keylock + SAM Smartcard Chip + Blinking Status LEDs */}
      <g>
        {/* Brass Tamper-Proof Security Keylock */}
        <circle cx="74" cy="143" r="10" fill={`url(#${uid}-sam-gold)`} stroke="#05070b" strokeWidth="2" />
        <circle cx="74" cy="143" r="6" fill="#0f172a" />
        <rect x="72.5" y="139" width="3" height="8" rx="1" fill="#fde047" />

        {/* Gold-Contact SAM Smartcard Module Slot */}
        <rect x="91" y="134" width="30" height="18" rx="2.5" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
        <rect x="96" y="137.5" width="14" height="11" rx="1.8" fill={`url(#${uid}-sam-gold)`} stroke="#78350f" strokeWidth="1" />
        <path d="M101 137.5 L101 148.5 M105 137.5 L105 148.5 M96 143 L110 143" stroke="#78350f" strokeWidth="0.9" />
        <text x="115.5" y="145" textAnchor="middle" fontSize="4.6" fontWeight="900" fill="#a7f3d0" fontFamily="monospace">
          SAM
        </text>

        {/* Pulsing Rack Status LEDs */}
        <g className={animated ? 'avatar-led-pulse' : ''} filter={`url(#${uid}-glow)`}>
          <circle cx="132" cy="138" r="2.6" fill="#10b981" />
          <circle cx="141" cy="138" r="2.6" fill="#22d3ee" />
          <circle cx="132" cy="147" r="2.6" fill="#10b981" />
          <circle cx="141" cy="147" r="2.6" fill="#facc15" />
        </g>
      </g>

      {/* Lower Cooling Vents & Holographic "FIPS TAMPER SEAL" Badge */}
      <g>
        <rect x="62" y="160" width="86" height="30" rx="4" fill="#090d14" stroke="#334155" strokeWidth="1.6" />
        <g stroke="#1e293b" strokeWidth="3" strokeLinecap="round">
          <line x1="68" y1="167" x2="108" y2="167" />
          <line x1="68" y1="175" x2="108" y2="175" />
          <line x1="68" y1="183" x2="108" y2="183" />
        </g>
        {/* Holographic Tamper Seal */}
        <g transform="translate(113 164) rotate(-6)">
          <rect width="31" height="20" rx="2.5" fill="#047857" stroke="#6ee7b7" strokeWidth="1.4" />
          <text x="15.5" y="9" textAnchor="middle" fontSize="4.6" fontWeight="900" fill="#ecfdf5" fontFamily="monospace">
            TAMPER
          </text>
          <text x="15.5" y="16" textAnchor="middle" fontSize="5.2" fontWeight="900" fill="#fde047" fontFamily="monospace">
            SEAL ✓
          </text>
        </g>
      </g>
    </g>
  )
}

/* -------------------------------------------------------------------------- */
/* 12. FRANZI-FRANZBRÖTCHEN — Warme Hamburger Zimt-Blätterteig-Legende        */
/* -------------------------------------------------------------------------- */
function FranzbroetchenArt({ uid, animated }: { uid: string; animated: boolean }) {
  return (
    <g>
      <defs>
        <radialGradient id={`${uid}-fb-crust`} cx="0.38" cy="0.32" r="0.72">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="32%" stopColor="#f59e0b" />
          <stop offset="70%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#6b2b0a" />
        </radialGradient>
        <linearGradient id={`${uid}-fb-cinnamon`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#92400e" />
          <stop offset="55%" stopColor="#5c2107" />
          <stop offset="100%" stopColor="#351103" />
        </linearGradient>
        <linearGradient id={`${uid}-fb-bag`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="100%" stopColor="#e7d3b0" />
        </linearGradient>
      </defs>

      {/* Warm rising cinnamon-bakery aroma steam wisps */}
      <g
        fill="none"
        stroke="#fef3c7"
        strokeWidth="2.8"
        strokeLinecap="round"
        opacity="0.62"
        className={animated ? 'avatar-led-pulse' : ''}
      >
        <path d="M84 44 Q77 32 85 22" />
        <path d="M110 38 Q117 25 109 15" />
        <path d="M136 44 Q143 32 135 22" />
      </g>

      {/* Stubby bouncy legs & caramel-cream sneakers */}
      <g>
        <path d="M78 192 L74 228 L98 228 L100 192 Z" fill="#78350f" stroke="#1c0d04" strokeWidth="2.6" />
        <path d="M120 192 L122 228 L146 228 L142 192 Z" fill="#5c2107" stroke="#1c0d04" strokeWidth="2.6" />
        {/* Left sneaker */}
        <path d="M54 233 C54 225 68 222 98 225 L100 246 L50 246 Z" fill="#d97706" stroke="#1c0d04" strokeWidth="2.5" />
        <path d="M50 241 L100 241 L99 248 L51 248 Z" fill="#fef3c7" stroke="#451a03" strokeWidth="1.4" />
        {/* Right sneaker */}
        <path d="M166 233 C166 225 152 222 122 225 L120 246 L170 246 Z" fill="#b45309" stroke="#1c0d04" strokeWidth="2.5" />
        <path d="M120 241 L170 241 L169 248 L121 248 Z" fill="#fde68a" stroke="#451a03" strokeWidth="1.4" />
      </g>

      {/* Left arm holding classic striped Hamburg paper bakery bag ("ZIMT!") */}
      <g>
        <path d="M46 138 C24 142 20 162 34 172" fill="none" stroke="#1c0d04" strokeWidth="15" strokeLinecap="round" />
        <path d="M46 138 C24 142 20 162 34 172" fill="none" stroke="#b45309" strokeWidth="9" strokeLinecap="round" />
        <g transform="translate(8 148) rotate(-10)">
          <path d="M2 8 L32 4 L36 38 L6 42 Z" fill={`url(#${uid}-fb-bag)`} stroke="#5c2107" strokeWidth="2" strokeLinejoin="round" />
          <path d="M2 8 L8 2 L14 7 L20 1 L26 6 L32 4" fill="none" stroke="#5c2107" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="7" y="17" width="23" height="10" rx="1.5" fill="#dc2626" opacity="0.88" />
          <text x="18.5" y="24.5" textAnchor="middle" fontSize="6" fontWeight="900" fill="#fef3c7" fontFamily="monospace">
            ZIMT!
          </text>
        </g>
        <circle cx="34" cy="171" r="8.5" fill="#f59e0b" stroke="#1c0d04" strokeWidth="2.2" />
      </g>

      {/* Right arm giving a cheerful warm greeting wave */}
      <g className={animated ? 'avatar-bill-wag' : ''} style={{ transformOrigin: '174px 134px' }}>
        <path d="M174 134 C194 126 202 108 195 94" fill="none" stroke="#1c0d04" strokeWidth="15" strokeLinecap="round" />
        <path d="M174 134 C194 126 202 108 195 94" fill="none" stroke="#d97706" strokeWidth="9" strokeLinecap="round" />
        <circle cx="194" cy="90" r="9.5" fill="#fef3c7" stroke="#1c0d04" strokeWidth="2.3" />
        <ellipse cx="186" cy="87" rx="3.8" ry="2.8" fill="#fde68a" stroke="#1c0d04" strokeWidth="1.5" />
      </g>

      {/* Iconic Squashed-Pinched Double-Spiral Hamburg Franzbrötchen Pastry Body */}
      <g>
        {/* Outer caramelized flaky pastry silhouette (distinctive pinched center + two swirled wings) */}
        <path
          d="M36 122 C28 84 48 54 78 52 C92 51 102 62 110 62 C118 62 128 51 142 52 C172 54 192 84 184 122 C192 158 176 192 146 196 C128 198 118 188 110 188 C102 188 92 198 74 196 C44 192 28 158 36 122 Z"
          fill={`url(#${uid}-fb-crust)`}
          stroke="#1c0d04"
          strokeWidth="3.4"
          strokeLinejoin="round"
        />

        {/* Deep caramelized cinnamon-sugar double spirals on left & right wings */}
        <path
          d="M72 72 C48 76 42 106 54 136 C64 162 88 176 92 152 C94 136 78 124 68 134 C60 142 66 154 76 150"
          fill="none"
          stroke={`url(#${uid}-fb-cinnamon)`}
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M148 72 C172 76 178 106 166 136 C156 162 132 176 128 152 C126 136 142 124 152 134 C160 142 154 154 144 150"
          fill="none"
          stroke={`url(#${uid}-fb-cinnamon)`}
          strokeWidth="9"
          strokeLinecap="round"
        />

        {/* Lighter flaky laminated butter-pastry ridges tracing each swirl */}
        <path
          d="M71 67 C45 72 37 104 49 138 C58 164 82 181 95 162"
          fill="none"
          stroke="#fde68a"
          strokeWidth="2.8"
          opacity="0.72"
          strokeLinecap="round"
        />
        <path
          d="M149 67 C175 72 183 104 171 138 C162 164 138 181 125 162"
          fill="none"
          stroke="#fde68a"
          strokeWidth="2.8"
          opacity="0.65"
          strokeLinecap="round"
        />

        {/* Classic wooden-spoon center pinch crease (defining hallmark of a real Hamburg Franzbrötchen!) */}
        <path d="M110 64 L110 185" stroke="#451a03" strokeWidth="4" opacity="0.45" strokeLinecap="round" />
        <path d="M104 176 Q110 186 116 176" fill="none" stroke="#451a03" strokeWidth="2.5" opacity="0.6" />

        {/* Glossy caramelized sticky sugar glaze highlights */}
        <path d="M56 64 Q72 56 88 64" fill="none" stroke="#fffbeb" strokeWidth="3.2" opacity="0.62" strokeLinecap="round" />
        <path d="M132 64 Q148 56 164 64" fill="none" stroke="#fffbeb" strokeWidth="2.8" opacity="0.52" strokeLinecap="round" />
        {/* Sparkling coarse sugar & cinnamon crystals */}
        <g fill="#fffbeb" opacity="0.9">
          <rect x="52" y="96" width="3.5" height="3.5" rx="0.8" transform="rotate(20 52 96)" />
          <rect x="64" y="168" width="3.2" height="3.2" rx="0.8" transform="rotate(-15 64 168)" />
          <rect x="160" y="98" width="3.5" height="3.5" rx="0.8" transform="rotate(32 160 98)" />
          <rect x="150" y="166" width="3.2" height="3.2" rx="0.8" transform="rotate(14 150 166)" />
          <rect x="108" y="160" width="3" height="3" rx="0.8" transform="rotate(45 108 160)" />
        </g>

        {/* Cool cyan subway rim light on right pastry edge */}
        <path d="M179 84 C189 116 187 152 174 178" fill="none" stroke="#38bdf8" strokeWidth="3" opacity="0.45" strokeLinecap="round" />
      </g>

      {/* Adorable Expressive Pastry Face centered cleanly inside badge crop */}
      <g>
        {/* Warm golden face medallion */}
        <ellipse cx="110" cy="112" rx="44" ry="34" fill="#f59e0b" opacity="0.92" />
        <ellipse cx="110" cy="108" rx="38" ry="26" fill="#fbbf24" opacity="0.65" />

        {/* Cute rosy cinnamon-blush cheeks */}
        <ellipse cx="80" cy="118" rx="9" ry="5.5" fill="#f43f5e" opacity="0.52" />
        <ellipse cx="140" cy="118" rx="9" ry="5.5" fill="#f43f5e" opacity="0.52" />
        <circle cx="77" cy="116" r="2" fill="#ffe4e6" opacity="0.85" />
        <circle cx="137" cy="116" r="2" fill="#ffe4e6" opacity="0.85" />

        {/* Big twinkling joyful eyes with subtle lashes */}
        <g className={animated ? 'avatar-blink' : ''} style={{ transformOrigin: '110px 104px' }}>
          <ellipse cx="92" cy="104" rx="7.2" ry="7.8" fill="#1c0d04" />
          <ellipse cx="128" cy="104" rx="7.2" ry="7.8" fill="#1c0d04" />
          <circle cx="89.5" cy="101" r="2.8" fill="#ffffff" />
          <circle cx="125.5" cy="101" r="2.8" fill="#ffffff" />
          <circle cx="94.5" cy="106.5" r="1.3" fill="#fde68a" />
          <circle cx="130.5" cy="106.5" r="1.3" fill="#fde68a" />
          {/* Playful lashes */}
          <path d="M84 98 L80 95 M136 98 L140 95" stroke="#1c0d04" strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* Happy arched brows */}
        <path d="M83 91 Q92 86 101 91" fill="none" stroke="#5c2107" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M119 91 Q128 86 137 91" fill="none" stroke="#5c2107" strokeWidth="2.6" strokeLinecap="round" />

        {/* Joyful open grin with tiny cinnamon-glaze sparkle */}
        <path
          d="M93 118 Q110 139 127 118 Z"
          fill="#7f1d1d"
          stroke="#1c0d04"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path d="M96 119 L124 119 L121 124 L99 124 Z" fill="#fffbeb" />
        <path d="M102 128 Q110 124 118 128 Q110 134 102 128 Z" fill="#fb7185" />
      </g>

      {/* Cute tilted "MOIN!" bakery sticker on upper-left swirl */}
      <g transform="translate(52 46) rotate(-14)">
        <rect width="34" height="14" rx="3.5" fill="#fef3c7" stroke="#78350f" strokeWidth="1.6" />
        <text x="17" y="10" textAnchor="middle" fontSize="7.4" fontWeight="900" fill="#78350f" fontFamily="monospace">
          MOIN!
        </text>
      </g>
    </g>
  )
}

export default SubwayAvatar
