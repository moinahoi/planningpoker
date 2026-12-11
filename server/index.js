const express = require("express");
const http = require("http");
const crypto = require("crypto");
const { Server } = require("socket.io");
const cors = require("cors");
const {
  createDefaultConfig,
  getRequestIp,
  getSocketIp,
  IpRateLimiter,
  TokenBucket,
} = require("./protection");

const protectionConfig = createDefaultConfig();

const app = express();
app.set("trust proxy", 1);
app.use(cors());
app.use(express.json({ limit: "8kb" }));

const server = http.createServer(app);
server.headersTimeout = 15_000;
server.requestTimeout = 15_000;
server.keepAliveTimeout = 65_000;

const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }, // restrict to the frontend URL if exposed publicly
  path: "/socket.io",
  maxHttpBufferSize: 4096, // 4 KB max payload instead of 1 MB default
  perMessageDeflate: false, // avoids ~250 KB zlib context overhead per socket on small VPS
  pingTimeout: 20_000,
  pingInterval: 25_000,
  connectTimeout: 10_000,
});

const PORT = process.env.PORT || 8000;
// CI bakes the release tag into the image as APP_VERSION
const VERSION = process.env.APP_VERSION || require("./package.json").version;
const DECKS = {
  fibonacci: [0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, "?", "☕"],
  tshirt: ["S", "M", "L", "XL", "?", "☕"],
};
const TSHIRT_SIZES = ["S", "M", "L", "XL"];
const DEFAULT_DECK = "fibonacci";
const CUSTOM_DECK_MIN_VALUES = 2;
const CUSTOM_DECK_MAX_VALUES = 15;
const CUSTOM_DECK_MAX_NAME_LEN = 32;
const CUSTOM_DECK_MAX_VALUE_LEN = 12;
const MAX_PLAYER_NAME_LEN = 24;
const NUMERIC_TOKEN_RE = /^-?\d+(?:\.\d+)?$/;
const VALID_AVATARS = [
  "dealer",
  "aztec",
  "spinner",
  "kontrolleur",
  "automat",
  "parkandride",
  "frozen",
  "escooter",
  "taptoni",
  "schwarzfahrer",
  "sam",
  "franzbroetchen",
];
const DEFAULT_AVATAR = VALID_AVATARS[0];
const STATION_COUNT = 8;
const MAX_PLAYERS = 20;

const normalizeAvatar = (avatar) => (VALID_AVATARS.includes(avatar) ? avatar : DEFAULT_AVATAR);
const normalizeDeck = (deck) =>
  typeof deck === "string" && (Object.hasOwn(DECKS, deck) || deck === "custom") ? deck : DEFAULT_DECK;

function parseCustomDeck(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.values)) return null;
  const name =
    typeof raw.name === "string" && raw.name.trim().length > 0
      ? raw.name.trim().slice(0, CUSTOM_DECK_MAX_NAME_LEN)
      : "Eigene Metrik";

  const seen = new Set();
  const coreValues = [];
  for (const item of raw.values) {
    if (typeof item !== "string" && typeof item !== "number") continue;
    const text = String(item).trim().slice(0, CUSTOM_DECK_MAX_VALUE_LEN);
    if (!text || text === "?" || text === "☕") continue;
    const parsed = NUMERIC_TOKEN_RE.test(text) && Number.isFinite(Number(text)) ? Number(text) : text;
    const key = String(parsed);
    if (seen.has(key)) continue;
    seen.add(key);
    coreValues.push(parsed);
    if (coreValues.length >= CUSTOM_DECK_MAX_VALUES) break;
  }

  if (coreValues.length < CUSTOM_DECK_MIN_VALUES) return null;
  return { name, coreValues, values: [...coreValues, "?", "☕"] };
}

// In-memory store: gameId -> { id, deck, customDeck?, players, revealed, countdown, countdownTimer, stationIndex, createdAt, lastActivityAt }
const games = {};

// Overload protection state
const createGameLimiter = new IpRateLimiter(60_000, protectionConfig.maxTrackedIps);
const readGameLimiter = new IpRateLimiter(60_000, protectionConfig.maxTrackedIps);
const socketsByIp = new Map();
let activeSocketCount = 0;

function deleteGame(gameId) {
  const existing = games[gameId];
  if (!existing) return;
  if (existing.countdownTimer) {
    clearInterval(existing.countdownTimer);
    existing.countdownTimer = null;
  }
  delete games[gameId];
}

function pruneExpiredGames(now = Date.now()) {
  let removed = 0;
  for (const [id, game] of Object.entries(games)) {
    const age = now - (game.createdAt ?? now);
    const idle = now - (game.lastActivityAt ?? game.createdAt ?? now);
    const isEmpty = Object.keys(game.players ?? {}).length === 0;
    const expiredByMaxTtl = age > protectionConfig.gameTtlMs;
    const expiredByIdle = idle > protectionConfig.gameIdleTtlMs;
    const expiredEmpty = isEmpty && age > protectionConfig.emptyGameTtlMs;
    if (expiredByMaxTtl || expiredByIdle || expiredEmpty) {
      deleteGame(id);
      removed++;
      console.log(`Game ${id} removed (expired)`);
    }
  }
  return removed;
}

function resetProtectionState() {
  createGameLimiter.clear();
  readGameLimiter.clear();
  Object.assign(protectionConfig, createDefaultConfig());
}

app.post("/games", (req, res) => {
  const ip = getRequestIp(req);
  const rate = createGameLimiter.consume(ip, protectionConfig.createGameLimitPerMin);
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec));
    return res
      .status(429)
      .json({ error: "Zu viele neue Züge in kurzer Zeit. Bitte kurz warten." });
  }

  if (Object.keys(games).length >= protectionConfig.maxActiveGames) {
    pruneExpiredGames();
    if (Object.keys(games).length >= protectionConfig.maxActiveGames) {
      res.setHeader("Retry-After", "30");
      return res
        .status(503)
        .json({ error: "Das U-Bahn-Netz ist gerade voll ausgelastet. Bitte gleich nochmal versuchen." });
    }
  }

  const gameId = crypto.randomBytes(6).toString("base64url").slice(0, 6);
  const requestedDeck = req.body?.deck;
  const now = Date.now();

  if (requestedDeck === "custom") {
    const parsed = parseCustomDeck(req.body?.customDeck);
    if (!parsed) {
      return res.status(400).json({ error: "Eigene Metrik benötigt mindestens 2 Werte." });
    }
    games[gameId] = {
      id: gameId,
      deck: "custom",
      customDeck: parsed,
      players: {},
      revealed: false,
      createdAt: now,
      lastActivityAt: now,
      countdown: null,
      countdownTimer: null,
      stationIndex: crypto.randomInt(STATION_COUNT),
    };
    return res.json({ gameId, deck: "custom", customDeck: { name: parsed.name, values: parsed.values } });
  }

  const deck = Object.hasOwn(DECKS, requestedDeck) ? requestedDeck : DEFAULT_DECK;
  games[gameId] = {
    id: gameId,
    deck,
    players: {},
    revealed: false,
    createdAt: now,
    lastActivityAt: now,
    countdown: null,
    countdownTimer: null,
    stationIndex: crypto.randomInt(STATION_COUNT),
  };
  res.json({ gameId, deck });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", version: VERSION });
});

app.get("/games/:gameId", (req, res) => {
  const ip = getRequestIp(req);
  const rate = readGameLimiter.consume(ip, protectionConfig.readGameLimitPerMin);
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec));
    return res.status(429).json({ error: "Zu viele Anfragen. Bitte kurz warten." });
  }

  const state = getGameState(req.params.gameId);
  if (!state) return res.status(404).json({ error: "Game not found" });
  res.json(state);
});

// Reject excess Socket.IO connections before room join to keep RAM & file descriptors bounded.
io.use((socket, next) => {
  const ip = getSocketIp(socket);
  const ipCount = socketsByIp.get(ip) ?? 0;
  if (activeSocketCount >= protectionConfig.maxTotalSockets) {
    return next(new Error("Server ausgelastet. Bitte gleich nochmal versuchen."));
  }
  if (ipCount >= protectionConfig.maxSocketsPerIp) {
    return next(new Error("Zu viele gleichzeitige Verbindungen von dieser Verbindung."));
  }
  socket.data.clientIp = ip;
  next();
});

io.on("connection", (socket) => {
  const clientIp = socket.data.clientIp || getSocketIp(socket);
  activeSocketCount++;
  socketsByIp.set(clientIp, (socketsByIp.get(clientIp) ?? 0) + 1);

  let gameId = null;
  let playerName = null;
  let eventWindowStart = Date.now();
  let eventCountInWindow = 0;
  const emojiBucket = new TokenBucket(protectionConfig.emojiBurst, protectionConfig.emojiRefillPerSec);

  const allowSocketEvent = () => {
    const now = Date.now();
    if (now - eventWindowStart >= 5_000) {
      eventWindowStart = now;
      eventCountInWindow = 0;
    }
    eventCountInWindow++;
    return eventCountInWindow <= protectionConfig.socketEventsPer5s;
  };

  const game = () => games[gameId];
  const touchGame = (target = game()) => {
    if (target) target.lastActivityAt = Date.now();
  };
  const broadcast = () => io.to(gameId).emit("game-updated", getGameState(gameId));
  // The acting player sees their own card; everyone else sees it hidden.
  const broadcastFrom = () => {
    socket.emit("game-updated", getGameState(gameId, socket.id));
    socket.to(gameId).emit("game-updated", getGameState(gameId));
  };
  // Every socket sits in a room named after its id: send each player their own view.
  const broadcastPersonalized = () => {
    const current = game();
    if (!current) return;
    for (const id of Object.keys(current.players)) {
      io.to(id).emit("game-updated", getGameState(gameId, id));
    }
  };
  const requireGame = () => {
    if (game()) return true;
    socket.emit("error", { message: "Not in an active game" });
    return false;
  };

  socket.on("join-game", (payload = {}) => {
    if (!allowSocketEvent()) return;
    const { gameId: requestedId, playerName: rawName, avatar } = payload ?? {};
    const target = games[requestedId];
    if (!target) {
      socket.emit("error", { message: "Game not found" });
      return;
    }

    const name = typeof rawName === "string" ? rawName.trim().slice(0, MAX_PLAYER_NAME_LEN) : "";
    if (!name) {
      socket.emit("error", { message: "Invalid player name" });
      return;
    }

    // A reload reconnects with a new socket id: replace the stale entry with the same name.
    let replacing = false;
    for (const [id, player] of Object.entries(target.players)) {
      if (player.name === name && id !== socket.id) {
        delete target.players[id];
        replacing = true;
      }
    }

    if (!replacing && !target.players[socket.id] && Object.keys(target.players).length >= MAX_PLAYERS) {
      socket.emit("error", { message: "Waggon voll! Bitte starte einen neuen Zug." });
      return;
    }

    gameId = requestedId;
    playerName = name;
    touchGame(target);

    target.players[socket.id] = { id: socket.id, name, avatar: normalizeAvatar(avatar), card: null };
    socket.join(gameId);
    broadcastPersonalized();
    console.log(`Player ${name} (${normalizeAvatar(avatar)}) joined game ${gameId}`);
  });

  socket.on("change-avatar", ({ avatar } = {}) => {
    if (!allowSocketEvent()) return;
    if (!requireGame()) return;
    if (!VALID_AVATARS.includes(avatar)) {
      socket.emit("error", { message: "Invalid avatar" });
      return;
    }
    const player = game().players[socket.id];
    if (!player) {
      socket.emit("error", { message: "Player not found in game" });
      return;
    }
    player.avatar = avatar;
    touchGame();
    broadcastPersonalized();
  });

  socket.on("select-card", ({ card } = {}) => {
    if (!allowSocketEvent()) return;
    if (!requireGame()) return;
    const current = game();
    const validCards =
      current.deck === "custom" && current.customDeck
        ? current.customDeck.values
        : DECKS[Object.hasOwn(DECKS, current.deck) ? current.deck : DEFAULT_DECK];
    if (!validCards.includes(card)) {
      socket.emit("error", { message: "Invalid card value" });
      return;
    }
    const player = current.players[socket.id];
    if (!player) {
      socket.emit("error", { message: "Player not found in game" });
      return;
    }
    player.card = card;
    touchGame(current);
    broadcastFrom();
  });

  socket.on("start-countdown", () => {
    if (!allowSocketEvent()) return;
    if (!requireGame() || game().countdown) return; // ignore double clicks

    const id = gameId;
    const current = games[id];
    current.countdown = 3;
    touchGame(current);
    broadcast();

    current.countdownTimer = setInterval(() => {
      const live = games[id];
      if (!live) return clearInterval(current.countdownTimer);

      live.countdown--;
      if (live.countdown <= 0) {
        clearInterval(live.countdownTimer);
        live.countdownTimer = null;
        live.countdown = null;
        live.revealed = true;
      }
      touchGame(live);
      io.to(id).emit("game-updated", getGameState(id));
    }, 1000);
  });

  socket.on("new-round", () => {
    if (!allowSocketEvent()) return;
    if (!requireGame()) return;
    const current = game();
    if (current.countdownTimer) {
      clearInterval(current.countdownTimer);
      current.countdownTimer = null;
    }
    current.revealed = false;
    current.countdown = null;
    current.stationIndex = ((current.stationIndex ?? 0) + 1) % STATION_COUNT;
    for (const player of Object.values(current.players)) player.card = null;
    touchGame(current);
    broadcast();
  });

  socket.on("throw-emoji", (payload) => {
    if (!requireGame()) return;
    if (!emojiBucket.take()) return; // silently drop excess spam bursts
    const { targetPlayerId, emoji } = payload ?? {};
    const current = game();
    if (!current.players[socket.id]) return;
    if (typeof targetPlayerId !== "string" || targetPlayerId === socket.id || !current.players[targetPlayerId]) {
      return;
    }
    if (typeof emoji !== "string" || emoji.trim().length === 0 || emoji.length > 32) {
      return;
    }

    touchGame(current);
    io.to(gameId).emit("emoji-thrown", {
      id: crypto.randomUUID(),
      fromPlayerId: socket.id,
      targetPlayerId,
      emoji: emoji.trim(),
    });
  });

  socket.on("disconnect", () => {
    activeSocketCount = Math.max(0, activeSocketCount - 1);
    const nextIpCount = (socketsByIp.get(clientIp) ?? 1) - 1;
    if (nextIpCount <= 0) socketsByIp.delete(clientIp);
    else socketsByIp.set(clientIp, nextIpCount);

    const current = game();
    if (!current) return;

    delete current.players[socket.id];
    const remaining = Object.keys(current.players);
    if (remaining.length === 0) {
      deleteGame(gameId);
      console.log(`Game ${gameId} removed (no players left)`);
      return;
    }
    touchGame(current);
    // Every socket sits in a room named after its id: send each player their own view.
    for (const id of remaining) io.to(id).emit("game-updated", getGameState(gameId, id));
    console.log(`Player ${playerName ?? socket.id} left game ${gameId}`);
  });
});

// Game state as seen by `forPlayerId`: other players' cards stay hidden (true) until revealed.
function getGameState(gameId, forPlayerId = null) {
  const game = games[gameId];
  if (!game) return null;

  const players = {};
  for (const [id, player] of Object.entries(game.players)) {
    const visible = game.revealed || id === forPlayerId;
    players[id] = { ...player, card: visible || player.card === null ? player.card : true };
  }

  const deck = normalizeDeck(game.deck);
  const state = {
    id: game.id,
    deck,
    players,
    revealed: game.revealed,
    average: game.revealed ? calculateAverage(game) : null,
    countdown: game.countdown,
    stationIndex: game.stationIndex ?? 0,
  };
  if (deck === "custom" && game.customDeck) {
    state.customDeck = {
      name: game.customDeck.name,
      values: game.customDeck.values,
    };
  }
  return state;
}

// Average of numeric cards (one decimal) or nearest ordinal size/value; "?" and "☕" don't count.
function calculateAverage(game) {
  const deck = normalizeDeck(game.deck);
  if (deck === "tshirt") {
    const ranks = Object.values(game.players)
      .map((player) => TSHIRT_SIZES.indexOf(player.card))
      .filter((rank) => rank >= 0);
    if (ranks.length === 0) return null;
    const avgRank = ranks.reduce((sum, rank) => sum + rank, 0) / ranks.length;
    return TSHIRT_SIZES[Math.round(avgRank)];
  }
  if (deck === "custom" && game.customDeck) {
    const core = game.customDeck.coreValues ?? game.customDeck.values.filter((v) => v !== "?" && v !== "☕");
    if (core.length === 0) return null;
    const allNumeric = core.every((v) => typeof v === "number");
    if (allNumeric) {
      const nums = Object.values(game.players)
        .map((player) => player.card)
        .filter((card) => typeof card === "number");
      if (nums.length === 0) return null;
      return (nums.reduce((sum, card) => sum + card, 0) / nums.length).toFixed(1);
    }
    const coreStrings = core.map((v) => String(v));
    const ranks = Object.values(game.players)
      .map((player) => (player.card === null || player.card === true ? -1 : coreStrings.indexOf(String(player.card))))
      .filter((rank) => rank >= 0);
    if (ranks.length === 0) return null;
    const avgRank = ranks.reduce((sum, rank) => sum + rank, 0) / ranks.length;
    return coreStrings[Math.round(avgRank)];
  }
  const cards = Object.values(game.players)
    .map((player) => player.card)
    .filter((card) => typeof card === "number");
  if (cards.length === 0) return null;
  return (cards.reduce((sum, card) => sum + card, 0) / cards.length).toFixed(1);
}

setInterval(() => {
  pruneExpiredGames();
  createGameLimiter.sweep();
  readGameLimiter.sweep();
}, protectionConfig.cleanupIntervalMs).unref(); // unref: don't keep test processes alive

if (require.main === module) {
  server.listen(PORT, () => console.log(`Planning Poker server v${VERSION} running on port ${PORT}`));
}

module.exports = {
  app,
  server,
  io,
  games,
  deleteGame,
  pruneExpiredGames,
  protectionConfig,
  resetProtectionState,
  getGameState,
  calculateAverage,
  DECKS,
  DEFAULT_DECK,
  normalizeDeck,
  parseCustomDeck,
  VALID_AVATARS,
  MAX_PLAYERS,
  STATION_COUNT,
};
