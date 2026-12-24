interface BucketEntry {
  timestamps: number[];
}

const store = new Map<string, BucketEntry>();

// Periodically prune stale entries to avoid unbounded memory growth
if (typeof setInterval !== "undefined") {
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      entry.timestamps = entry.timestamps.filter((ts) => now - ts < 120_000);
      if (entry.timestamps.length === 0) {
        store.delete(key);
      }
    }
  }, 60_000);
  if (typeof timer === "object" && "unref" in timer) {
    timer.unref();
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetMs: number;
}

/**
 * Sliding-window rate limiter per user/action key.
 * For multi-instance production deployments, replace with Redis/Upstash.
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  const entry = store.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((ts) => now - ts < windowMs);

  if (entry.timestamps.length >= maxRequests) {
    const oldest = entry.timestamps[0] ?? now;
    store.set(key, entry);
    return {
      allowed: false,
      remaining: 0,
      resetMs: Math.max(0, windowMs - (now - oldest)),
    };
  }

  entry.timestamps.push(now);
  store.set(key, entry);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - entry.timestamps.length),
    resetMs: windowMs,
  };
}

export function getChatRateLimit(): number {
  const n = Number(process.env.RATE_LIMIT_CHAT_PER_MINUTE || 30);
  return Number.isFinite(n) && n > 0 ? n : 30;
}

export function getApiRateLimit(): number {
  const n = Number(process.env.RATE_LIMIT_API_PER_MINUTE || 60);
  return Number.isFinite(n) && n > 0 ? n : 60;
}
