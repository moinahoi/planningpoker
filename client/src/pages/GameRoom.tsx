import { useState, useEffect, useCallback, useRef, type CSSProperties } from 'react'
import { useParams, useNavigate } from 'react-router'
import { io, Socket } from 'socket.io-client'
import EmojiLauncher from '../components/EmojiLauncher'
import EmojiThrowOverlay, { type EmojiThrowOverlayHandle } from '../components/EmojiThrowOverlay'
import { PRESET_EMOJIS } from '../data/emojiPalette'

interface Player {
  id: string
  name: string
  card: number | string | null | true // null = not selected, true = selected but hidden
}

interface GameState {
  id: string
  players: Record<string, Player>
  revealed: boolean
  average: string | null
  countdown?: number | null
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

type CardValue = number | string;
const FIBONACCI_CARDS: CardValue[] = [0, 1, 2, 3, 5, 8, 13, 21, '?', '☕']

const GameRoom = () => {
  const { gameId } = useParams<{ gameId: string }>()
  const navigate = useNavigate()
  const [socket, setSocket] = useState<Socket | null>(null)
  const [gameState, setGameState] = useState<GameState | null>(null)
  const [playerName] = useState(() => localStorage.getItem('playerName') ?? '')
  const [selectedCard, setSelectedCard] = useState<CardValue | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [isConnecting, setIsConnecting] = useState(true)
  const [isSoundEnabled, setIsSoundEnabled] = useState(() => {
    const saved = localStorage.getItem('soundEnabled')
    return saved !== null ? JSON.parse(saved) : true
  })
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [recentCustomEmoji, setRecentCustomEmoji] = useState<string | null>(() => {
    const saved = localStorage.getItem('recentThrowEmoji')
    return saved && !PRESET_EMOJIS.includes(saved) ? saved : null
  })
  const [hoveredPlayerId, setHoveredPlayerId] = useState<string | null>(null)
  const [hitPlayers, setHitPlayers] = useState<Record<string, HitFeedback>>({})
  const playerRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const overlayRef = useRef<EmojiThrowOverlayHandle | null>(null)
  const hitTimersRef = useRef<Map<string, number>>(new Map())
  const hoverCloseTimerRef = useRef<number | null>(null)
  const isPaletteOpenRef = useRef(false)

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

  // Check that the game exists, then connect and join. Leaving the room disconnects.
  useEffect(() => {
    if (!gameId || !playerName) {
      navigate('/')
      return
    }

    let cancelled = false
    let connection: Socket | undefined

    const connect = async () => {
      const res = await fetch(`/api/games/${gameId}`).catch(() => null)
      if (cancelled) return
      if (!res?.ok) {
        setError('Game not found')
        setIsConnecting(false)
        return
      }

      const s = (connection = io('/', { path: '/api/socket.io', query: { gameId } }))

      s.on('connect', () => {
        setIsConnecting(false)
        s.emit('join-game', { gameId, playerName })
      })

      s.on('game-updated', (state: GameState) => {
        setGameState(state)
        // Sync own selection with the server (e.g. reset on a new round)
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
      s.on('disconnect', () => setError('Disconnected from server. Please refresh the page.'))

      setSocket(s)
    }

    connect()
    return () => {
      cancelled = true
      connection?.disconnect()
    }
  }, [gameId, playerName, navigate, getPlayerCenter])

  const stopMusic = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.pause()
    audio.currentTime = 0
  }, [])

  // Theme music plays while some, but not all, players have picked a card
  useEffect(() => {
    if (!gameState) return
    const players = Object.values(gameState.players)
    const picked = players.filter((p) => p.card !== null).length
    const voting = picked > 0 && picked < players.length && !gameState.countdown && !gameState.revealed
    if (!isSoundEnabled || !voting) return stopMusic()

    audioRef.current ??= Object.assign(new Audio('/Jeopardy-theme-song.mp3'), { loop: true, volume: 0.3 })
    audioRef.current.play().catch(() => {}) // browsers may block autoplay
  }, [gameState, isSoundEnabled, stopMusic])

  useEffect(() => stopMusic, [stopMusic]) // stop when leaving the room

  const toggleSound = () =>
    setIsSoundEnabled((prev: boolean) => {
      localStorage.setItem('soundEnabled', JSON.stringify(!prev))
      return !prev
    })

  const handleCardSelect = (card: CardValue) => {
    setSelectedCard(card)
    socket?.emit('select-card', { card })
  }
  // The server counts down 3-2-1 for everyone, then reveals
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

  // Copy game link to clipboard
  const copyGameLink = () => {
    const link = `${window.location.origin}/invite/${gameId}`
    navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (isConnecting) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-900">
        <div className="text-center">
          <h1 className="mb-4 text-2xl font-bold text-blue-400">Connecting to game...</h1>
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600"></div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-900 p-4">
        <div className="max-w-md rounded-lg bg-gray-800 p-6 text-center shadow-md">
          <h1 className="mb-4 text-2xl font-bold text-red-400">Error</h1>
          <p className="mb-6 text-gray-300">{error}</p>
          <button onClick={() => navigate('/')} className="rounded-md bg-blue-500 px-4 py-2 text-white hover:bg-blue-600">
            Back to Home
          </button>
        </div>
      </div>
    )
  }

  if (!gameState) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-900">
        <div className="text-center">
          <h1 className="mb-4 text-2xl font-bold text-blue-400">Loading game...</h1>
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600"></div>
        </div>
      </div>
    )
  }

  const players = Object.values(gameState.players)
  const currentPlayer = socket && socket.id ? gameState.players[socket.id] : null

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="border-b border-gray-700 bg-gray-800 p-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center">
            <svg className="mr-2 h-6 w-6 text-blue-400" viewBox="0 0 24 24" fill="currentColor">
              <path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"></path>
              <path d="M12 11l-5-3v6l5 3 5-3v-6l-5 3z" fill="white"></path>
            </svg>
            <h1 className="text-xl font-bold">Planning Poker: {gameId}</h1>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="rounded-md border border-blue-400 bg-transparent px-3 py-1 text-sm text-blue-400 hover:bg-blue-400 hover:text-white"
            >
              New Game
            </button>
            
            <div className="flex items-center gap-2">
              <div className="mr-2 flex h-8 w-8 items-center justify-center rounded-full bg-blue-500 text-white">
                {playerName.charAt(0).toUpperCase()}
              </div>
              <span className="font-medium">{playerName}</span>
            </div>
            
            <button
              onClick={toggleSound}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-600 bg-gray-700 text-gray-300 hover:bg-gray-600 hover:text-white transition-colors"
              title={isSoundEnabled ? 'Mute sound' : 'Enable sound'}
            >
              {isSoundEnabled ? (
                // Sound ON icon
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                </svg>
              ) : (
                // Sound OFF icon
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                </svg>
              )}
            </button>
            
            <button
              onClick={copyGameLink}
              className="rounded-md border border-blue-400 bg-transparent px-4 py-1 text-blue-400 hover:bg-blue-400 hover:text-white"
            >
              {copied ? 'Copied!' : 'Invite players'}
            </button>
          </div>
        </div>
      </header>

      {/* Game Area */}
      <main className="mx-auto max-w-6xl p-4">
        {/* Central Game Area - Centered both vertically and horizontally */}
        <div className="relative mx-auto flex h-[calc(100vh-200px)] items-center justify-center">
          {/* Table - Rectangular with rounded corners like in screenshot */}
          <div className="relative h-64 w-[300px] rounded-lg border-2 border-gray-700 bg-gray-800 sm:h-[180px]">
            {/* Table center */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-blue-300">
              {players.length === 0 ? (
                <div>
                  <p className="mb-2">Feeling lonely? 😢</p>
                  <button
                    onClick={copyGameLink}
                    className="rounded-md border border-blue-400 bg-transparent px-4 py-1 text-blue-400 hover:bg-blue-400 hover:text-white"
                  >
                    Invite players
                  </button>
                </div>
              ) : gameState.countdown ? (
                <div className="text-4xl font-bold text-blue-400 animate-pulse">
                  {gameState.countdown}
                </div>
              ) : gameState.revealed ? (
                <button
                  onClick={handleNewRound}
                  className="rounded-md bg-blue-500 px-4 py-2 font-medium text-white hover:bg-blue-600 transition-all transform hover:scale-105"
                >
                  Start New Round
                </button>
              ) : players.some(player => player.card !== null) ? (
                <button
                  onClick={handleRevealCards}
                  className="rounded-md bg-blue-500 px-4 py-2 font-medium text-white hover:bg-blue-600 transition-all transform hover:scale-105"
                >
                  Reveal Cards
                </button>
              ) : (
                <p>Pick your cards!</p>
              )}
            </div>
          </div>
          
          {/* Players positioned very close around the rectangular table like in screenshot */}
          {players.map((player, index) => {
            // Position players based on number of players
            let left = 50;
            let top = 50;
            
            // For 1-2 players, position them above and below
            if (players.length <= 2) {
              if (index === 0) top = 25; // First player on top, closer to table
              if (index === 1) top = 75; // Second player on bottom, closer to table
            }
            // For 3-4 players, position them in a cross pattern
            else if (players.length <= 4) {
              if (index === 0) { left = 50; top = 25; } // Top, closer to table
              if (index === 1) { left = 75; top = 50; } // Right, closer to table
              if (index === 2) { left = 50; top = 75; } // Bottom, closer to table
              if (index === 3) { left = 25; top = 50; } // Left, closer to table
            }
            // For more players, position them around the table
            else {
              const angle = (index * (360 / players.length)) * (Math.PI / 180);
              const radius = 40; // Further reduced radius to bring players very close to the table
              
              left = 50 + radius * Math.cos(angle - Math.PI/2) / 2; // % of container, starting from top (- Math.PI/2)
              top = 50 + radius * Math.sin(angle - Math.PI/2) / 2; // % of container
            }
            
            const isSelf = player.id === currentPlayer?.id
            const isTargetable = Boolean(currentPlayer && !isSelf)
            const isHovered = isTargetable && hoveredPlayerId === player.id
            const hitState = hitPlayers[player.id]

            return (
              <div
                key={player.id}
                ref={(el) => {
                  if (el) playerRefs.current.set(player.id, el)
                  else playerRefs.current.delete(player.id)
                }}
                onMouseEnter={isTargetable ? () => openHoverMenu(player.id) : undefined}
                onMouseLeave={isTargetable ? () => scheduleCloseHoverMenu(player.id) : undefined}
                onFocus={isTargetable ? () => openHoverMenu(player.id) : undefined}
                onClick={isTargetable ? () => openHoverMenu(player.id) : undefined}
                tabIndex={isTargetable ? 0 : undefined}
                className={`absolute flex flex-col items-center ${
                  isTargetable ? 'group cursor-pointer select-none focus:outline-hidden' : ''
                } ${isHovered ? 'z-30' : ''}`}
                style={{ left: `${left}%`, top: `${top}%`, transform: 'translate(-50%, -50%)' }}
              >
                {isHovered && (
                  <div
                    className="absolute bottom-full left-1/2 z-30 -translate-x-1/2 pb-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <EmojiLauncher
                      targetPlayerName={player.name}
                      recentEmoji={recentCustomEmoji}
                      onThrow={(emoji) => handleThrowEmoji(player.id, emoji)}
                      palettePlacement={top < 50 ? 'below' : 'above'}
                      paletteAlign={left < 35 ? 'left' : left > 65 ? 'right' : 'center'}
                      onPaletteOpenChange={handlePaletteOpenChange}
                    />
                  </div>
                )}

                <div
                  key={hitState?.count ?? 0}
                  className={`relative flex flex-col items-center transition-transform ${
                    isTargetable ? 'group-hover:scale-105 group-focus-visible:scale-105' : ''
                  } ${hitState ? 'animate-hit-wobble' : ''}`}
                  style={hitState ? ({ '--hit-dir': hitState.dir } as CSSProperties) : undefined}
                >
                  {/* Card */}
                  {player.card === null ? (
                    <div className="mb-2 h-16 w-12 rounded-md border-2 border-dashed border-gray-600 bg-gray-700 transition-colors group-hover:border-blue-400/70"></div>
                  ) : (
                    <div
                      className={`mb-2 flex h-16 w-12 items-center justify-center rounded-md border-2 ${
                        // Always show blue styling for selected cards
                        'border-blue-500 bg-blue-500 text-white'
                      }`}
                    >
                      {gameState.revealed && player.card !== null && player.card !== true ? (
                        <span className="text-lg font-bold">{player.card}</span>
                      ) : (
                        <span className="text-xs font-medium">?</span>
                      )}
                    </div>
                  )}

                  {/* Player name */}
                  <div className="flex items-center justify-center rounded-md bg-gray-800 px-2 py-1 transition-colors group-hover:ring-1 group-hover:ring-blue-400/70">
                    <span className="text-sm font-medium">{player.name}</span>
                    {isSelf && (
                      <span className="ml-1 text-xs text-blue-400">(You)</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          
        </div>

        <EmojiThrowOverlay ref={overlayRef} onImpact={handlePlayerImpact} />

        {/* Results Overlay - Only shown when cards are revealed */}
        {gameState.revealed && gameState.average !== null && (
          <div className="fixed bottom-0 left-0 right-0 z-20 bg-gray-800 p-6 shadow-lg">
            <div className="flex items-center justify-center">
              <div className="mr-4 text-4xl font-bold text-blue-400">{gameState.average}</div>
              <div className="text-xl text-gray-300">Average estimate</div>
            </div>
          </div>
        )}
        
        {/* Card Selection - Fixed at bottom of screen */}
        <div className={`fixed bottom-0 left-0 right-0 p-3 ${gameState.revealed && gameState.average !== null ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300`}>
          <div className="mx-auto max-w-4xl">
            {/* Card selection text */}
            <div className="mb-2 text-center">
              <p className="text-blue-400 font-medium">Choose your card 👇</p>
            </div>
            
            {/* Cards - Centered grid */}
            <div className="flex justify-center">
              <div className="grid grid-cols-10 gap-2" style={{ maxWidth: "800px" }}>
              {FIBONACCI_CARDS.map((card) => {
                // Convert both to strings for comparison to handle both number and string cards
                const isSelected = String(selectedCard) === String(card);
                
                return (
                  <button
                    key={card}
                    onClick={() => handleCardSelect(card)}
                    className={`flex h-28 w-[50px] min-w-[50px] items-center justify-center rounded-md border-2 ${
                      isSelected
                        ? 'border-blue-500 bg-blue-500 text-white'
                        : 'border-blue-500 bg-gray-900 text-gray-300 hover:bg-gray-800'
                    }`}
                    disabled={gameState.revealed}
                  >
                    <span className="text-xl font-bold">{card}</span>
                  </button>
                );
              })}
              </div>
            </div>
            
          </div>
        </div>
      </main>
    </div>
  )
}

export default GameRoom