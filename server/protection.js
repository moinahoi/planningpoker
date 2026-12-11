// Lightweight zero-dependency overload protection for single-instance VPS deployments.

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function createDefaultConfig(env = process.env) {
  return {
    maxActiveGames: parsePositiveInt(env.MAX_ACTIVE_GAMES, 200),
    maxTotalSockets: parsePositiveInt(env.MAX_TOTAL_SOCKETS, 1000),
    maxSocketsPerIp: parsePositiveInt(env.MAX_SOCKETS_PER_IP, 40),
    createGameLimitPerMin: parsePositiveInt(env.CREATE_GAME_LIMIT_PER_MIN, 30),
    readGameLimitPerMin: parsePositiveInt(env.READ_GAME_LIMIT_PER_MIN, 120),
    socketEventsPer5s: parsePositiveInt(env.SOCKET_EVENTS_PER_5S, 25),
    emojiBurst: parsePositiveInt(env.EMOJI_BURST, 6),
    emojiRefillPerSec: parsePositiveInt(env.EMOJI_REFILL_PER_SEC, 2),
    gameTtlMs: parsePositiveInt(env.GAME_TTL_MS, 60 * 60 * 1000),
    gameIdleTtlMs: parsePositiveInt(env.GAME_IDLE_TTL_MS, 30 * 60 * 1000),
    emptyGameTtlMs: parsePositiveInt(env.EMPTY_GAME_TTL_MS, 2 * 60 * 1000),
    cleanupIntervalMs: parsePositiveInt(env.CLEANUP_INTERVAL_MS, 60 * 1000),
    maxTrackedIps: 5000,
  };
}

function normalizeIp(raw) {
  if (typeof raw !== "string" || !raw.trim()) return "unknown";
  // Behind a single reverse proxy (trust proxy = 1), take the first forwarded client IP.
  const first = raw.split(",")[0].trim();
  return first.replace(/^::ffff:/, "") || "unknown";
}

function getRequestIp(req) {
  return normalizeIp(req.ip || req.headers?.["x-forwarded-for"] || req.socket?.remoteAddress || "unknown");
}

function getSocketIp(socket) {
  const forwarded = socket.handshake?.headers?.["x-forwarded-for"];
  return normalizeIp(forwarded || socket.handshake?.address || "unknown");
}

// Fixed-window rate limiter with bounded IP map size so spoofed IP floods cannot exhaust RAM.
class IpRateLimiter {
  constructor(windowMs, maxTrackedIps = 5000) {
    this.windowMs = windowMs;
    this.maxTrackedIps = maxTrackedIps;
    this.buckets = new Map();
  }

  consume(ip, limit, now = Date.now()) {
    const entry = this.buckets.get(ip);
    if (!entry || now >= entry.resetAt) {
      if (!entry && this.buckets.size >= this.maxTrackedIps) {
        this.sweep(now);
        if (this.buckets.size >= this.maxTrackedIps) {
          const oldestKey = this.buckets.keys().next().value;
          if (oldestKey !== undefined) this.buckets.delete(oldestKey);
        }
      }
      const fresh = { count: 1, resetAt: now + this.windowMs };
      this.buckets.set(ip, fresh);
      return { allowed: true, retryAfterSec: 0 };
    }

    if (entry.count >= limit) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      return { allowed: false, retryAfterSec };
    }

    entry.count++;
    return { allowed: true, retryAfterSec: 0 };
  }

  sweep(now = Date.now()) {
    for (const [ip, entry] of this.buckets.entries()) {
      if (now >= entry.resetAt) this.buckets.delete(ip);
    }
  }

  clear() {
    this.buckets.clear();
  }
}

// Per-socket token bucket used to cap bursty broadcast-amplifying events (e.g. throw-emoji).
class TokenBucket {
  constructor(capacity, refillPerSec, now = Date.now()) {
    this.capacity = capacity;
    this.refillPerSec = refillPerSec;
    this.tokens = capacity;
    this.lastRefill = now;
  }

  take(now = Date.now()) {
    const elapsedSec = Math.max(0, (now - this.lastRefill) / 1000);
    if (elapsedSec > 0) {
      this.tokens = Math.min(this.capacity, this.tokens + elapsedSec * this.refillPerSec);
      this.lastRefill = now;
    }
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }
}

module.exports = {
  createDefaultConfig,
  normalizeIp,
  getRequestIp,
  getSocketIp,
  IpRateLimiter,
  TokenBucket,
};
