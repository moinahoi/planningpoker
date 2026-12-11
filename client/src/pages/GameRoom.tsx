import { useState, useEffect, useCallback, useRef, type CSSProperties } from 'react'
import { useLocation, useParams, useNavigate } from 'react-router'
import { io, Socket } from 'socket.io-client'
import EmojiLauncher from '../components/EmojiLauncher'
import EmojiThrowOverlay, { type EmojiThrowOverlayHandle } from '../components/EmojiThrowOverlay'
import SubwayAvatar from '../components/SubwayAvatar'
import SubwayScene from '../components/SubwayScene'
import { PRESET_EMOJIS } from '../data/emojiPalette'
import {
  getParallaxSearch,
  getStoredParallax,
  isParallaxEnabled,
  parseParallaxParam,
  saveStoredParallax,
} from '../utils/parallax'
import {
  AVATARS,
  DEFAULT_AVATAR,
  getDeckDefinition,
  getPlayerSlot,
  getScoreVerdict,
  getStation,
  getStoredAvatar,
  normalizeAvatar,
  saveStoredAvatar,
  type AvatarId,
  type CardValue,
  type CustomDeckConfig,
  type EstimationDeck,
} from '../data/hamburgTransit'
import { playDoorChime, playTicketPunch, playTrainTransition } from '../utils/subwayAudio'

interface Player {
  id: string
  name: string
  avatar?: AvatarId
  card: number | string | null | true // null = not selected, true = selected but hidden
}

interface GameState {
  id: string
  deck?: EstimationDeck
  customDeck?: CustomDeckConfig
  players: Record<string, Player>
  revealed: boolean
  average: string | null
  countdown?: number | null
  stationIndex?: number
}

interface EmojiThrownEvent {
  id: string
  fromPlayerId: string
  targetPlayerId: string
  emoji: string
}

interface HitFeedback {
  count: number
  dir: number
}

const GameRoom = () => {
  const { gameId } = useParams<{ gameId: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const parallaxSearch = getParallaxSearch(location.search)
  const [parallaxEnabled, setParallaxEnabled] = useState(() =>
    isParallaxEnabled(location.search, reducedMotion, getStoredParallax()),
  )
  const [socket, setSocket] = useState<Socket | null>(null)
  const [gameState, setGameState] = useState<GameState | null>(null)
  const [playerName] = useState(() => localStorage.getItem('playerName') ?? '')
  const [playerAvatar, setPlayerAvatar] = useState<AvatarId>(
    () => getStoredAvatar() ?? DEFAULT_AVATAR,
  )
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false)
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false)
  const [selectedCard, setSelectedCard] = useState<CardValue | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [isConnecting, setIsConnecting] = useState(true)
  const [isSoundEnabled, setIsSoundEnabled] = useState(() => {
    const saved = localStorage.getItem('soundEnabled')
    return saved !== null ? JSON.parse(saved) : true
  })
  const [recentCustomEmoji, setRecentCustomEmoji] = useState<string | null>(() => {
    const saved = localStorage.getItem('recentThrowEmoji')
    return saved && !PRESET_EMOJIS.includes(saved) ? saved : null
  })
  const [hoveredPlayerId, setHoveredPlayerId] = useState<string | null>(null)
  const [hitPlayers, setHitPlayers] = useState<Record<string, HitFeedback>>({})
  const playerRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const avatarMenuRef = useRef<HTMLDivElement | null>(null)
  const settingsMenuRef = useRef<HTMLDivElement | null>(null)
  const overlayRef = useRef<EmojiThrowOverlayHandle | null>(null)
  const hitTimersRef = useRef<Map<string, number>>(new Map())
  const hoverCloseTimerRef = useRef<number | null>(null)
  const isPaletteOpenRef = useRef(false)
  const initialAvatarRef = useRef<AvatarId>(playerAvatar)
  const prevRevealedRef = useRef(false)
  const prevCountdownRef = useRef<number | null>(null)

  const clearHoverCloseTimer = useCallback(() => {
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current)
      hoverCloseTimerRef.current = null
    }
  }, [])

  const openHoverMenu = useCallback(
    (playerId: string) => {
      clearHoverCloseTimer()
      setHoveredPlayerId((prev) => {
        if (prev !== playerId) isPaletteOpenRef.current = false
        return playerId
      })
    },
    [clearHoverCloseTimer],
  )

  const scheduleCloseHoverMenu = useCallback(
    (playerId: string) => {
      if (isPaletteOpenRef.current) return
      clearHoverCloseTimer()
      hoverCloseTimerRef.current = window.setTimeout(() => {
        hoverCloseTimerRef.current = null
        setHoveredPlayerId((prev) => (prev === playerId ? null : prev))
      }, 180)
    },
    [clearHoverCloseTimer],
  )

  const handlePaletteOpenChange = useCallback(
    (open: boolean) => {
      isPaletteOpenRef.current = open
      if (open) clearHoverCloseTimer()
    },
    [clearHoverCloseTimer],
  )

  useEffect(() => {
    if (!hoveredPlayerId) return
    const handlePointerDown = (event: MouseEvent) => {
      const seatEl = playerRefs.current.get(hoveredPlayerId)
      if (seatEl && !seatEl.contains(event.target as Node)) {
        clearHoverCloseTimer()
        isPaletteOpenRef.current = false
        setHoveredPlayerId(null)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isPaletteOpenRef.current) {
        clearHoverCloseTimer()
        setHoveredPlayerId(null)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [hoveredPlayerId, clearHoverCloseTimer])

  // Close in-game avatar switcher on outside click / Escape
  useEffect(() => {
    if (!avatarMenuOpen) return
    const handleDown = (event: MouseEvent) => {
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(event.target as Node)) {
        setAvatarMenuOpen(false)
      }
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAvatarMenuOpen(false)
    }
    document.addEventListener('mousedown', handleDown)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleDown)
      document.removeEventListener('keydown', handleKey)
    }
  }, [avatarMenuOpen])

  const getPlayerCenter = useCallback((playerId: string) => {
    const el = playerRefs.current.get(playerId)
    if (el) {
      const rect = el.getBoundingClientRect()
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    }
    return { x: window.innerWidth / 2, y: window.innerHeight / 2 }
  }, [])

  const handlePlayerImpact = useCallback((targetPlayerId: string, dir: number) => {
    setHitPlayers((prev) => ({
      ...prev,
      [targetPlayerId]: { count: (prev[targetPlayerId]?.count ?? 0) + 1, dir },
    }))
    const existingTimer = hitTimersRef.current.get(targetPlayerId)
    if (existingTimer !== undefined) window.clearTimeout(existingTimer)
    const timer = window.setTimeout(() => {
      hitTimersRef.current.delete(targetPlayerId)
      setHitPlayers((prev) => {
        if (!prev[targetPlayerId]) return prev
        const next = { ...prev }
        delete next[targetPlayerId]
        return next
      })
    }, 360)
    hitTimersRef.current.set(targetPlayerId, timer)
  }, [])

  useEffect(() => {
    const timers = hitTimersRef.current
    return () => {
      for (const timer of timers.values()) window.clearTimeout(timer)
      timers.clear()
      clearHoverCloseTimer()
    }
  }, [clearHoverCloseTimer])

  // Check that the game exists, then connect and join with persisted name + avatar.
  useEffect(() => {
    if (!gameId) {
      navigate(`/${parallaxSearch}`, { replace: true })
      return
    }
    if (!playerName.trim()) {
      navigate(`/invite/${encodeURIComponent(gameId)}${parallaxSearch}`, { replace: true })
      return
    }

    let cancelled = false
    let connection: Socket | undefined

    const connect = async () => {
      const res = await fetch(`/api/games/${gameId}`).catch(() => null)
      if (cancelled) return
      if (!res?.ok) {
        setError('Zug nicht gefunden')
        setIsConnecting(false)
        return
      }

      const s = (connection = io('/', { path: '/api/socket.io', query: { gameId } }))

      s.on('connect', () => {
        setIsConnecting(false)
        s.emit('join-game', {
          gameId,
          playerName,
          avatar: initialAvatarRef.current,
        })
      })

      s.on('game-updated', (state: GameState) => {
        setGameState(state)
        const own = s.id ? state.players[s.id]?.card : undefined
        if (own !== undefined && own !== true) setSelectedCard(own)
      })

      s.on('emoji-thrown', ({ id, fromPlayerId, targetPlayerId, emoji }: EmojiThrownEvent) => {
        overlayRef.current?.launch({
          id,
          emoji,
          targetPlayerId,
          start: getPlayerCenter(fromPlayerId),
          target: getPlayerCenter(targetPlayerId),
        })
      })

      s.on('error', (err: { message: string }) => setError(err.message))
      s.on('disconnect', () =>
        setError('Verbindung zum Stellwerk verloren. Bitte Seite neu laden.'),
      )

      setSocket(s)
    }

    connect()
    return () => {
      cancelled = true
      connection?.disconnect()
    }
  }, [gameId, playerName, parallaxSearch, navigate, getPlayerCenter])

  // Subtle Hamburg U-Bahn door chime & traction-motor cues
  useEffect(() => {
    if (!gameState) return
    const cd = gameState.countdown ?? null
    if (isSoundEnabled && cd !== null && cd !== prevCountdownRef.current) {
      playDoorChime(cd)
    }
    prevCountdownRef.current = cd

    if (isSoundEnabled && gameState.revealed !== prevRevealedRef.current) {
      playTrainTransition(gameState.revealed ? 'depart' : 'arrive')
    }
    prevRevealedRef.current = gameState.revealed
  }, [gameState, isSoundEnabled])

  // Close in-game settings popover on outside click / Escape
  useEffect(() => {
    if (!settingsMenuOpen) return
    const handleDown = (event: MouseEvent) => {
      if (settingsMenuRef.current && !settingsMenuRef.current.contains(event.target as Node)) {
        setSettingsMenuOpen(false)
      }
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSettingsMenuOpen(false)
    }
    document.addEventListener('mousedown', handleDown)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleDown)
      document.removeEventListener('keydown', handleKey)
    }
  }, [settingsMenuOpen])

  const toggleSound = () =>
    setIsSoundEnabled((prev: boolean) => {
      localStorage.setItem('soundEnabled', JSON.stringify(!prev))
      return !prev
    })

  const toggleParallax = () => {
    const next = !parallaxEnabled
    setParallaxEnabled(next)
    saveStoredParallax(next)
    if (parseParallaxParam(location.search) !== null) {
      const params = new URLSearchParams(location.search)
      params.set('parallax', next ? '1' : '0')
      navigate({ pathname: location.pathname, search: `?${params.toString()}` }, { replace: true })
    }
  }

  const handleCardSelect = (card: CardValue) => {
    setSelectedCard(card)
    if (isSoundEnabled) playTicketPunch()
    socket?.emit('select-card', { card })
  }

  const handleChangeAvatar = (avatar: AvatarId) => {
    setPlayerAvatar(avatar)
    saveStoredAvatar(avatar)
    socket?.emit('change-avatar', { avatar })
    setAvatarMenuOpen(false)
  }

  const handleRevealCards = () => socket?.emit('start-countdown')
  const handleNewRound = () => socket?.emit('new-round')

  const handleThrowEmoji = (targetPlayerId: string, emoji: string) => {
    if (!socket || !socket.id || targetPlayerId === socket.id) return
    socket.emit('throw-emoji', { targetPlayerId, emoji })
    if (!PRESET_EMOJIS.includes(emoji)) {
      setRecentCustomEmoji(emoji)
      localStorage.setItem('recentThrowEmoji', emoji)
    }
  }

  const copyGameLink = () => {
    const link = `${window.location.origin}/invite/${gameId}`
    navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (isConnecting) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#04060a]">
        <div className="subway-panel rounded-2xl border border-slate-700 px-8 py-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-[#00529b] text-2xl font-black text-white ring-2 ring-amber-400">
            U
          </div>
          <h1 className="mb-3 text-lg font-bold text-amber-300">Verbinde mit Stellwerk…</h1>
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-3 border-amber-200/30 border-t-amber-400" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#04060a] p-4">
        <div className="subway-panel max-w-md rounded-2xl border border-red-500/40 p-6 text-center">
          <span className="mb-2 inline-block rounded bg-red-600 px-2 py-0.5 font-mono text-xs font-black text-white uppercase">
            Betriebsstörung
          </span>
          <h1 className="mb-2 text-2xl font-black text-red-300">Halt vor Signal</h1>
          <p className="mb-6 text-sm text-slate-300">{error}</p>
          <button
            onClick={() => navigate(`/${parallaxSearch}`)}
            className="cursor-pointer rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-black text-slate-950 transition hover:bg-amber-300"
          >
            Zurück zum Bahnsteig
          </button>
        </div>
      </div>
    )
  }

  if (!gameState) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#04060a]">
        <div className="text-center">
          <h1 className="mb-3 text-xl font-bold text-amber-300">Zug fährt ein…</h1>
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-3 border-amber-200/30 border-t-amber-400" />
        </div>
      </div>
    )
  }

  const players = Object.values(gameState.players)
  const currentPlayer = socket && socket.id ? gameState.players[socket.id] : null
  const deckDef = getDeckDefinition(gameState.deck, gameState.customDeck)
  const stationIdx = gameState.stationIndex ?? 0
  const station = getStation(stationIdx)
  const nextStation = getStation(stationIdx + 1)
  const votedCount = players.filter((p) => p.card !== null).length
  const allVoted = players.length > 0 && votedCount === players.length
  const anyVoted = votedCount > 0
  const verdict = gameState.revealed
    ? getScoreVerdict(
        gameState.average,
        players.map((p) => p.card),
        deckDef.id,
        gameState.customDeck,
      )
    : ''

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-[#04060a] text-slate-100">
      {/* Floating diegetic U-Bahn ceiling HUD integrated directly over the playing field */}
      <header
        className={`pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-[#04060a]/80 via-[#04060a]/30 to-transparent px-3 pb-6 pt-2.5 sm:px-4 sm:pt-3 ${
          avatarMenuOpen || settingsMenuOpen ? 'z-50' : 'z-[35]'
        }`}
      >
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-start justify-between gap-2">
          {/* Station & Line Enamel Capsule */}
          <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-slate-300/20 bg-[#070d18]/82 px-2.5 py-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.12)]">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#00529b] text-base font-black text-white ring-1 ring-amber-400/90">
              U
            </span>
            <span
              className="rounded px-1.5 py-0.5 font-mono text-[11px] font-black shadow-xs"
              style={{ backgroundColor: station.lineColor, color: station.lineText }}
            >
              {station.line}
            </span>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm font-black tracking-tight text-white">
                  {gameState.revealed ? 'Im Tunnel…' : station.name}
                </h1>
                <span className="rounded border border-amber-300/25 bg-black/45 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  Zug: {gameId}
                </span>
                <span className="rounded border border-cyan-400/30 bg-cyan-950/60 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                  {deckDef.shortLabel}
                </span>
              </div>
              <p className="hidden text-[10px] text-slate-300/80 md:block">
                {gameState.revealed
                  ? `Nächster Halt: ${nextStation.name} (${nextStation.line})`
                  : `${station.signSub} · ${players.length} ${players.length === 1 ? 'Fahrgast' : 'Fahrgäste'}`}
              </p>
            </div>
          </div>

          {/* Right HUD Controls Capsule */}
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-slate-300/20 bg-[#070d18]/82 p-1 shadow-[0_10px_28px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.12)]">
            {/* Own clickable Avatar + Name badge (live avatar switcher!) */}
            <div ref={avatarMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setSettingsMenuOpen(false)
                  setAvatarMenuOpen((o) => !o)
                }}
                aria-expanded={avatarMenuOpen}
                aria-label="Avatar wechseln"
                title="Avatar wechseln"
                className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-transparent bg-white/5 py-0.5 pl-0.5 pr-2 text-sm transition hover:border-amber-400/60 hover:bg-white/10"
              >
                <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-md bg-slate-800/90">
                  <SubwayAvatar avatar={playerAvatar} size="badge" animated={false} className="h-7 w-7" />
                </span>
                <span className="max-w-[110px] truncate text-xs font-bold text-slate-100">
                  {playerName}
                </span>
              </button>

              {avatarMenuOpen && (
                <div
                  role="dialog"
                  aria-label="Avatar wechseln"
                  className="subway-panel absolute right-0 top-full z-50 mt-2 w-[min(92vw,420px)] rounded-xl border border-slate-600 p-2.5 shadow-2xl"
                >
                  <p className="mb-2 px-1 font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                    Fahrgast wechseln (bleibt gespeichert)
                  </p>
                  <div className="grid max-h-[65vh] grid-cols-1 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-2">
                    {AVATARS.map((av) => {
                      const active = av.id === playerAvatar
                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => handleChangeAvatar(av.id)}
                          className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg border px-2 py-1.5 text-left transition ${
                            active
                              ? 'border-amber-400 bg-amber-400/15 text-white'
                              : 'border-transparent bg-slate-900/70 text-slate-300 hover:border-slate-600 hover:bg-slate-800'
                          }`}
                        >
                          <SubwayAvatar avatar={av.id} size="badge" animated={false} className="h-9 w-9 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-extrabold">{av.name}</div>
                            <div className="truncate text-[10px] text-slate-400">{av.role}</div>
                          </div>
                          {active && (
                            <span className="rounded bg-amber-400 px-1 py-0.5 font-mono text-[9px] font-black text-slate-950">
                              DU
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            <span aria-hidden="true" className="h-5 w-px bg-slate-500/35" />

            <button
              onClick={() => navigate(`/${parallaxSearch}`)}
              className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-white/10 hover:text-white"
            >
              Neuer Zug
            </button>

            {/* Settings Gear Popover (Sound & Parallax) */}
            <div ref={settingsMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setAvatarMenuOpen(false)
                  setSettingsMenuOpen((o) => !o)
                }}
                aria-expanded={settingsMenuOpen}
                aria-label="Einstellungen"
                title="Einstellungen"
                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition ${
                  settingsMenuOpen
                    ? 'bg-amber-400/20 text-amber-300'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              </button>

              {settingsMenuOpen && (
                <div
                  role="dialog"
                  aria-label="Einstellungen"
                  className="subway-panel absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-slate-600 p-3 shadow-2xl"
                >
                  <p className="mb-2.5 px-0.5 font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                    Einstellungen
                  </p>
                  <div className="space-y-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isSoundEnabled}
                      aria-label="Ton"
                      onClick={toggleSound}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-700/80 bg-slate-900/75 px-2.5 py-2 text-left transition hover:border-slate-500 hover:bg-slate-800/80"
                    >
                      <div>
                        <div className="text-xs font-extrabold text-slate-100">Ton</div>
                        <div className="text-[10px] text-slate-400">U-Bahn-Sounds &amp; Entwerter</div>
                      </div>
                      <span
                        aria-hidden="true"
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                          isSoundEnabled ? 'bg-amber-400' : 'bg-slate-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 rounded-full bg-slate-950 transition-transform ${
                            isSoundEnabled ? 'translate-x-4.5' : 'translate-x-1'
                          }`}
                        />
                      </span>
                    </button>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={parallaxEnabled}
                      aria-label="Parallax-Effekt"
                      onClick={toggleParallax}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-700/80 bg-slate-900/75 px-2.5 py-2 text-left transition hover:border-slate-500 hover:bg-slate-800/80"
                    >
                      <div>
                        <div className="text-xs font-extrabold text-slate-100">Parallax-Effekt</div>
                        <div className="text-[10px] text-slate-400">2.5D-Mausbewegung im Waggon</div>
                      </div>
                      <span
                        aria-hidden="true"
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                          parallaxEnabled ? 'bg-amber-400' : 'bg-slate-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 rounded-full bg-slate-950 transition-transform ${
                            parallaxEnabled ? 'translate-x-4.5' : 'translate-x-1'
                          }`}
                        />
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={copyGameLink}
              className="cursor-pointer rounded-lg border border-amber-400/70 bg-amber-400/15 px-3 py-1.5 text-xs font-extrabold text-amber-300 transition hover:bg-amber-400 hover:text-slate-950"
            >
              {copied ? 'Kopiert!' : 'Einladen'}
            </button>
          </div>
        </div>
      </header>

      {/* Main 2.5D Animated Hamburg U-Bahn Stage */}
      <main className="relative flex min-h-0 flex-1 flex-col">
        <SubwayScene
          stationIndex={stationIdx}
          revealed={gameState.revealed}
          countdown={gameState.countdown}
          parallaxEnabled={parallaxEnabled}
          className="h-full w-full flex-1"
        >
          {/* Diegetic Center Zugzielanzeiger & Tunnel Score Display (crisp z-30 above atmospheric shafts!) */}
          <div className="pointer-events-none absolute left-1/2 top-[34%] z-30 w-[min(92vw,376px)] -translate-x-1/2 -translate-y-1/2">
            <div className="pointer-events-auto led-board rounded-xl border border-amber-400/35 px-4 py-3 text-center backdrop-blur-[2px]">
              {/* Micro top LED status bar */}
              <div className="mb-1.5 flex items-center justify-between border-b border-slate-700/80 pb-1 font-mono text-[10px] font-bold tracking-wider uppercase">
                <span className="text-amber-300/90">
                  {gameState.countdown
                    ? '⚠ ZURÜCKBLEIBEN BITTE!'
                    : gameState.revealed
                      ? 'TUNNEL-AUSWERTUNG'
                      : `${station.line} · ${station.name}`}
                </span>
                <span className="text-cyan-300">
                  {votedCount}/{players.length} entwertet
                </span>
              </div>

              {players.length === 0 ? (
                <div className="py-1">
                  <p className="mb-2 text-sm text-slate-300">Noch niemand im Waggon 😢</p>
                  <button
                    onClick={copyGameLink}
                    className="cursor-pointer rounded-lg border border-amber-400 px-3 py-1 text-xs font-bold text-amber-300 hover:bg-amber-400 hover:text-slate-950"
                  >
                    Einladen
                  </button>
                </div>
              ) : gameState.countdown ? (
                <div className="py-1">
                  <div className="animate-pulse font-mono text-5xl font-black leading-none text-red-400 led-text-red">
                    {gameState.countdown}
                  </div>
                  <p className="mt-1 font-mono text-[11px] font-bold tracking-widest text-amber-300 uppercase">
                    Türen schließen…
                  </p>
                </div>
              ) : gameState.revealed ? (
                <div className="animate-tunnel-score py-0.5">
                  {gameState.average !== null ? (
                    <div className="mb-1.5 flex items-baseline justify-center gap-2.5">
                      <span
                        data-testid="tunnel-average"
                        className={`font-mono font-black leading-none text-amber-300 led-text-amber ${
                          String(gameState.average).length > 4 ? 'text-3xl' : 'text-5xl'
                        }`}
                      >
                        {gameState.average}
                      </span>
                      <span className="font-mono text-xs font-bold tracking-wider text-cyan-200 uppercase">
                        {deckDef.isNumeric ? 'Durchschnitt' : 'Tendenz'}
                      </span>
                    </div>
                  ) : (
                    <div className="mb-1.5 font-mono text-lg font-black text-cyan-300 led-text-cyan">
                      Kaffeepause im Tunnel ☕
                    </div>
                  )}
                  <p className="mb-2.5 text-xs italic text-slate-200/95">{verdict}</p>
                  <button
                    onClick={handleNewRound}
                    className="cursor-pointer rounded-lg bg-gradient-to-b from-cyan-300 to-cyan-500 px-4 py-2 text-xs font-black tracking-wide text-slate-950 uppercase shadow-[0_0_24px_rgba(34,211,238,0.45)] transition hover:scale-[1.03] hover:brightness-110 active:scale-[0.98]"
                  >
                    Nächste Station → {nextStation.name}
                  </button>
                </div>
              ) : anyVoted ? (
                <div className="py-1">
                  {allVoted && (
                    <p className="mb-1.5 font-mono text-[10px] font-extrabold tracking-widest text-emerald-300 uppercase">
                      ✓ Alle eingestiegen!
                    </p>
                  )}
                  <button
                    onClick={handleRevealCards}
                    className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-black tracking-wide text-slate-950 uppercase transition hover:scale-[1.03] active:scale-[0.98] ${
                      allVoted
                        ? 'bg-gradient-to-b from-amber-300 to-amber-500 shadow-[0_0_28px_rgba(251,191,36,0.65)] ring-2 ring-amber-200/80'
                        : 'bg-gradient-to-b from-amber-300 to-amber-500 shadow-[0_6px_18px_rgba(245,158,11,0.35)]'
                    }`}
                  >
                    Türen schließen &amp; aufdecken
                  </button>
                </div>
              ) : (
                <div className="py-2">
                  <p className="font-mono text-sm font-extrabold tracking-wide text-amber-300 led-text-amber">
                    Fahrkarten entwerten!
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Unten ein Ticket ziehen — dann geht&apos;s ab in den Tunnel.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Grounded Passengers integrated into the 2.5D U-Bahn interior */}
          {players.map((player, index) => {
            const slot = getPlayerSlot(index, players.length)
            const isSelf = player.id === currentPlayer?.id
            const isTargetable = Boolean(currentPlayer && !isSelf)
            const isHovered = isTargetable && hoveredPlayerId === player.id
            const hitState = hitPlayers[player.id]
            const hasVoted = player.card !== null
            const showValue = gameState.revealed && player.card !== null && player.card !== true
            const avatarId = normalizeAvatar(player.avatar)

            return (
              <div
                key={player.id}
                ref={(el) => {
                  if (el) playerRefs.current.set(player.id, el)
                  else playerRefs.current.delete(player.id)
                }}
                data-testid="player-seat"
                data-player-name={player.name}
                onMouseEnter={isTargetable ? () => openHoverMenu(player.id) : undefined}
                onMouseLeave={isTargetable ? () => scheduleCloseHoverMenu(player.id) : undefined}
                onFocus={isTargetable ? () => openHoverMenu(player.id) : undefined}
                onClick={isTargetable ? () => openHoverMenu(player.id) : undefined}
                tabIndex={isTargetable ? 0 : undefined}
                className={`absolute flex flex-col items-center ${
                  isTargetable ? 'group cursor-pointer select-none focus:outline-hidden' : ''
                }`}
                style={{
                  left: `${slot.left}%`,
                  top: `${slot.top}%`,
                  // Lift revealed players above frontCanvas (z-20) so tunnel dimming & vignette never dull score spotlights
                  zIndex: isHovered ? 40 : showValue ? 10 + slot.zIndex : slot.zIndex,
                  transform: `translate(-50%, -50%) scale(${slot.scale})`,
                }}
              >
                {isHovered && (
                  <div
                    className="absolute bottom-full left-1/2 z-40 -translate-x-1/2 pb-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <EmojiLauncher
                      targetPlayerName={player.name}
                      recentEmoji={recentCustomEmoji}
                      onThrow={(emoji) => handleThrowEmoji(player.id, emoji)}
                      palettePlacement={slot.top < 58 ? 'below' : 'above'}
                      paletteAlign={slot.left < 30 ? 'left' : slot.left > 70 ? 'right' : 'center'}
                      onPaletteOpenChange={handlePaletteOpenChange}
                    />
                  </div>
                )}

                <div className={slot.depth === 'front' ? 'parallax-front' : 'parallax-back'}>
                  <div
                    key={hitState?.count ?? 0}
                    className={`relative flex flex-col items-center transition-transform duration-200 ${
                      isTargetable ? 'group-hover:scale-105 group-focus-visible:scale-105' : ''
                    } ${hitState ? 'animate-hit-wobble' : ''}`}
                    style={hitState ? ({ '--hit-dir': hitState.dir } as CSSProperties) : undefined}
                  >
                    {/* Floating Entwertete Fahrkarte (Vote Badge) */}
                    <div className="mb-1 flex h-12 items-center justify-center">
                      {!hasVoted ? (
                        <div className="ticket-stub flex h-10 w-9 items-center justify-center rounded border border-dashed border-slate-400/55 bg-slate-900/55 text-[10px] font-mono text-slate-400 backdrop-blur-[1px] transition-colors group-hover:border-amber-400/80">
                          ···
                        </div>
                      ) : showValue ? (
                        <div
                          key={`rev-${String(player.card)}`}
                          data-spotlight="true"
                          className="animate-ticket-stamp relative -translate-y-1 flex items-center justify-center"
                        >
                          <span
                            aria-hidden="true"
                            className="score-spotlight-beam pointer-events-none absolute bottom-1 left-1/2 h-36 w-28 -translate-x-1/2"
                          />
                          <span
                            aria-hidden="true"
                            className="score-spotlight-halo pointer-events-none absolute left-1/2 top-1/2 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full"
                          />
                          <div className="score-spotlight-card relative">
                            <div className="ticket-stub relative flex h-14 min-w-14 max-w-24 flex-col items-center justify-center rounded-md border-2 border-amber-100 bg-gradient-to-b from-white via-[#fffbeb] to-[#fde68a] px-1 text-slate-950">
                              <span className="h-1.5 w-full bg-rose-600" aria-hidden="true" />
                              <span
                                className={`flex flex-1 items-center truncate font-black leading-none tracking-tight tabular-nums ${
                                  String(player.card).length > 3 ? 'text-sm' : 'text-2xl'
                                }`}
                              >
                                {player.card}
                              </span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div
                          key="voted-hidden"
                          className="animate-ticket-stamp ticket-stub relative flex h-10 w-9 flex-col items-center justify-center rounded border-2 border-amber-400/90 bg-gradient-to-b from-[#00529b] to-[#082442] text-amber-300 shadow-[0_4px_14px_rgba(0,0,0,0.6)]"
                        >
                          <span className="h-1 w-full bg-rose-500" aria-hidden="true" />
                          <span className="text-sm font-black leading-tight">?</span>
                          <span className="font-mono text-[6px] font-bold tracking-tight text-amber-200/90">
                            OK
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Full-body animated Avatar with grounded contact shadow */}
                    <div
                      className={`relative h-[108px] w-[92px] transition-[filter] duration-500 sm:h-[132px] sm:w-[112px] lg:h-[150px] lg:w-[128px] ${
                        gameState.revealed
                          ? slot.depth === 'back'
                            ? 'brightness-[0.52] saturate-[0.75]'
                            : 'brightness-[0.64] saturate-[0.82]'
                          : slot.depth === 'back'
                            ? 'brightness-[0.86]'
                            : ''
                      }`}
                    >
                      {/* Grounded dark contact shadow painted right onto the wagon floor */}
                      <div
                        aria-hidden="true"
                        className="absolute bottom-0.5 left-1/2 h-4 w-[76%] -translate-x-1/2 rounded-full bg-black/80 blur-[4px]"
                      />
                      <SubwayAvatar
                        avatar={avatarId}
                        size="scene"
                        voted={hasVoted}
                        revealed={gameState.revealed}
                        className="relative h-full w-full drop-shadow-[0_10px_14px_rgba(0,0,0,0.75)]"
                      />
                    </div>

                    {/* Crisp Hamburg Enamel Nameplate */}
                    <div
                      className={`-mt-1 flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-extrabold shadow-[0_4px_12px_rgba(0,0,0,0.85)] transition-colors ${
                        isSelf
                          ? 'border-amber-400 bg-[#0c2749] text-white'
                          : 'border-slate-300/70 bg-[#0a192f]/95 text-slate-100 group-hover:border-amber-400'
                      }`}
                    >
                      <span className="max-w-[96px] truncate">{player.name}</span>
                      {isSelf && <span className="font-mono text-[10px] text-amber-300">(Du)</span>}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </SubwayScene>

        <EmojiThrowOverlay ref={overlayRef} onImpact={handlePlayerImpact} />
      </main>

      {/* Bottom Diegetic Fahrkarten-Entwerter Deck */}
      <footer
        className={`relative z-30 shrink-0 border-t border-slate-700/80 bg-gradient-to-b from-[#0d1420] to-[#05080f] px-2 pb-2.5 pt-2 shadow-[0_-10px_30px_rgba(0,0,0,0.75)] transition-opacity duration-300 ${
          gameState.revealed ? 'opacity-50' : 'opacity-100'
        }`}
      >
        <div className="mx-auto max-w-5xl">
          <div className="mb-1.5 flex items-center justify-center gap-2 text-[11px] font-bold tracking-wide text-slate-400">
            <span className="text-amber-300">
              {gameState.revealed
                ? 'Fahrt läuft — auf „Nächste Station“ klicken für die nächste Story'
                : `Zieh deine Fahrkarte (${deckDef.name}) 👇`}
            </span>
          </div>

          <div className="flex justify-center overflow-x-auto pb-0.5 pt-1.5">
            <div className="flex items-end gap-1.5 sm:gap-2">
              {deckDef.cards.map((ticket) => {
                const isSelected = String(selectedCard) === String(ticket.value)
                return (
                  <button
                    key={String(ticket.value)}
                    type="button"
                    aria-label={String(ticket.value)}
                    onClick={() => handleCardSelect(ticket.value)}
                    disabled={gameState.revealed}
                    className={`ticket-stub group relative flex h-[86px] w-[66px] shrink-0 flex-col justify-between overflow-hidden rounded-md border-2 text-left transition-all duration-150 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400 sm:h-[94px] sm:w-[76px] md:w-[84px] ${
                      isSelected
                        ? '-translate-y-2 border-amber-300 bg-gradient-to-b from-[#fffbeb] to-[#fde68a] text-slate-950 shadow-[0_10px_24px_rgba(251,191,36,0.45)]'
                        : 'border-slate-600/90 bg-gradient-to-b from-[#1a2434] to-[#0f1623] text-slate-100 hover:-translate-y-1.5 hover:border-amber-400/80 hover:from-[#233146] hover:to-[#131d2d]'
                    } ${gameState.revealed ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    {/* Top color-coded HVV tariff zone stripe */}
                    <div
                      className="flex items-center justify-between px-1.5 py-0.5 font-mono text-[8px] font-black tracking-tighter text-slate-950"
                      style={{ backgroundColor: ticket.stripe }}
                    >
                      <span className="truncate">{ticket.zone}</span>
                    </div>

                    {/* Main card value */}
                    <div className="flex flex-1 flex-col items-center justify-center border-y border-dashed border-current/20 px-1">
                      <span
                        className={`max-w-full truncate font-black leading-none ${
                          String(ticket.value).length > 4
                            ? 'text-xs sm:text-sm'
                            : String(ticket.value).length > 2
                              ? 'text-base sm:text-lg'
                              : 'text-xl sm:text-2xl'
                        }`}
                      >
                        {ticket.value}
                      </span>
                    </div>

                    {/* Bottom witty Hamburg tariff name */}
                    <div
                      className={`truncate px-1 py-0.5 text-center font-mono text-[7.5px] font-bold tracking-tight sm:text-[8px] ${
                        isSelected ? 'text-amber-950' : 'text-slate-300/90'
                      }`}
                    >
                      {ticket.label}
                    </div>

                    {/* Diagonal "ENTW." validator stamp tucked on upper-right edge */}
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-0.5 top-[18px] rotate-12 rounded border border-rose-700/80 bg-amber-100/90 px-0.5 font-mono text-[6px] font-black tracking-tight text-rose-800"
                      >
                        OK
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default GameRoom
