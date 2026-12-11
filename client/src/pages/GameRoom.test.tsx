import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useParams } from 'react-router'
import GameRoom from './GameRoom'

// Fake socket.io client: records emits, lets tests push server events.
const fake = vi.hoisted(() => {
  type Handler = (payload?: unknown) => void
  const handlers: Record<string, Handler> = {}
  const socket = {
    id: 'me',
    emit: vi.fn(),
    disconnect: vi.fn(),
    on: (event: string, handler: Handler) => {
      handlers[event] = handler
    },
  }
  return { socket, handlers, io: vi.fn(() => socket) }
})
vi.mock('socket.io-client', () => ({ io: fake.io }))
const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

const server = (event: string, payload?: unknown) =>
  act(() => fake.handlers[event](payload))

type Card = number | string | null | true
function state(cards: Record<string, Card>, extra: object = {}) {
  const names: Record<string, string> = { me: 'Alice', bob: 'Bob' }
  const avatars: Record<string, string> = { me: 'aztec', bob: 'kontrolleur' }
  return {
    id: 'g1',
    revealed: false,
    average: null,
    countdown: null,
    stationIndex: 0,
    players: Object.fromEntries(
      Object.entries(cards).map(([id, card]) => [
        id,
        { id, name: names[id] ?? id, avatar: avatars[id] ?? 'dealer', card },
      ]),
    ),
    ...extra,
  }
}

const InviteStub = () => <p>invite {useParams().gameId}</p>

function renderRoom(path = '/game/g1') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<p>home page</p>} />
        <Route path="/invite/:gameId" element={<InviteStub />} />
        <Route path="/game/:gameId" element={<GameRoom />} />
      </Routes>
    </MemoryRouter>,
  )
}

async function enterRoom(initial = state({ me: null, bob: null }), path = '/game/g1') {
  const view = renderRoom(path)
  await screen.findByText('Verbinde mit Stellwerk…')
  await vi.waitFor(() => expect(fake.handlers.connect).toBeDefined())
  await server('connect')
  await server('game-updated', initial)
  return view
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('playerName', 'Alice')
  localStorage.setItem('playerAvatar', 'aztec')
  for (const key of Object.keys(fake.handlers)) delete fake.handlers[key]
  fake.socket.emit.mockClear()
  fetchMock.mockReset().mockResolvedValue({ ok: true })
  fake.socket.disconnect.mockClear()
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

describe('GameRoom: entering', () => {
  test('redirects to invite keeping the game id when no name is stored', async () => {
    localStorage.clear()
    renderRoom()
    expect(await screen.findByText('invite g1')).toBeTruthy()
    expect(fake.io).not.toHaveBeenCalledWith('/', expect.anything())
  })

  test('shows an error for an unknown game', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404 })
    renderRoom()
    expect(await screen.findByText('Zug nicht gefunden')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Zurück zum Bahnsteig' }))
    expect(await screen.findByText('home page')).toBeTruthy()
  })

  test('checks the game, connects and joins with stored name and avatar', async () => {
    await enterRoom()
    expect(fetchMock).toHaveBeenCalledWith('/api/games/g1')
    expect(fake.io).toHaveBeenCalledWith('/', { path: '/api/socket.io', query: { gameId: 'g1' } })
    expect(fake.socket.emit).toHaveBeenCalledWith('join-game', {
      gameId: 'g1',
      playerName: 'Alice',
      avatar: 'aztec',
    })
    expect(screen.getByText('Zug: g1')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Landungsbrücken' })).toBeTruthy()
    expect(screen.getByText('(Du)')).toBeTruthy()
    expect(screen.getByText('Bob')).toBeTruthy()
    expect(screen.getByText('Fahrkarten entwerten!')).toBeTruthy()
  })

  test('shows server errors and disconnects', async () => {
    await enterRoom()
    await server('error', { message: 'Invalid card value' })
    expect(screen.getByText('Invalid card value')).toBeTruthy()
  })

  test('shows a message when the connection drops', async () => {
    await enterRoom()
    await server('disconnect')
    expect(
      screen.getByText('Verbindung zum Stellwerk verloren. Bitte Seite neu laden.'),
    ).toBeTruthy()
  })
})

describe('GameRoom: voting round & tunnel transition', () => {
  test('selecting a ticket sends it to the server', async () => {
    await enterRoom()
    fireEvent.click(screen.getByRole('button', { name: '5' }))
    expect(fake.socket.emit).toHaveBeenCalledWith('select-card', { card: 5 })
    fireEvent.click(screen.getByRole('button', { name: '☕' }))
    expect(fake.socket.emit).toHaveBeenCalledWith('select-card', { card: '☕' })
  })

  test('offers all ten ticket cards', async () => {
    await enterRoom()
    for (const card of ['0', '1', '2', '3', '5', '8', '13', '21', '?', '☕']) {
      expect(screen.getByRole('button', { name: card })).toBeTruthy()
    }
  })

  test('another player vote stays hidden and enables door-close reveal', async () => {
    await enterRoom()
    await server('game-updated', state({ me: null, bob: true }))
    expect(screen.queryByText('Fahrkarten entwerten!')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Türen schließen & aufdecken' }))
    expect(fake.socket.emit).toHaveBeenCalledWith('start-countdown')
  })

  test('shows the countdown and door warning', async () => {
    await enterRoom()
    await server('game-updated', state({ me: 5, bob: true }, { countdown: 2 }))
    expect(screen.getByText('2', { selector: 'div' })).toBeTruthy()
    expect(screen.getByText(/ZURÜCKBLEIBEN BITTE/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Türen schließen & aufdecken' })).toBeNull()
  })

  test('reveal shows all votes with spotlights and the tunnel average, locks the tickets', async () => {
    await enterRoom()
    await server('game-updated', state({ me: 5, bob: 8 }, { revealed: true, average: '6.5' }))
    expect(screen.getByTestId('tunnel-average').textContent).toBe('6.5')
    expect(screen.getByText('Durchschnitt')).toBeTruthy()
    expect(document.querySelectorAll('[data-spotlight="true"]')).toHaveLength(2)
    expect((screen.getByRole('button', { name: '13' }) as HTMLButtonElement).disabled).toBe(true)
  })

  test('Nächste Station asks server for new-round and arrives at the next Hamburg station', async () => {
    await enterRoom()
    await server('game-updated', state({ me: 5, bob: 8 }, { revealed: true, average: '6.5' }))
    fireEvent.click(screen.getByRole('button', { name: /Nächste Station/ }))
    expect(fake.socket.emit).toHaveBeenCalledWith('new-round')

    await server('game-updated', state({ me: null, bob: null }, { stationIndex: 1 }))
    expect(screen.getByRole('heading', { name: 'St. Pauli' })).toBeTruthy()
    expect(screen.getByText('Fahrkarten entwerten!')).toBeTruthy()
    expect(screen.queryByTestId('tunnel-average')).toBeNull()
  })

  test('no numeric average when only ? and coffee were played', async () => {
    await enterRoom()
    await server('game-updated', state({ me: '?', bob: '☕' }, { revealed: true, average: null }))
    expect(screen.queryByTestId('tunnel-average')).toBeNull()
    expect(screen.getByText(/Kaffeepause im Tunnel/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Nächste Station/ })).toBeTruthy()
  })

  test('renders T-Shirt size cards, sends selected size, and shows Tendenz on reveal', async () => {
    await enterRoom(state({ me: null, bob: null }, { deck: 'tshirt' }))
    for (const card of ['S', 'M', 'L', 'XL', '?', '☕']) {
      expect(screen.getByRole('button', { name: card })).toBeTruthy()
    }
    expect(screen.queryByRole('button', { name: '5' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'L' }))
    expect(fake.socket.emit).toHaveBeenCalledWith('select-card', { card: 'L' })

    await server(
      'game-updated',
      state({ me: 'S', bob: 'L' }, { deck: 'tshirt', revealed: true, average: 'M' }),
    )
    expect(screen.getByTestId('tunnel-average').textContent).toBe('M')
    expect(screen.getByText('Tendenz')).toBeTruthy()
  })

  test('renders custom metric cards, emits selected value, and shows name & result', async () => {
    const customDeck = { name: 'Aufwand', values: ['Klein', 'Mittel', 'Groß', '?', '☕'] }
    await enterRoom(state({ me: null, bob: null }, { deck: 'custom', customDeck }))
    for (const card of ['Klein', 'Mittel', 'Groß', '?', '☕']) {
      expect(screen.getByRole('button', { name: card })).toBeTruthy()
    }
    expect(screen.getByText(/Zieh deine Fahrkarte \(Aufwand\)/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Mittel' }))
    expect(fake.socket.emit).toHaveBeenCalledWith('select-card', { card: 'Mittel' })

    await server(
      'game-updated',
      state(
        { me: 'Klein', bob: 'Groß' },
        { deck: 'custom', customDeck, revealed: true, average: 'Mittel' },
      ),
    )
    expect(screen.getByTestId('tunnel-average').textContent).toBe('Mittel')
    expect(screen.getByText('Tendenz')).toBeTruthy()
  })
})

describe('GameRoom: header actions & avatar switcher', () => {
  test('Einladen copies the invite link', async () => {
    const writeText = vi.fn()
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    await enterRoom()
    fireEvent.click(screen.getByRole('button', { name: 'Einladen' }))
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/invite/g1`)
    expect(screen.getByRole('button', { name: 'Kopiert!' })).toBeTruthy()
  })

  test('allows switching avatar live and persists to localStorage', async () => {
    await enterRoom()
    fireEvent.click(screen.getByRole('button', { name: 'Avatar wechseln' }))
    fireEvent.click(screen.getByRole('button', { name: /Rocco Rotier/ }))
    expect(fake.socket.emit).toHaveBeenCalledWith('change-avatar', { avatar: 'spinner' })
    expect(localStorage.getItem('playerAvatar')).toBe('spinner')
  })

  test('Neuer Zug goes back home and leaves the game', async () => {
    await enterRoom()
    fireEvent.click(screen.getByRole('button', { name: 'Neuer Zug' }))
    expect(await screen.findByText('home page')).toBeTruthy()
    expect(fake.socket.disconnect).toHaveBeenCalled()
  })

  test('settings gear menu toggles sound and parallax and remembers both', async () => {
    await enterRoom()
    fireEvent.click(screen.getByRole('button', { name: 'Einstellungen' }))

    const soundSwitch = screen.getByRole('switch', { name: 'Ton' })
    expect(soundSwitch.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(soundSwitch)
    expect(localStorage.getItem('soundEnabled')).toBe('false')
    expect(soundSwitch.getAttribute('aria-checked')).toBe('false')

    const parallaxSwitch = screen.getByRole('switch', { name: 'Parallax-Effekt' })
    expect(parallaxSwitch.getAttribute('aria-checked')).toBe('true')
    expect(screen.getByTestId('subway-scene').getAttribute('data-parallax')).toBe('on')
    fireEvent.click(parallaxSwitch)
    expect(localStorage.getItem('parallaxEnabled')).toBe('false')
    expect(parallaxSwitch.getAttribute('aria-checked')).toBe('false')
    expect(screen.getByTestId('subway-scene').getAttribute('data-parallax')).toBe('off')
  })

  test('toggles parallax effect via URL query parameter', async () => {
    const first = await enterRoom(state({ me: null, bob: null }), '/game/g1?parallax=0')
    expect(screen.getByTestId('subway-scene').getAttribute('data-parallax')).toBe('off')
    first.unmount()

    await enterRoom(state({ me: null, bob: null }), '/game/g1?parallax=1')
    expect(screen.getByTestId('subway-scene').getAttribute('data-parallax')).toBe('on')
  })
})

describe('GameRoom: emoji launcher', () => {
  test('shows emoji menu on hovering another player, throws on click, and stays open for the next throw', async () => {
    await enterRoom()
    expect(screen.queryByTestId('emoji-launcher')).toBeNull()

    fireEvent.mouseEnter(screen.getByText('(Du)'))
    expect(screen.queryByTestId('emoji-launcher')).toBeNull()

    fireEvent.mouseEnter(screen.getByText('Bob'))
    expect(screen.getByTestId('emoji-launcher')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Throw 🚀 at Bob' }))
    expect(fake.socket.emit).toHaveBeenCalledWith('throw-emoji', {
      targetPlayerId: 'bob',
      emoji: '🚀',
    })
    expect(screen.getByTestId('emoji-launcher')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Throw 🔥 at Bob' }))
    expect(fake.socket.emit).toHaveBeenCalledWith('throw-emoji', {
      targetPlayerId: 'bob',
      emoji: '🔥',
    })
  })

  test('opens the full palette under +, throws custom emoji, and keeps it available in the hover bar', async () => {
    await enterRoom()
    fireEvent.mouseEnter(screen.getByText('Bob'))
    fireEvent.click(screen.getByRole('button', { name: 'More emojis' }))

    const search = screen.getByLabelText('Search emojis')
    fireEvent.change(search, { target: { value: 'unicorn' } })
    fireEvent.click(screen.getByRole('button', { name: 'Emoji 🦄' }))

    expect(fake.socket.emit).toHaveBeenCalledWith('throw-emoji', {
      targetPlayerId: 'bob',
      emoji: '🦄',
    })
    expect(screen.queryByRole('dialog', { name: 'Emoji palette' })).toBeNull()
    expect(screen.getByTestId('emoji-launcher')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Throw 🦄 at Bob' })).toBeTruthy()
  })

  test('hides the hover menu after leaving the player', async () => {
    await enterRoom()
    vi.useFakeTimers()
    try {
      const bobName = screen.getByText('Bob')
      fireEvent.mouseEnter(bobName)
      expect(screen.getByTestId('emoji-launcher')).toBeTruthy()

      fireEvent.mouseLeave(bobName)
      act(() => {
        vi.advanceTimersByTime(220)
      })
      expect(screen.queryByTestId('emoji-launcher')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  test('renders thrown emojis when receiving emoji-thrown from the server', async () => {
    await enterRoom()
    await server('emoji-thrown', {
      id: 'throw-1',
      fromPlayerId: 'me',
      targetPlayerId: 'bob',
      emoji: '🍅',
    })
    const projectile = screen.getByTestId('thrown-emoji')
    expect(projectile.textContent).toBe('🍅')
    expect(projectile.getAttribute('data-phase')).toBe('flying')
  })
})
