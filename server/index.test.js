const { test, describe, before, after, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { io: connect } = require("socket.io-client");

console.log = () => {}; // silence server logs in test output

const {
  server,
  io,
  games,
  deleteGame,
  pruneExpiredGames,
  protectionConfig,
  resetProtectionState,
  getGameState,
  calculateAverage,
  STATION_COUNT,
} = require("./index");

let baseUrl;
const clients = [];

before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  clients.forEach((s) => s.disconnect());
  await new Promise((resolve) => io.close(resolve)); // also closes the http server
});

beforeEach(() => {
  resetProtectionState();
});

afterEach(async () => {
  const active = clients.splice(0, clients.length);
  for (const s of active) s.disconnect();
  if (active.length > 0) {
    await new Promise((r) => setTimeout(r, 20));
  }
  for (const id of Object.keys(games)) deleteGame(id);
});

// --- helpers ---------------------------------------------------------------

async function createGame(deck, customDeck) {
  const payload = deck ? (customDeck ? { deck, customDeck } : { deck }) : null;
  const res = await fetch(`${baseUrl}/games`, {
    method: "POST",
    ...(payload ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) } : {}),
  });
  assert.equal(res.status, 200);
  return (await res.json()).gameId;
}

function client() {
  const socket = connect(baseUrl, {
    path: "/socket.io",
    transports: ["websocket"],
    forceNew: true,
  });
  clients.push(socket);
  return socket;
}

// Resolves with the first event payload that matches `predicate`.
function waitFor(socket, event, predicate = () => true, timeoutMs = 2000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, handler);
      reject(new Error(`timeout waiting for "${event}"`));
    }, timeoutMs);
    function handler(payload) {
      if (!predicate(payload)) return;
      clearTimeout(timer);
      socket.off(event, handler);
      resolve(payload);
    }
    socket.on(event, handler);
  });
}

const playerCount = (n) => (state) => Object.keys(state.players).length === n;

async function join(socket, gameId, playerName, expectedPlayers = 1, avatar) {
  const joined = waitFor(socket, "game-updated", playerCount(expectedPlayers));
  socket.emit("join-game", avatar ? { gameId, playerName, avatar } : { gameId, playerName });
  return joined;
}

// Two independent players in a fresh game.
async function twoPlayerGame() {
  const gameId = await createGame();
  const alice = client();
  const bob = client();
  await join(alice, gameId, "Alice", 1);
  const aliceSeesBob = waitFor(alice, "game-updated", playerCount(2));
  await join(bob, gameId, "Bob", 2);
  await aliceSeesBob;
  return { gameId, alice, bob };
}

// --- pure logic ------------------------------------------------------------

describe("calculateAverage", () => {
  const game = (...cards) => ({
    players: Object.fromEntries(cards.map((card, i) => [i, { card }])),
  });

  test("averages numeric cards to one decimal", () => {
    assert.equal(calculateAverage(game(5, 8)), "6.5");
    assert.equal(calculateAverage(game(1, 2, 3)), "2.0");
  });

  test("ignores ?, coffee and unselected cards", () => {
    assert.equal(calculateAverage(game(3, "?", "☕", null)), "3.0");
  });

  test("counts 0 as a vote", () => {
    assert.equal(calculateAverage(game(0, 8)), "4.0");
  });

  test("returns null without numeric cards", () => {
    assert.equal(calculateAverage(game("?", null)), null);
    assert.equal(calculateAverage(game()), null);
  });

  test("averages t-shirt sizes to nearest size and ignores ?, coffee, and null", () => {
    const tshirtGame = (...cards) => ({
      deck: "tshirt",
      players: Object.fromEntries(cards.map((card, i) => [i, { card }])),
    });
    assert.equal(calculateAverage(tshirtGame("S", "L")), "M");
    assert.equal(calculateAverage(tshirtGame("M", "M")), "M");
    assert.equal(calculateAverage(tshirtGame("M", "L")), "L");
    assert.equal(calculateAverage(tshirtGame("S", "?", "☕", null)), "S");
    assert.equal(calculateAverage(tshirtGame("?", "☕", null)), null);
  });

  test("averages custom numeric and ordinal decks", () => {
    const customNumeric = (...cards) => ({
      deck: "custom",
      customDeck: { name: "Tage", coreValues: [1, 2, 4, 8], values: [1, 2, 4, 8, "?", "☕"] },
      players: Object.fromEntries(cards.map((card, i) => [i, { card }])),
    });
    assert.equal(calculateAverage(customNumeric(2, 8)), "5.0");
    assert.equal(calculateAverage(customNumeric("?", null)), null);

    const customOrdinal = (...cards) => ({
      deck: "custom",
      customDeck: { name: "Aufwand", coreValues: ["Klein", "Mittel", "Groß"], values: ["Klein", "Mittel", "Groß", "?", "☕"] },
      players: Object.fromEntries(cards.map((card, i) => [i, { card }])),
    });
    assert.equal(calculateAverage(customOrdinal("Klein", "Groß")), "Mittel");
    assert.equal(calculateAverage(customOrdinal("Mittel", "?", "☕")), "Mittel");
  });
});

describe("getGameState", () => {
  test("hides other players' cards until revealed, shows own card", () => {
    games.g1 = {
      id: "g1",
      revealed: false,
      countdown: null,
      players: {
        a: { id: "a", name: "A", card: 5 },
        b: { id: "b", name: "B", card: null },
      },
    };
    const forA = getGameState("g1", "a");
    assert.equal(forA.players.a.card, 5);
    assert.equal(forA.players.b.card, null);
    assert.equal(getGameState("g1", "b").players.a.card, true);
    assert.equal(getGameState("g1").average, null);

    games.g1.revealed = true;
    const revealed = getGameState("g1", "b");
    assert.equal(revealed.players.a.card, 5);
    assert.equal(revealed.average, "5.0");
    delete games.g1;
  });

  test("returns null for unknown game", () => {
    assert.equal(getGameState("nope"), null);
  });
});

// --- REST API --------------------------------------------------------------

describe("REST API", () => {
  test("GET /health", async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { status: "ok", version: require("./package.json").version });
  });

  test("POST /games creates a 6-char game id", async () => {
    const gameId = await createGame();
    assert.match(gameId, /^[\w-]{6}$/);
    assert.ok(games[gameId]);
  });

  test("GET /games/:id returns the game with a random valid starting station", async () => {
    const gameId = await createGame();
    const res = await fetch(`${baseUrl}/games/${gameId}`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(Number.isInteger(body.stationIndex), true);
    assert.ok(body.stationIndex >= 0 && body.stationIndex < STATION_COUNT);
    assert.deepEqual(body, {
      id: gameId,
      deck: "fibonacci",
      players: {},
      revealed: false,
      average: null,
      countdown: null,
      stationIndex: body.stationIndex,
    });
  });

  test("POST /games accepts tshirt deck and falls back to fibonacci on unknown deck", async () => {
    const tshirtId = await createGame("tshirt");
    const tshirtState = await (await fetch(`${baseUrl}/games/${tshirtId}`)).json();
    assert.equal(tshirtState.deck, "tshirt");

    const fallbackId = await createGame("unknown-deck");
    const fallbackState = await (await fetch(`${baseUrl}/games/${fallbackId}`)).json();
    assert.equal(fallbackState.deck, "fibonacci");
  });

  test("POST /games creates custom deck and rejects invalid custom deck with 400", async () => {
    const badRes = await fetch(`${baseUrl}/games`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deck: "custom", customDeck: { name: "Kurz", values: ["1"] } }),
    });
    assert.equal(badRes.status, 400);

    const customId = await createGame("custom", { name: "Tage", values: ["1", "2", "4", "8"] });
    const state = await (await fetch(`${baseUrl}/games/${customId}`)).json();
    assert.equal(state.deck, "custom");
    assert.deepEqual(state.customDeck, { name: "Tage", values: [1, 2, 4, 8, "?", "☕"] });
  });

  test("POST /games picks random starting stations across new games", async () => {
    protectionConfig.createGameLimitPerMin = 100;
    const seen = new Set();
    for (let i = 0; i < 40; i++) {
      const gameId = await createGame();
      const idx = games[gameId].stationIndex;
      assert.equal(Number.isInteger(idx), true);
      assert.ok(idx >= 0 && idx < STATION_COUNT);
      seen.add(idx);
      deleteGame(gameId);
    }
    assert.ok(seen.size > 1, `expected multiple distinct starting stations, got ${[...seen]}`);
  });

  test("GET /games/:id returns 404 for unknown game", async () => {
    const res = await fetch(`${baseUrl}/games/doesnotexist`);
    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { error: "Game not found" });
  });

  test("GET /games/:id hides selected cards before reveal", async () => {
    const { gameId, alice } = await twoPlayerGame();
    const updated = waitFor(alice, "game-updated", (s) => s.players[alice.id].card === 5);
    alice.emit("select-card", { card: 5 });
    await updated;
    const body = await (await fetch(`${baseUrl}/games/${gameId}`)).json();
    assert.equal(body.players[alice.id].card, true);
  });
});

// --- Socket.io: two independent players ------------------------------------

describe("socket game flow (2 players)", () => {
  test("both players see each other after joining", async () => {
    const { alice, bob } = await twoPlayerGame();
    const state = await (async () => {
      const s = waitFor(bob, "game-updated");
      bob.emit("select-card", { card: 1 }); // trigger a fresh state
      return s;
    })();
    const names = Object.values(state.players).map((p) => p.name).sort();
    assert.deepEqual(names, ["Alice", "Bob"]);
    assert.ok(state.players[alice.id]);
    assert.ok(state.players[bob.id]);
  });

  test("a selected card is visible to its owner but hidden from others", async () => {
    const { alice, bob } = await twoPlayerGame();
    const aliceState = waitFor(alice, "game-updated", (s) => s.players[alice.id].card === 8);
    const bobState = waitFor(bob, "game-updated", (s) => s.players[alice.id].card !== null);
    alice.emit("select-card", { card: 8 });
    assert.equal((await aliceState).players[alice.id].card, 8);
    assert.equal((await bobState).players[alice.id].card, true);
  });

  test("players can change their card", async () => {
    const { alice } = await twoPlayerGame();
    alice.emit("select-card", { card: 3 });
    await waitFor(alice, "game-updated", (s) => s.players[alice.id].card === 3);
    alice.emit("select-card", { card: 13 });
    await waitFor(alice, "game-updated", (s) => s.players[alice.id].card === 13);
  });

  test("start-countdown counts 3-2-1 for everyone, then reveals all cards", async () => {
    const { alice, bob } = await twoPlayerGame();
    alice.emit("select-card", { card: 5 });
    await waitFor(bob, "game-updated", (s) => s.players[alice.id].card === true);
    bob.emit("select-card", { card: 8 });
    await waitFor(alice, "game-updated", (s) => s.players[bob.id].card === true);

    const seen = [];
    bob.on("game-updated", (s) => seen.push(s.countdown));
    const aliceSees = waitFor(alice, "game-updated", (s) => s.revealed, 5000);
    const bobSees = waitFor(bob, "game-updated", (s) => s.revealed, 5000);
    bob.emit("start-countdown");
    bob.emit("start-countdown"); // double click must not speed up the countdown

    for (const state of [await aliceSees, await bobSees]) {
      assert.equal(state.countdown, null);
      assert.equal(state.players[alice.id].card, 5);
      assert.equal(state.players[bob.id].card, 8);
      assert.equal(state.average, "6.5");
    }
    assert.deepEqual(seen, [3, 2, 1, null]);
  });

  test("new-round clears all cards, resets reveal, and advances the station", async () => {
    const { gameId, alice, bob } = await twoPlayerGame();
    const startStation = games[gameId].stationIndex;
    alice.emit("select-card", { card: 5 });
    await waitFor(alice, "game-updated", (s) => s.players[alice.id].card === 5);
    games[gameId].revealed = true; // skip the 3s countdown

    const allCleared = (s) => Object.values(s.players).every((p) => p.card === null);
    const bobSees = waitFor(bob, "game-updated", allCleared);
    bob.emit("new-round");
    const state = await bobSees;
    assert.equal(state.revealed, false);
    assert.equal(state.average, null);
    assert.equal(state.countdown, null);
    assert.equal(state.stationIndex, (startStation + 1) % STATION_COUNT);
  });

  test("join-game stores valid avatar, falls back on unknown, and change-avatar broadcasts live", async () => {
    const gameId = await createGame();
    const alice = client();
    const bob = client();
    const s1 = await join(alice, gameId, "Alice", 1, "aztec");
    assert.equal(s1.players[alice.id].avatar, "aztec");

    const s2 = await join(bob, gameId, "Bob", 2, "invalid-id");
    assert.equal(s2.players[bob.id].avatar, "dealer");

    const aliceSees = waitFor(alice, "game-updated", (s) => s.players[bob.id]?.avatar === "automat");
    bob.emit("change-avatar", { avatar: "automat" });
    const updated = await aliceSees;
    assert.equal(updated.players[bob.id].avatar, "automat");
    assert.equal(updated.players[alice.id].avatar, "aztec");
  });

  test("rejects the 21st distinct player with a full-wagon error", async () => {
    const gameId = await createGame();
    for (let i = 1; i <= 20; i++) {
      await join(client(), gameId, `P${i}`, i);
    }
    const extra = client();
    const err = waitFor(extra, "error");
    extra.emit("join-game", { gameId, playerName: "P21" });
    const message = (await err).message;
    assert.match(message, /Waggon voll/);
    assert.doesNotMatch(message, /20|10/);
  });

  test("leaving removes the player for the others", async () => {
    const { gameId, alice, bob } = await twoPlayerGame();
    const aliceSees = waitFor(alice, "game-updated", playerCount(1));
    bob.disconnect();
    const state = await aliceSees;
    assert.deepEqual(Object.keys(state.players), [alice.id]);
    assert.ok(games[gameId]);
  });

  test("the game is deleted when the last player leaves", async () => {
    const { gameId, alice, bob } = await twoPlayerGame();
    bob.disconnect();
    await waitFor(alice, "game-updated", playerCount(1));
    alice.disconnect();
    await new Promise((r) => setTimeout(r, 100));
    assert.equal(games[gameId], undefined);
    assert.equal((await fetch(`${baseUrl}/games/${gameId}`)).status, 404);
  });

  test("rejoining with the same name replaces the old player", async () => {
    const { gameId, alice } = await twoPlayerGame();
    const aliceAgain = client();
    const state = await join(aliceAgain, gameId, "Alice", 2);
    const names = Object.values(state.players).map((p) => p.name).sort();
    assert.deepEqual(names, ["Alice", "Bob"]);
    assert.equal(state.players[alice.id], undefined);
    assert.ok(state.players[aliceAgain.id]);
  });

  test("throw-emoji broadcasts emoji-thrown to all players in the room", async () => {
    const { alice, bob } = await twoPlayerGame();
    const aliceEvent = waitFor(alice, "emoji-thrown");
    const bobEvent = waitFor(bob, "emoji-thrown");
    alice.emit("throw-emoji", { targetPlayerId: bob.id, emoji: "🍅" });

    const [a, b] = await Promise.all([aliceEvent, bobEvent]);
    assert.equal(a.fromPlayerId, alice.id);
    assert.equal(a.targetPlayerId, bob.id);
    assert.equal(a.emoji, "🍅");
    assert.ok(typeof a.id === "string" && a.id.length > 0);
    assert.deepEqual(a, b);
  });

  test("throw-emoji ignores self-throws, unknown targets, and invalid emojis", async () => {
    const { alice, bob } = await twoPlayerGame();
    const received = [];
    bob.on("emoji-thrown", (payload) => received.push(payload));

    alice.emit("throw-emoji", { targetPlayerId: alice.id, emoji: "🍅" });
    alice.emit("throw-emoji", { targetPlayerId: "ghost", emoji: "🍅" });
    alice.emit("throw-emoji", { targetPlayerId: bob.id, emoji: "   " });
    alice.emit("throw-emoji", { targetPlayerId: bob.id, emoji: "x".repeat(40) });
    alice.emit("throw-emoji", null);

    // Follow with a valid throw so we know the server processed all preceding messages
    const valid = waitFor(bob, "emoji-thrown");
    alice.emit("throw-emoji", { targetPlayerId: bob.id, emoji: "🚀" });
    const event = await valid;
    assert.equal(event.emoji, "🚀");
    assert.equal(received.length, 1);
  });
});

describe("socket errors", () => {
  test("joining an unknown game", async () => {
    const s = client();
    const err = waitFor(s, "error");
    s.emit("join-game", { gameId: "nope", playerName: "X" });
    assert.deepEqual(await err, { message: "Game not found" });
  });

  for (const event of ["select-card", "start-countdown", "new-round", "throw-emoji", "change-avatar"]) {
    test(`${event} without joining`, async () => {
      const s = client();
      const err = waitFor(s, "error");
      s.emit(event, { card: 5 });
      assert.deepEqual(await err, { message: "Not in an active game" });
    });
  }

  test("invalid card value", async () => {
    const { alice } = await twoPlayerGame();
    for (const card of [4, "5", "M", "x", null]) {
      const err = waitFor(alice, "error");
      alice.emit("select-card", { card });
      assert.deepEqual(await err, { message: "Invalid card value" });
    }
  });

  test("tshirt game accepts S/M/L/XL/?/☕ and rejects Fibonacci numbers", async () => {
    const gameId = await createGame("tshirt");
    const alice = client();
    const bob = client();
    await join(alice, gameId, "Alice", 1);
    const aliceSeesBob = waitFor(alice, "game-updated", playerCount(2));
    await join(bob, gameId, "Bob", 2);
    await aliceSeesBob;

    const err = waitFor(alice, "error");
    alice.emit("select-card", { card: 5 });
    assert.deepEqual(await err, { message: "Invalid card value" });

    alice.emit("select-card", { card: "S" });
    await waitFor(alice, "game-updated", (s) => s.players[alice.id].card === "S");
    bob.emit("select-card", { card: "L" });
    await waitFor(bob, "game-updated", (s) => s.players[bob.id].card === "L");

    games[gameId].revealed = true;
    const revealed = getGameState(gameId);
    assert.equal(revealed.deck, "tshirt");
    assert.equal(revealed.average, "M");
  });

  test("custom deck validates cards against its own values and computes average", async () => {
    const gameId = await createGame("custom", { name: "Aufwand", values: ["Klein", "Mittel", "Groß"] });
    const alice = client();
    const bob = client();
    await join(alice, gameId, "Alice", 1);
    const aliceSeesBob = waitFor(alice, "game-updated", playerCount(2));
    await join(bob, gameId, "Bob", 2);
    await aliceSeesBob;

    const err = waitFor(alice, "error");
    alice.emit("select-card", { card: 5 });
    assert.deepEqual(await err, { message: "Invalid card value" });

    alice.emit("select-card", { card: "Klein" });
    await waitFor(alice, "game-updated", (s) => s.players[alice.id].card === "Klein");
    bob.emit("select-card", { card: "Groß" });
    await waitFor(bob, "game-updated", (s) => s.players[bob.id].card === "Groß");

    games[gameId].revealed = true;
    const revealed = getGameState(gameId);
    assert.equal(revealed.deck, "custom");
    assert.equal(revealed.average, "Mittel");
  });
});

describe("overload protection", () => {
  test("returns 503 when maxActiveGames is reached and reclaims expired empty rooms first", async () => {
    for (const id of Object.keys(games)) deleteGame(id);
    protectionConfig.maxActiveGames = 2;

    const g1 = await createGame();
    const g2 = await createGame();

    const blocked = await fetch(`${baseUrl}/games`, { method: "POST" });
    assert.equal(blocked.status, 503);
    assert.equal(blocked.headers.get("retry-after"), "30");

    // Once an empty room ages past emptyGameTtlMs, POST /games prunes it and succeeds again.
    games[g1].createdAt = Date.now() - protectionConfig.emptyGameTtlMs - 1000;
    const recovered = await fetch(`${baseUrl}/games`, { method: "POST" });
    assert.equal(recovered.status, 200);
    const { gameId: g3 } = await recovered.json();
    assert.equal(games[g1], undefined);

    deleteGame(g2);
    deleteGame(g3);
  });

  test("rate-limits rapid POST /games requests per IP with 429", async () => {
    protectionConfig.createGameLimitPerMin = 2;
    const g1 = await createGame();
    const g2 = await createGame();

    const limited = await fetch(`${baseUrl}/games`, { method: "POST" });
    assert.equal(limited.status, 429);
    assert.ok(Number(limited.headers.get("retry-after")) >= 1);

    deleteGame(g1);
    deleteGame(g2);
  });

  test("prunes idle and empty games on sweep", () => {
    const now = Date.now();
    games.idleRoom = {
      id: "idleRoom",
      players: { a: { id: "a", name: "A", card: null } },
      createdAt: now - 10 * 60 * 1000,
      lastActivityAt: now - protectionConfig.gameIdleTtlMs - 5000,
    };
    games.abandonedEmpty = {
      id: "abandonedEmpty",
      players: {},
      createdAt: now - protectionConfig.emptyGameTtlMs - 5000,
      lastActivityAt: now - protectionConfig.emptyGameTtlMs - 5000,
    };
    games.freshRoom = {
      id: "freshRoom",
      players: { b: { id: "b", name: "B", card: null } },
      createdAt: now - 5000,
      lastActivityAt: now - 1000,
    };

    const removed = pruneExpiredGames(now);
    assert.equal(removed, 2);
    assert.equal(games.idleRoom, undefined);
    assert.equal(games.abandonedEmpty, undefined);
    assert.ok(games.freshRoom);
    deleteGame("freshRoom");
  });

  test("rate-limits emoji spam bursts per socket", async () => {
    protectionConfig.emojiBurst = 2;
    protectionConfig.emojiRefillPerSec = 0.01;
    const { alice, bob } = await twoPlayerGame();
    const received = [];
    bob.on("emoji-thrown", (payload) => received.push(payload));

    for (let i = 0; i < 6; i++) {
      alice.emit("throw-emoji", { targetPlayerId: bob.id, emoji: "🚀" });
    }
    await new Promise((r) => setTimeout(r, 120));
    assert.equal(received.length, 2);
  });

  test("rejects excess socket connections when maxTotalSockets is reached", async () => {
    protectionConfig.maxTotalSockets = 1;
    const first = client();
    await waitFor(first, "connect");
    const blocked = client();
    const err = await waitFor(blocked, "connect_error");
    assert.match(err.message, /ausgelastet/);
  });

  test("rejects excess socket connections per IP when maxSocketsPerIp is reached", async () => {
    protectionConfig.maxSocketsPerIp = 1;
    const first = client();
    await waitFor(first, "connect");
    const blocked = client();
    const err = await waitFor(blocked, "connect_error");
    assert.match(err.message, /Zu viele gleichzeitige Verbindungen/);
  });
});
