import { useState, useEffect } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import SubwayAvatar from '../components/SubwayAvatar'
import SubwayScene from '../components/SubwayScene'
import { getParallaxSearch, getStoredParallax, isParallaxEnabled } from '../utils/parallax'
import {
  AVATARS,
  AVATAR_MAP,
  CUSTOM_DECK_MAX_NAME_LEN,
  CUSTOM_DECK_MIN_VALUES,
  DECKS,
  DEFAULT_AVATAR,
  DEFAULT_DECK,
  HAMBURG_STATIONS,
  getStoredAvatar,
  parseCustomMetricValues,
  saveStoredAvatar,
  type AvatarId,
  type EstimationDeck,
} from '../data/hamburgTransit'

const HomePage = () => {
  const navigate = useNavigate()
  const location = useLocation()
  // Set when opened via an invite link (/invite/:gameId)
  const { gameId: paramGameId } = useParams<{ gameId: string }>()
  const parallaxSearch = getParallaxSearch(location.search)
  const parallaxEnabled = isParallaxEnabled(
    location.search,
    typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    getStoredParallax(),
  )
  const [isCreating, setIsCreating] = useState(false)
  const [playerName, setPlayerName] = useState(() => localStorage.getItem('playerName') ?? '')
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarId>(
    () => getStoredAvatar() ?? DEFAULT_AVATAR,
  )
  const [selectedDeck, setSelectedDeck] = useState<EstimationDeck>(DEFAULT_DECK)
  const [customDeckName, setCustomDeckName] = useState('')
  const [customDeckValuesInput, setCustomDeckValuesInput] = useState('')
  const [initialStationIndex] = useState(() => Math.floor(Math.random() * HAMBURG_STATIONS.length))
  const [error, setError] = useState('')

  const activeAvatar = AVATAR_MAP[selectedAvatar]
  const parsedCustomValues = parseCustomMetricValues(customDeckValuesInput)

  const enterGame = (gameId: string) => {
    localStorage.setItem('playerName', playerName.trim())
    saveStoredAvatar(selectedAvatar)
    navigate(`/game/${gameId}${parallaxSearch}`)
  }

  const nameMissing = () => {
    if (playerName.trim()) return false
    setError('Bitte gib zuerst deinen Namen ein.')
    return true
  }

  const handleCreateGame = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (nameMissing()) return

    if (selectedDeck === 'custom' && parsedCustomValues.length < CUSTOM_DECK_MIN_VALUES) {
      setError(`Bitte gib mindestens ${CUSTOM_DECK_MIN_VALUES} Werte für deine eigene Metrik ein.`)
      return
    }

    const payload =
      selectedDeck === 'custom'
        ? {
            deck: 'custom' as const,
            customDeck: {
              name: customDeckName.trim() || 'Eigene Metrik',
              values: parsedCustomValues,
            },
          }
        : { deck: selectedDeck }

    try {
      setIsCreating(true)
      const res = await fetch('/api/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        if ((res.status === 400 || res.status === 429 || res.status === 503) && typeof body?.error === 'string') {
          setError(body.error)
          return
        }
        throw new Error(`HTTP ${res.status}`)
      }
      const { gameId } = await res.json()
      enterGame(gameId)
    } catch (err) {
      setError('Zug konnte nicht bereitgestellt werden. Bitte nochmal versuchen.')
      console.error(err)
    } finally {
      setIsCreating(false)
    }
  }

  const handleJoinGame = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!nameMissing() && paramGameId) enterGame(paramGameId)
  }

  // Returning passengers with BOTH name and avatar saved skip the invite form automatically.
  useEffect(() => {
    if (paramGameId && localStorage.getItem('playerName')?.trim() && getStoredAvatar()) {
      navigate(`/game/${paramGameId}${parallaxSearch}`)
    }
  }, [paramGameId, parallaxSearch, navigate])

  const handleAvatarSelect = (id: AvatarId) => {
    setSelectedAvatar(id)
    saveStoredAvatar(id)
  }

  return (
    <SubwayScene
      stationIndex={initialStationIndex}
      revealed={false}
      ambientOnly
      parallaxEnabled={parallaxEnabled}
      className="min-h-screen w-full"
    >
      <div className="relative z-30 flex min-h-screen flex-col items-center justify-center p-4 py-8">
        <div className="w-full max-w-4xl">
          {/* Iconic Hamburg U-Bahn Enamel Station Header */}
          <div className="mb-5 text-center">
            <div className="mb-2.5 inline-flex items-center gap-2.5 rounded-xl border-2 border-slate-200/85 bg-[#0c2749]/95 px-4 py-1.5 shadow-[0_12px_35px_rgba(0,0,0,0.75)]">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#00529b] text-xl font-black text-white ring-2 ring-amber-400">
                U
              </span>
              <span className="rounded bg-amber-400 px-1.5 py-0.5 font-mono text-xs font-black text-slate-950">
                U3
              </span>
              <span className="font-mono text-xs font-bold tracking-widest text-amber-200 uppercase">
                Großbereich AB · HVV Sprint-Express
              </span>
            </div>

            <h1 className="text-4xl font-black tracking-tight text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.95)] sm:text-5xl">
              Fahrschein <span className="text-amber-400 led-text-amber">bitte!</span>
            </h1>
            <p className="mt-2.5 inline-block rounded-xl border border-slate-300/20 bg-[#050a14]/82 px-4 py-1.5 text-sm font-semibold text-slate-100 shadow-[0_8px_24px_rgba(0,0,0,0.75)] backdrop-blur-xs sm:text-base">
              Hamburger U-Bahn Sprint-Schätzung — einsteigen, entwerten, ab durch den Tunnel.
            </p>
          </div>

          {/* Main Diegetic Boarding Terminal */}
          <div className="subway-panel relative overflow-hidden rounded-2xl border border-slate-500/40 p-5 backdrop-blur-md sm:p-7">
            {/* Top crimson DT5 accent stripe */}
            <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-rose-700 via-amber-400 to-cyan-400" />

            {paramGameId && (
              <div className="mb-4 flex items-center gap-2.5 rounded-lg border border-cyan-400/40 bg-cyan-950/60 px-3.5 py-2.5 text-sm text-cyan-100">
                <span className="rounded bg-cyan-400 px-1.5 py-0.5 font-mono text-xs font-black text-slate-950">
                  ZUG {paramGameId}
                </span>
                <p>Du wurdest in diese Schätz-Fahrt eingeladen — wähle fix deinen Fahrgast!</p>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-red-400/50 bg-red-950/75 px-3.5 py-2.5 text-sm font-medium text-red-200"
              >
                {error}
              </div>
            )}

            <form onSubmit={paramGameId ? handleJoinGame : handleCreateGame}>
              {/* 5 Elaborate Hamburg ÖPNV Avatars */}
              <div className="mb-5">
                <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-xs font-bold tracking-wider text-amber-300 uppercase">
                    Wähle deinen Avatar
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    Bleibt in diesem Browser gespeichert
                  </span>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Avatar auswählen"
                  className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
                >
                  {AVATARS.map((avatar) => {
                    const isSelected = selectedAvatar === avatar.id
                    return (
                      <button
                        key={avatar.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={`${avatar.name} – ${avatar.role}`}
                        onClick={() => handleAvatarSelect(avatar.id)}
                        className={`group relative flex flex-col items-center rounded-xl border p-2 text-center transition-all duration-200 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400 ${
                          isSelected
                            ? 'scale-[1.03] border-amber-400 bg-slate-800/95 shadow-[0_0_24px_rgba(251,191,36,0.28)]'
                            : 'border-slate-700/80 bg-slate-900/75 hover:-translate-y-0.5 hover:border-slate-500 hover:bg-slate-800/80'
                        }`}
                      >
                        {isSelected && (
                          <span className="absolute left-1.5 top-1.5 z-10 rounded bg-amber-400 px-1 py-0.5 font-mono text-[9px] font-black text-slate-950 shadow-xs">
                            AKTIV
                          </span>
                        )}
                        <div className="relative mt-1 flex h-20 w-20 items-end justify-center sm:h-24 sm:w-22">
                          <div
                            aria-hidden="true"
                            className="absolute bottom-1 h-2.5 w-14 rounded-full bg-black/65 blur-[3px]"
                          />
                          <SubwayAvatar
                            avatar={avatar.id}
                            size="picker"
                            animated={isSelected}
                            voted={isSelected}
                            className="h-full w-full drop-shadow-[0_8px_12px_rgba(0,0,0,0.65)] transition-transform duration-200 group-hover:scale-105"
                          />
                        </div>
                        <span className="mt-1 text-xs font-extrabold leading-tight text-white">
                          {avatar.name}
                        </span>
                        <span className="mt-0.5 text-[10px] leading-tight text-slate-400">
                          {avatar.role}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* Selected character's witty one-liner */}
                <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-950/75 px-3 py-2 text-xs text-slate-200">
                  <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${activeAvatar.badgeClass}`}
                  >
                    {activeAvatar.role}
                  </span>
                  <span className="italic text-amber-100/95">{activeAvatar.tagline}</span>
                </div>
              </div>

              {/* Name & Optional Read-Only Zug-ID */}
              <div className={`mb-5 grid gap-3 ${paramGameId ? 'sm:grid-cols-3' : ''}`}>
                <div className={paramGameId ? 'sm:col-span-2' : ''}>
                  <label
                    htmlFor="playerName"
                    className="mb-1.5 block text-xs font-bold tracking-wider text-slate-300 uppercase"
                  >
                    Dein Name
                  </label>
                  <input
                    type="text"
                    id="playerName"
                    maxLength={24}
                    className="w-full rounded-lg border border-slate-600 bg-slate-950/90 px-3.5 py-2.5 text-sm font-medium text-white placeholder-slate-500 transition-colors focus:border-amber-400 focus:outline-hidden focus:ring-2 focus:ring-amber-400/35"
                    placeholder="z. B. Moin-Maren"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                  />
                </div>

                {paramGameId && (
                  <div>
                    <label
                      htmlFor="gameId"
                      className="mb-1.5 block text-xs font-bold tracking-wider text-slate-300 uppercase"
                    >
                      Zug-Nummer
                    </label>
                    <input
                      type="text"
                      id="gameId"
                      className="w-full rounded-lg border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 font-mono text-sm font-bold text-amber-300 focus:outline-hidden"
                      value={paramGameId}
                      readOnly
                    />
                  </div>
                )}
              </div>

              {/* Estimation Metric Selection when starting a new game */}
              {!paramGameId && (
                <div className="mb-5">
                  <span className="mb-2 block text-xs font-bold tracking-wider text-amber-300 uppercase">
                    Schätz-Metrik
                  </span>
                  <div
                    role="radiogroup"
                    aria-label="Schätz-Metrik auswählen"
                    className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                  >
                    {DECKS.map((deck) => {
                      const isSelected = selectedDeck === deck.id
                      return (
                        <button
                          key={deck.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          aria-label={`${deck.name} (${deck.preview})`}
                          onClick={() => setSelectedDeck(deck.id)}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400 ${
                            isSelected
                              ? 'border-amber-400 bg-amber-400/15 text-white shadow-[0_0_20px_rgba(251,191,36,0.2)]'
                              : 'border-slate-700/80 bg-slate-900/75 text-slate-300 hover:border-slate-500 hover:bg-slate-800/80'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold">{deck.name}</div>
                            <div className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                              {deck.preview}
                            </div>
                          </div>
                          {isSelected && (
                            <span className="shrink-0 rounded bg-amber-400 px-1.5 py-0.5 font-mono text-[9px] font-black text-slate-950">
                              AKTIV
                            </span>
                          )}
                        </button>
                      )
                    })}

                    <button
                      type="button"
                      role="radio"
                      aria-checked={selectedDeck === 'custom'}
                      aria-label="Eigene Metrik (Name & Werte)"
                      onClick={() => setSelectedDeck('custom')}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400 ${
                        selectedDeck === 'custom'
                          ? 'border-amber-400 bg-amber-400/15 text-white shadow-[0_0_20px_rgba(251,191,36,0.2)]'
                          : 'border-slate-700/80 bg-slate-900/75 text-slate-300 hover:border-slate-500 hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold">Eigene Metrik</div>
                        <div className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                          Name &amp; eigene Werte
                        </div>
                      </div>
                      {selectedDeck === 'custom' && (
                        <span className="shrink-0 rounded bg-amber-400 px-1.5 py-0.5 font-mono text-[9px] font-black text-slate-950">
                          AKTIV
                        </span>
                      )}
                    </button>
                  </div>

                  {selectedDeck === 'custom' && (
                    <div className="mt-2.5 rounded-xl border border-amber-400/35 bg-slate-950/75 p-3">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div>
                          <label
                            htmlFor="customDeckName"
                            className="mb-1 block text-[11px] font-bold tracking-wider text-slate-300 uppercase"
                          >
                            Metrik-Name
                          </label>
                          <input
                            type="text"
                            id="customDeckName"
                            maxLength={CUSTOM_DECK_MAX_NAME_LEN}
                            className="w-full rounded-lg border border-slate-600 bg-slate-900/90 px-3 py-2 text-xs font-medium text-white placeholder-slate-500 focus:border-amber-400 focus:outline-hidden focus:ring-2 focus:ring-amber-400/35"
                            placeholder="z. B. Tage oder Aufwand"
                            value={customDeckName}
                            onChange={(e) => setCustomDeckName(e.target.value)}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="customDeckValues"
                            className="mb-1 block text-[11px] font-bold tracking-wider text-slate-300 uppercase"
                          >
                            Werte (kommagetrennt)
                          </label>
                          <input
                            type="text"
                            id="customDeckValues"
                            className="w-full rounded-lg border border-slate-600 bg-slate-900/90 px-3 py-2 font-mono text-xs font-medium text-white placeholder-slate-500 focus:border-amber-400 focus:outline-hidden focus:ring-2 focus:ring-amber-400/35"
                            placeholder="z. B. 1, 2, 4, 8 oder Klein, Mittel, Groß"
                            value={customDeckValuesInput}
                            onChange={(e) => setCustomDeckValuesInput(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                        <span className="font-mono text-[10px] uppercase text-slate-400">Vorschau:</span>
                        {parsedCustomValues.length > 0 ? (
                          <>
                            {parsedCustomValues.map((val) => (
                              <span
                                key={String(val)}
                                className="rounded border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200"
                              >
                                {val}
                              </span>
                            ))}
                            <span className="rounded border border-slate-600 bg-slate-800/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                              ?
                            </span>
                            <span className="rounded border border-slate-600 bg-slate-800/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                              ☕
                            </span>
                          </>
                        ) : (
                          <span>Mindestens 2 Werte eingeben (? und ☕ werden ergänzt)</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              {paramGameId ? (
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="submit"
                    className="flex-1 cursor-pointer rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 px-5 py-3 text-sm font-black tracking-wide text-slate-950 uppercase shadow-[0_8px_24px_rgba(245,158,11,0.35)] transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
                    disabled={isCreating}
                  >
                    In diesen Zug einsteigen
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateGame}
                    className="cursor-pointer rounded-xl border border-slate-600 bg-slate-800/80 px-4 py-3 text-sm font-bold text-slate-200 transition-colors hover:border-slate-400 hover:bg-slate-700 disabled:opacity-50"
                    disabled={isCreating}
                  >
                    {isCreating ? 'Wird bereitgestellt…' : 'Neuen Zug starten'}
                  </button>
                </div>
              ) : (
                <button
                  type="submit"
                  className="w-full cursor-pointer rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 px-5 py-3 text-sm font-black tracking-wide text-slate-950 uppercase shadow-[0_8px_24px_rgba(245,158,11,0.35)] transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
                  disabled={isCreating}
                >
                  {isCreating ? 'Zug fährt ein…' : 'Neuen Zug starten'}
                </button>
              )}
            </form>
          </div>
        </div>
      </div>
    </SubwayScene>
  )
}

export default HomePage
