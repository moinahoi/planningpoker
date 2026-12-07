// Plays a real 4-player round against the running app and composes docs/header.png.
// Run with: npm run screenshot
import { test, expect, type Page } from '@playwright/test'
import path from 'node:path'

const OUTPUT = path.join(__dirname, '..', 'docs', 'header.png')
const VIEWPORT = { width: 1120, height: 680 }

const seat = (page: Page, name: string) =>
  page.getByTestId('player-seat').filter({ hasText: name })
const pick = (page: Page, card: string) =>
  page.getByRole('button', { name: card, exact: true }).click()

async function shoot(page: Page) {
  await page.mouse.move(0, 0) // no hover effects
  return (await page.screenshot()).toString('base64')
}

test('README header image', async ({ browser }) => {
  test.setTimeout(60_000)
  const users: Page[] = []
  for (let i = 0; i < 4; i++) {
    const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 2 })
    await context.addInitScript(() => localStorage.setItem('soundEnabled', 'false'))
    users.push(await context.newPage())
  }
  const [alice, bob, carol, dave] = users

  // Alice creates the game, the others join via invite link with distinct avatars
  await alice.goto('/')
  await alice.getByRole('radio', { name: /Kalle vom Kiez/ }).click()
  await alice.getByLabel('Dein Name').fill('Alice')
  await alice.getByRole('button', { name: 'Neuen Zug starten' }).click()
  await expect(alice.getByText('(Du)')).toBeVisible()
  const gameId = alice.url().split('/game/')[1]
  for (const [page, name, avatar] of [
    [bob, 'Bob', 'Biep-Bernd'],
    [carol, 'Carol', 'Rocco Rotier'],
    [dave, 'Dave', 'Münz-Manni'],
  ] as const) {
    await page.goto(`/invite/${gameId}`)
    await page.getByRole('radio', { name: new RegExp(avatar) }).click()
    await page.getByLabel('Dein Name').fill(name)
    await page.getByRole('button', { name: 'In diesen Zug einsteigen' }).click()
    await expect(seat(alice, name)).toBeVisible()
  }

  // 1) Voting in progress: Alice sees her own pick, the others' cards stay hidden
  await pick(alice, '5')
  await pick(bob, '8')
  await pick(carol, '5')
  await expect(seat(alice, 'Carol')).toContainText('?')
  await alice.waitForTimeout(300)
  const voting = await shoot(alice)

  // 2) Revealed after the countdown inside the rushing tunnel
  await pick(dave, '3')
  await expect(seat(alice, 'Dave')).toContainText('?')
  await alice.getByRole('button', { name: 'Türen schließen & aufdecken' }).click()
  await expect(alice.getByTestId('tunnel-average')).toBeVisible({ timeout: 6000 })
  await alice.waitForTimeout(1400) // let doors slam shut and train rush into the tunnel
  const revealed = await shoot(alice)

  // Compose the banner
  const canvas = await (await browser.newContext({ viewport: { width: 1600, height: 760 }, deviceScaleFactor: 2 })).newPage()
  await canvas.setContent(`<!doctype html>
<html><head><style>
  * { box-sizing: border-box; margin: 0; }
  body {
    width: 1600px; height: 760px; padding: 48px 60px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
    color: #f8fafc;
    background: radial-gradient(1200px 600px at 12% -10%, rgba(245, 158, 11, 0.22) 0%, transparent 58%),
                radial-gradient(900px 520px at 108% 115%, rgba(14, 165, 233, 0.22) 0%, transparent 55%), #05080f;
  }
  header { display: flex; align-items: center; gap: 20px; margin-bottom: 34px; }
  .ubadge {
    width: 58px; height: 58px; border-radius: 12px; display: flex; align-items: center; justify-content: center;
    background: #00529b; border: 3px solid #facc15; font-size: 36px; font-weight: 900; color: #fff;
    box-shadow: 0 10px 26px rgba(0,0,0,.55);
  }
  .title-wrap { display: flex; align-items: baseline; gap: 22px; flex-wrap: wrap; }
  h1 { font-size: 58px; font-weight: 900; letter-spacing: -0.025em; }
  h1 span { color: #fbbf24; }
  p.tagline { font-size: 24px; color: #cbd5e1; }
  .shots { display: flex; gap: 36px; }
  figure { flex: 1; }
  .window { border-radius: 14px; overflow: hidden; background: #0b1120;
            box-shadow: 0 30px 60px -20px rgba(0,0,0,.8), 0 0 0 1px rgba(251,191,36,.24); }
  .bar { height: 32px; display: flex; align-items: center; gap: 8px; padding: 0 14px; background: #0f172a; }
  .bar i { width: 11px; height: 11px; border-radius: 50%; display: block; }
  .window img { display: block; width: 100%; }
  figcaption { margin-top: 18px; font-size: 21px; color: #e2e8f0; }
  figcaption b { color: #fbbf24; margin-right: 8px; }
</style></head>
<body>
  <header>
    <div class="ubadge">U</div>
    <div class="title-wrap">
      <h1>Fahrschein <span>bitte!</span></h1>
      <p class="tagline">Hamburg U-Bahn sprint estimation · v2.0</p>
    </div>
  </header>
  <div class="shots">
    ${[
      [voting, '1', 'Pick an avatar & stamp your Hamburg tariff ticket in secret'],
      [revealed, '2', 'Doors slam shut — ride the tunnel to reveal the average together'],
    ]
      .map(
        ([img, step, caption]) => `
    <figure>
      <div class="window">
        <div class="bar"><i style="background:#f87171"></i><i style="background:#fbbf24"></i><i style="background:#34d399"></i></div>
        <img src="data:image/png;base64,${img}">
      </div>
      <figcaption><b>${step}</b>${caption}</figcaption>
    </figure>`,
      )
      .join('')}
  </div>
</body></html>`)
  await canvas.screenshot({ path: OUTPUT })
})
