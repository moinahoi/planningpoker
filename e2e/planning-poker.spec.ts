import { test, expect, type Browser, type Page } from '@playwright/test'

// Every user gets an own browser context: own localStorage, own socket.
async function newUser(browser: Browser) {
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] })
  return context.newPage()
}

async function createGame(page: Page, name: string, avatarName?: string) {
  await page.goto('/')
  if (avatarName) {
    await page.getByRole('radio', { name: new RegExp(avatarName) }).click()
  }
  await page.getByLabel('Dein Name').fill(name)
  await page.getByRole('button', { name: 'Neuen Zug starten' }).click()
  await expect(page).toHaveURL(/\/game\/[\w-]{6}$/)
  await expect(page.getByText('(Du)')).toBeVisible()
  return page.url().split('/game/')[1]
}

async function joinViaInvite(page: Page, gameId: string, name: string, avatarName?: string) {
  await page.goto(`/invite/${gameId}`)
  await expect(page.getByText(/eingeladen/)).toBeVisible()
  await expect(page.getByLabel('Zug-Nummer')).toHaveValue(gameId)
  if (avatarName) {
    await page.getByRole('radio', { name: new RegExp(avatarName) }).click()
  }
  await page.getByLabel('Dein Name').fill(name)
  await page.getByRole('button', { name: 'In diesen Zug einsteigen' }).click()
  await expect(page).toHaveURL(`/game/${gameId}`)
  await expect(page.getByText('(Du)')).toBeVisible()
}

// The integrated seat (ticket + avatar + enamel nameplate) of a passenger inside the wagon.
const seat = (page: Page, name: string) =>
  page.getByTestId('player-seat').filter({ hasText: name })
const pickCard = (page: Page, card: string) =>
  page.getByRole('button', { name: card, exact: true }).click()

async function twoPlayerGame(browser: Browser) {
  const alice = await newUser(browser)
  const bob = await newUser(browser)
  const gameId = await createGame(alice, 'Alice', 'Biep-Bernd')
  await joinViaInvite(bob, gameId, 'Bob', 'Rocco Rotier')
  for (const page of [alice, bob]) {
    await expect(seat(page, 'Alice')).toBeVisible()
    await expect(seat(page, 'Bob')).toBeVisible()
  }
  return { alice, bob, gameId }
}

test('two users estimate a story: pick, close doors & ride tunnel, arrive at next station', async ({ browser }) => {
  const { alice, bob } = await twoPlayerGame(browser)
  await expect(seat(alice, 'Alice')).toContainText('(Du)')
  await expect(seat(bob, 'Bob')).toContainText('(Du)')
  const initialStation = (await alice.getByRole('heading', { level: 1 }).textContent())?.trim() ?? ''
  expect(initialStation.length).toBeGreaterThan(0)
  await expect(bob.getByRole('heading', { name: initialStation })).toBeVisible()
  await expect(alice.getByText('Fahrkarten entwerten!')).toBeVisible()

  // Chosen avatars are synced to both clients
  await expect(seat(bob, 'Alice').locator('svg[data-avatar="aztec"]')).toBeVisible()
  await expect(seat(alice, 'Bob').locator('svg[data-avatar="spinner"]')).toBeVisible()

  // Alice stamps her ticket: Bob sees that she voted, but not what
  await pickCard(alice, '5')
  await expect(seat(bob, 'Alice')).toContainText('?')
  await expect(seat(bob, 'Alice')).not.toContainText('5')
  await expect(bob.getByRole('button', { name: 'Türen schließen & aufdecken' })).toBeVisible()

  // Bob votes and triggers departure; both see countdown, then the tunnel average
  await pickCard(bob, '8')
  await expect(seat(alice, 'Bob')).toContainText('?')
  await bob.getByRole('button', { name: 'Türen schließen & aufdecken' }).click()
  await expect(alice.locator('div.animate-pulse')).toHaveText(/^[1-3]$/)

  for (const page of [alice, bob]) {
    await expect(page.getByTestId('tunnel-average')).toHaveText('6.5', { timeout: 6000 })
    await expect(page.getByText('Durchschnitt')).toBeVisible()
    await expect(seat(page, 'Alice')).toContainText('5')
    await expect(seat(page, 'Bob')).toContainText('8')
    await expect(page.getByRole('button', { name: '13', exact: true })).toBeDisabled()
  }

  // Next station resets votes and advances everyone to the next Hamburg station
  await alice.getByRole('button', { name: /Nächste Station/ }).click()
  await expect(alice.getByText('Fahrkarten entwerten!')).toBeVisible()
  await expect(alice.getByRole('heading', { level: 1 })).not.toHaveText('Im Tunnel…')
  await expect(alice.getByRole('heading', { level: 1 })).not.toHaveText(initialStation)
  const nextStation = (await alice.getByRole('heading', { level: 1 }).textContent())?.trim() ?? ''
  expect(nextStation.length).toBeGreaterThan(0)
  for (const page of [alice, bob]) {
    await expect(page.getByRole('heading', { name: nextStation })).toBeVisible()
    await expect(page.getByText('Fahrkarten entwerten!')).toBeVisible()
    await expect(page.getByTestId('tunnel-average')).toBeHidden()
    await expect(page.getByRole('button', { name: '13', exact: true })).toBeEnabled()
  }
})

test('? and coffee tickets do not count towards the average', async ({ browser }) => {
  const { alice, bob } = await twoPlayerGame(browser)
  await pickCard(alice, '3')
  await pickCard(bob, '☕')
  await alice.getByRole('button', { name: 'Türen schließen & aufdecken' }).click()
  await expect(bob.getByTestId('tunnel-average')).toHaveText('3.0', { timeout: 6000 })
  await expect(seat(alice, 'Bob')).toContainText('☕')
})

test('a player can change their ticket before departure', async ({ browser }) => {
  const { alice, bob } = await twoPlayerGame(browser)
  await pickCard(alice, '2')
  await pickCard(alice, '21')
  await pickCard(bob, '1')
  await expect(seat(alice, 'Bob')).toContainText('?')
  await bob.getByRole('button', { name: 'Türen schließen & aufdecken' }).click()
  await expect(bob.getByTestId('tunnel-average')).toHaveText('11.0', { timeout: 6000 })
})

test('selected avatar persists in localStorage for future games and reloads', async ({ browser }) => {
  const alice = await newUser(browser)
  const bob = await newUser(browser)
  const gameId = await createGame(alice, 'Alice', 'Münz-Manni')
  await expect(seat(alice, 'Alice').locator('svg[data-avatar="automat"]')).toBeVisible()
  await joinViaInvite(bob, gameId, 'Bob', 'Undercover-Uwe')

  // Simulate returning later to start a brand-new game in the same browser
  await alice.goto('/')
  await expect(alice.getByLabel('Dein Name')).toHaveValue('Alice')
  await expect(alice.getByRole('radio', { name: /Münz-Manni/ })).toHaveAttribute('aria-checked', 'true')
  await alice.getByRole('button', { name: 'Neuen Zug starten' }).click()
  await expect(alice).toHaveURL(/\/game\/[\w-]{6}$/)
  await expect(seat(alice, 'Alice').locator('svg[data-avatar="automat"]')).toBeVisible()
  const nextGameId = alice.url().split('/game/')[1]

  // Returning player joining a new session via invite link skips the form with persisted avatar
  await bob.goto(`/invite/${nextGameId}`)
  await expect(bob).toHaveURL(`/game/${nextGameId}`)
  await expect(seat(bob, 'Bob').locator('svg[data-avatar="kontrolleur"]')).toBeVisible()
  await expect(seat(alice, 'Bob').locator('svg[data-avatar="kontrolleur"]')).toBeVisible()
})

test('invite button copies a working invite link', async ({ browser }) => {
  const alice = await newUser(browser)
  const gameId = await createGame(alice, 'Alice')
  await alice.getByRole('button', { name: 'Einladen' }).click()
  await expect(alice.getByRole('button', { name: 'Kopiert!' })).toBeVisible()
  const link = await alice.evaluate(() => navigator.clipboard.readText())
  expect(link).toMatch(new RegExp(`/invite/${gameId}$`))

  const bob = await newUser(browser)
  await bob.goto(link)
  await bob.getByLabel('Dein Name').fill('Bob')
  await bob.getByRole('button', { name: 'In diesen Zug einsteigen' }).click()
  await expect(seat(alice, 'Bob')).toBeVisible()
})

test('opening a copied /game/:id link in a fresh browser preserves the game id during onboarding', async ({ browser }) => {
  const alice = await newUser(browser)
  const gameId = await createGame(alice, 'Alice')

  const bob = await newUser(browser)
  await bob.goto(`/game/${gameId}`)
  await expect(bob).toHaveURL(`/invite/${gameId}`)
  await expect(bob.getByLabel('Zug-Nummer')).toHaveValue(gameId)
  await bob.getByRole('radio', { name: /Rocco Rotier/ }).click()
  await bob.getByLabel('Dein Name').fill('Bob')
  await bob.getByRole('button', { name: 'In diesen Zug einsteigen' }).click()
  await expect(bob).toHaveURL(`/game/${gameId}`)
  await expect(seat(alice, 'Bob')).toBeVisible()
})

test('a player who closes the tab disappears for the others', async ({ browser }) => {
  const { alice, bob } = await twoPlayerGame(browser)
  await bob.context().close()
  await expect(seat(alice, 'Bob')).toBeHidden()
  await expect(seat(alice, 'Alice')).toBeVisible()
})

test('a player who clicks "Neuer Zug" leaves the game for the others', async ({ browser }) => {
  const { alice, bob } = await twoPlayerGame(browser)
  await bob.getByRole('button', { name: 'Neuer Zug' }).click()
  await expect(bob).toHaveURL('/')
  await expect(seat(alice, 'Bob')).toBeHidden()
})

test('reloading keeps the player in the game without duplicates', async ({ browser }) => {
  const { alice, bob } = await twoPlayerGame(browser)
  await bob.reload()
  await expect(bob.getByText('(Du)')).toBeVisible()
  await expect(seat(alice, 'Bob')).toHaveCount(1)
  await expect(seat(bob, 'Alice')).toBeVisible()
})

test('an unknown game shows an error and leads back home', async ({ browser }) => {
  const page = await newUser(browser)
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('playerName', 'Alice'))
  await page.goto('/game/nope00')
  await expect(page.getByText('Zug nicht gefunden')).toBeVisible()
  await page.getByRole('button', { name: 'Zurück zum Bahnsteig' }).click()
  await expect(page.getByRole('button', { name: 'Neuen Zug starten' })).toBeVisible()
})

test('creating a game requires a name', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Neuen Zug starten' }).click()
  await expect(page.getByText('Bitte gib zuerst deinen Namen ein.')).toBeVisible()
  await expect(page).toHaveURL('/')
})

test('shows the app version on every page', async ({ browser }) => {
  const version = /^v\d+\.\d+\.\d+/
  const page = await newUser(browser)
  await page.goto('/')
  await expect(page.getByText(version)).toBeVisible()
  await createGame(page, 'Alice')
  await expect(page.getByText(version)).toBeVisible()
})

test('unknown routes redirect home', async ({ page }) => {
  await page.goto('/does/not/exist')
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('button', { name: 'Neuen Zug starten' })).toBeVisible()
})

test('players can throw preset and palette emojis by hovering another player', async ({ browser }) => {
  const { alice, bob } = await twoPlayerGame(browser)

  await seat(alice, 'Bob').hover()
  await expect(alice.getByTestId('emoji-launcher')).toBeVisible()

  await alice.getByRole('button', { name: 'Throw 🚀 at Bob' }).click()
  for (const page of [alice, bob]) {
    await expect(page.getByTestId('thrown-emoji').first()).toHaveText('🚀')
  }

  await alice.getByRole('button', { name: 'More emojis' }).click()
  await alice.getByLabel('Search emojis').fill('unicorn')
  await alice.getByRole('button', { name: 'Emoji 🦄' }).click()
  await expect(alice.getByRole('dialog', { name: 'Emoji palette' })).toBeHidden()
  for (const page of [alice, bob]) {
    await expect(page.getByTestId('thrown-emoji').filter({ hasText: '🦄' })).toBeVisible()
  }

  for (const page of [alice, bob]) {
    await expect(page.getByTestId('thrown-emoji')).toHaveCount(0, { timeout: 6000 })
  }
})

test('creating a game with T-Shirt sizes lets players vote S/M/L/XL and shows Tendenz', async ({ browser }) => {
  const alice = await newUser(browser)
  const bob = await newUser(browser)

  await alice.goto('/')
  await alice.getByRole('radio', { name: /T-Shirt-Größen/ }).click()
  await alice.getByLabel('Dein Name').fill('Alice')
  await alice.getByRole('button', { name: 'Neuen Zug starten' }).click()
  await expect(alice).toHaveURL(/\/game\/[\w-]{6}$/)
  const gameId = alice.url().split('/game/')[1]

  await joinViaInvite(bob, gameId, 'Bob', 'Señor Frozen')
  await expect(seat(alice, 'Bob').locator('svg[data-avatar="frozen"]')).toBeVisible()

  await pickCard(alice, 'S')
  await pickCard(bob, 'L')
  await alice.getByRole('button', { name: 'Türen schließen & aufdecken' }).click()

  for (const page of [alice, bob]) {
    await expect(page.getByTestId('tunnel-average')).toHaveText('M', { timeout: 6000 })
    await expect(page.getByText('Tendenz')).toBeVisible()
  }
})
