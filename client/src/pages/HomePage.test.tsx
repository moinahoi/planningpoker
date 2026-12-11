import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useParams } from 'react-router'
import { AVATARS } from '../data/hamburgTransit'
import HomePage from './HomePage'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)
const respond = (body: unknown, ok = true) =>
  fetchMock.mockResolvedValue({ ok, status: ok ? 200 : 500, json: async () => body })

const GameStub = () => <p>game room {useParams().gameId}</p>

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/invite/:gameId" element={<HomePage />} />
        <Route path="/game/:gameId" element={<GameStub />} />
      </Routes>
    </MemoryRouter>,
  )
}

const typeName = (name: string) =>
  fireEvent.change(screen.getByLabelText('Dein Name'), { target: { value: name } })

beforeEach(() => {
  localStorage.clear()
  fetchMock.mockReset()
})

describe('HomePage: create game', () => {
  test('shows title, all avatars, metric options, name field, and create button', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { name: /Fahrschein bitte!/ })).toBeTruthy()
    const avatarGroup = screen.getByRole('radiogroup', { name: 'Avatar auswählen' })
    expect(within(avatarGroup).getAllByRole('radio')).toHaveLength(AVATARS.length)
    const metricGroup = screen.getByRole('radiogroup', { name: 'Schätz-Metrik auswählen' })
    expect(within(metricGroup).getAllByRole('radio')).toHaveLength(3)
    expect(screen.queryByLabelText('Zug-Nummer')).toBeNull()
    expect(screen.getByRole('button', { name: 'Neuen Zug starten' })).toBeTruthy()
  })

  test('requires a name', () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('button', { name: 'Neuen Zug starten' }))
    expect(screen.getByText('Bitte gib zuerst deinen Namen ein.')).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('creates a game, persists name and selected avatar, and opens the room', async () => {
    respond({ gameId: 'abc123' })
    renderAt('/')
    fireEvent.click(screen.getByRole('radio', { name: /Biep-Bernd/ }))
    typeName('Alice')
    fireEvent.click(screen.getByRole('button', { name: 'Neuen Zug starten' }))

    expect(await screen.findByText('game room abc123')).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledWith('/api/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deck: 'fibonacci' }),
    })
    expect(localStorage.getItem('playerName')).toBe('Alice')
    expect(localStorage.getItem('playerAvatar')).toBe('aztec')
  })

  test('allows selecting T-Shirt sizes metric when creating a game', async () => {
    respond({ gameId: 'ts1234', deck: 'tshirt' })
    renderAt('/')
    fireEvent.click(screen.getByRole('radio', { name: /T-Shirt-Größen/ }))
    typeName('Alice')
    fireEvent.click(screen.getByRole('button', { name: 'Neuen Zug starten' }))

    expect(await screen.findByText('game room ts1234')).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledWith('/api/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deck: 'tshirt' }),
    })
  })

  test('validates and creates a game with a custom metric (name and values)', async () => {
    respond({ gameId: 'cu1234', deck: 'custom' })
    renderAt('/')
    fireEvent.click(screen.getByRole('radio', { name: /Eigene Metrik/ }))
    typeName('Alice')
    fireEvent.change(screen.getByLabelText('Metrik-Name'), { target: { value: 'Aufwand' } })
    fireEvent.change(screen.getByLabelText('Werte (kommagetrennt)'), { target: { value: 'Klein' } })
    fireEvent.click(screen.getByRole('button', { name: 'Neuen Zug starten' }))

    expect(screen.getByText(/mindestens 2 Werte/)).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Werte (kommagetrennt)'), {
      target: { value: 'Klein, Mittel, Groß' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Neuen Zug starten' }))

    expect(await screen.findByText('game room cu1234')).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledWith('/api/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deck: 'custom',
        customDeck: { name: 'Aufwand', values: ['Klein', 'Mittel', 'Groß'] },
      }),
    })
  })

  test('restores saved name and avatar on a later visit', () => {
    localStorage.setItem('playerName', 'Maren')
    localStorage.setItem('playerAvatar', 'spinner')
    renderAt('/')
    expect((screen.getByLabelText('Dein Name') as HTMLInputElement).value).toBe('Maren')
    expect(
      screen.getByRole('radio', { name: /Rocco Rotier/ }).getAttribute('aria-checked'),
    ).toBe('true')
  })

  test.each([
    ['is unreachable', () => fetchMock.mockRejectedValue(new Error('down'))],
    ['answers with an error', () => respond({}, false)],
  ])('shows an error when the server %s', async (_, setup) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    setup()
    renderAt('/')
    typeName('Alice')
    fireEvent.click(screen.getByRole('button', { name: 'Neuen Zug starten' }))

    expect(
      await screen.findByText('Zug konnte nicht bereitgestellt werden. Bitte nochmal versuchen.'),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Neuen Zug starten' })).toBeTruthy()
  })
})

describe('HomePage: invite link', () => {
  test('shows the invite banner with a read-only game id', () => {
    renderAt('/invite/xyz789')
    expect(screen.getByText(/eingeladen/)).toBeTruthy()
    const gameId = screen.getByLabelText('Zug-Nummer') as HTMLInputElement
    expect(gameId.value).toBe('xyz789')
    expect(gameId.readOnly).toBe(true)
  })

  test('requires a name to join', () => {
    renderAt('/invite/xyz789')
    fireEvent.submit(screen.getByRole('button', { name: 'In diesen Zug einsteigen' }))
    expect(screen.getByText('Bitte gib zuerst deinen Namen ein.')).toBeTruthy()
  })

  test('joins the game with chosen name and avatar', async () => {
    renderAt('/invite/xyz789')
    fireEvent.click(screen.getByRole('radio', { name: /Münz-Manni/ }))
    typeName('Bob')
    fireEvent.click(screen.getByRole('button', { name: 'In diesen Zug einsteigen' }))

    expect(await screen.findByText('game room xyz789')).toBeTruthy()
    expect(localStorage.getItem('playerName')).toBe('Bob')
    expect(localStorage.getItem('playerAvatar')).toBe('automat')
  })

  test('skips the form when both name and avatar are already stored', async () => {
    localStorage.setItem('playerName', 'Bob')
    localStorage.setItem('playerAvatar', 'kontrolleur')
    renderAt('/invite/xyz789')
    expect(await screen.findByText('game room xyz789')).toBeTruthy()
  })

  test('stays on invite form when returning user has a name but no avatar chosen yet', () => {
    localStorage.setItem('playerName', 'Bob')
    renderAt('/invite/xyz789')
    expect((screen.getByLabelText('Dein Name') as HTMLInputElement).value).toBe('Bob')
    expect(screen.getByRole('button', { name: 'In diesen Zug einsteigen' })).toBeTruthy()
  })

  test('can still create a new game instead', async () => {
    respond({ gameId: 'new111' })
    renderAt('/invite/xyz789')
    typeName('Bob')
    fireEvent.click(screen.getByRole('button', { name: 'Neuen Zug starten' }))
    expect(await screen.findByText('game room new111')).toBeTruthy()
  })
})
