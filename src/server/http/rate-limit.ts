import { getApiRateLimitRule } from "@/server/http/rate-limit-rules";

export type RateLimitRule = {
  /** Maximum requests allowed during the sliding window. */
  limit: number;
  /** Sliding window duration in milliseconds. */
  windowMs: number;
};

export type RateLimitDecision =
  | { allowed: true; retryAfterSeconds: 0 }
  | { allowed: false; retryAfterSeconds: number };

type Bucket = { timestamps: number[] };

const DEFAULT_RULE: RateLimitRule = { limit: 30, windowMs: 60_000 };
const MAX_TRACKED_AGE_MS = 60 * 60 * 1000;
const SWEEP_INTERVAL_MS = 5 * 60 * 1000;
const buckets = new Map<string, Bucket>();
let lastSweep = Date.now();

function sweep(now: number): void {
  if (now - lastSweep < SWEEP_INTERVAL_MS) return;
  lastSweep = now;
  const cutoff = now - MAX_TRACKED_AGE_MS;
  for (const [key, bucket] of buckets) {
    bucket.timestamps = bucket.timestamps.filter((timestamp) => timestamp > cutoff);
    if (bucket.timestamps.length === 0) buckets.delete(key);
  }
}

/**
 * Process-local sliding-window limiter. Atom currently runs as one local
 * instance, so route-scoped keys are sufficient; do not trust caller-supplied
 * forwarding headers as client identity.
 */
export function consumeApiRateLimit(
  routeKey: string,
  now = Date.now(),
  rule: RateLimitRule = DEFAULT_RULE,
): RateLimitDecision {
  if (!routeKey.trim()) throw new TypeError("A route key is required.");
  if (!Number.isSafeInteger(rule.limit) || rule.limit < 1) throw new RangeError("Rate limit must be a positive integer.");
  if (!Number.isSafeInteger(rule.windowMs) || rule.windowMs < 1 || rule.windowMs > MAX_TRACKED_AGE_MS) {
    throw new RangeError("Rate limit window must be between 1ms and 1 hour.");
  }

  sweep(now);
  const bucket = buckets.get(routeKey) ?? { timestamps: [] };
  const windowStart = now - rule.windowMs;
  bucket.timestamps = bucket.timestamps.filter((timestamp) => timestamp > windowStart);

  if (bucket.timestamps.length >= rule.limit) {
    const retryAfterMs = bucket.timestamps[0] + rule.windowMs - now;
    buckets.set(routeKey, bucket);
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)) };
  }

  bucket.timestamps.push(now);
  buckets.set(routeKey, bucket);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function apiRateLimitResponse(routeKey: string, rule?: RateLimitRule): Response | null {
  const decision = consumeApiRateLimit(routeKey, Date.now(), rule ?? getApiRateLimitRule(routeKey) ?? DEFAULT_RULE);
  if (decision.allowed) return null;
  return Response.json(
    { error: "Too many requests. Please wait before trying again." },
    {
      status: 429,
      headers: {
        "Cache-Control": "no-store",
        "Retry-After": String(decision.retryAfterSeconds),
      },
    },
  );
}

/** Test-only reset to isolate sliding-window cases. */
export function __resetRateLimitsForTests(): void {
  buckets.clear();
  lastSweep = Date.now();
}
