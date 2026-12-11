# Fahrschein bitte! — Planning Poker

![Fahrschein bitte!: Hamburg U-Bahn story estimation — stamp tickets in secret, ride the tunnel to reveal together](docs/header.png)

A real-time story estimation app set inside a **Hamburg U-Bahn** wagon. Create a train, choose your transit avatar and estimation metric, share the invite link, stamp your ticket in secret, and ride into the tunnel to reveal everyone's estimate together.

## Features

- **Hamburg U-Bahn 2.5D scene:** Procedurally baked 2K station, wagon interior, sliding doors, and dark concrete tunnel with volumetric light cones, passing tunnel beams, dust motes, and optional mouse parallax.
- **12 animated ÖPNV avatars:** *Kalle vom Kiez*, *Biep-Bernd*, *Rocco Rotier*, *Undercover-Uwe*, *Münz-Manni*, *Petra Park & Ride*, *Señor Frozen*, *Flitz-Fiete*, *Tap Toni*, *Schleich-Sören*, *SAM Signiermaschine*, and *Franzi-Franzbrötchen*. Saved in `localStorage` and switchable live.
- **Flexible estimation metrics:** Pick **Fibonacci** (`0 1 2 3 5 8 13 21 ? ☕`), **T-Shirt sizes** (`S M L XL ? ☕`), or a **custom metric** with your own name and numeric or text values right at game start.
- **Secret voting & tunnel reveal:** Others only see *that* you voted until the 3-2-1 door-closing countdown finishes. Inside the tunnel, score spotlights illuminate every card alongside the numeric average (or ordinal trend) and a Hamburg transit verdict.
- **Random starting station & 8 Hamburg stops:** Every game starts at a random station and rotates through `Landungsbrücken`, `St. Pauli`, `HafenCity Univ.`, `Feldstraße`, `Schlump`, `Jungfernstieg`, `Berliner Tor`, and `Rödingsmarkt`.
- **Emoji throwing:** Hover any other passenger to launch preset or searchable emojis across the wagon with physics trajectory and impact wobble.
- **In-game settings menu:** Toggle Web Audio cues and the 2.5D parallax effect via the gear icon in the HUD (remembered in `localStorage`).
- **Zero-DB, VPS-ready backend:** One-click invite links, reload-safe rejoin, automatic idle/empty room cleanup, and built-in overload protection (room/connection caps, IP and socket rate limits).

## Settings & URL parameters

You can control the 2.5D mouse parallax effect via the in-game gear menu **or** via URL query parameters (preserved automatically across internal navigation):

| Parameter | Values | Effect |
| --- | --- | --- |
| `parallax` | `0`, `false`, `off`, `no` | Disable mouse parallax effect |
| `parallax` | `1`, `true`, `on`, `yes` | Enable mouse parallax effect (overrides reduced-motion & stored setting) |

Example: `http://localhost:3000/?parallax=off`

## Quick start

### Docker

```bash
docker compose up --build
```

Open http://localhost:3000.

### Local development

Requires Node.js 22.22+.

```bash
npm run install-all
npm run dev
```

The client runs on http://localhost:3000 with hot reload and proxies `/api/*` to the backend on http://localhost:8000.

## Scripts

Run from the repository root:

| Script | Description |
| --- | --- |
| `npm run install-all` | Install dependencies for root, server, and client |
| `npm run dev` | Run server (`node --watch`) and client (Vite) together |
| `npm run build` | Type-check and build the client into `client/dist` |
| `npm start` | Start the server only |
| `npm test` | Run server (`node:test`) and client (Vitest) unit tests |
| `npm run test:e2e` | Run Playwright end-to-end tests in Chromium |
| `npm run test:all` | Run all unit and end-to-end tests |
| `npm run screenshot` | Regenerate `docs/header.png` |
| `npm run release -- 1.2.0` | Bump version everywhere, commit, and tag `v1.2.0` |

Inside `client/`, run `npm run lint` for ESLint. Before the first E2E run, install Chromium once with `npx playwright install chromium`.

## How it works

```mermaid
flowchart LR
  A[Browser A] -- "/api/* + WebSocket" --> P[nginx / Vite proxy]
  B[Browser B] -- "/api/* + WebSocket" --> P
  P -- "strips /api" --> S["Express + Socket.IO<br/>(in-memory games)"]
```

Games are created and checked over REST; live room state runs over Socket.IO at `/api/socket.io`. Each player receives a personalized state so your own card stays visible while other players' votes remain hidden until reveal.

**REST**

| Method | Path | Body / Response |
| --- | --- | --- |
| `POST` | `/games` | Optional `{ deck, customDeck }` → `{ gameId, deck, customDeck? }` |
| `GET` | `/games/:gameId` | Current game state, or `404` |
| `GET` | `/health` | `{ status: "ok", version }` |

**Socket events (client → server)**

| Event | Payload | Effect |
| --- | --- | --- |
| `join-game` | `{ gameId, playerName, avatar }` | Join a train, or rejoin and replace a seat with the same name |
| `change-avatar` | `{ avatar }` | Switch avatar live |
| `select-card` | `{ card }` | Stamp or change your ticket |
| `start-countdown` | — | Run 3-2-1 countdown, close doors, and reveal in the tunnel |
| `new-round` | — | Clear votes, reset reveal, and arrive at the next station |
| `throw-emoji` | `{ targetPlayerId, emoji }` | Broadcast `emoji-thrown` to the room |

## Releases

Versions follow [SemVer](https://semver.org), with the git tag `vX.Y.Z` as the source of truth:

```bash
npm run release -- 1.2.0
git push --follow-tags
```

## License

MIT
