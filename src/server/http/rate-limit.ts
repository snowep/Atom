const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;
const windows = new Map<string, { startedAt: number; count: number }>();

export type RateLimitDecision = {
  allowed: boolean;
  retryAfterSeconds: number;
};

/** Process-local, route-scoped limiter suitable for Atom's single-instance local server. */
export function consumeApiRateLimit(routeKey: string, now = Date.now()): RateLimitDecision {
  if (!routeKey.trim()) throw new TypeError("A route key is required.");

  let window = windows.get(routeKey);
  if (!window || now - window.startedAt >= WINDOW_MS || now < window.startedAt) {
    window = { startedAt: now, count: 0 };
    windows.set(routeKey, window);
  }

  if (window.count >= MAX_REQUESTS_PER_WINDOW) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((WINDOW_MS - (now - window.startedAt)) / 1000)),
    };
  }

  window.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function apiRateLimitResponse(routeKey: string): Response | null {
  const decision = consumeApiRateLimit(routeKey);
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
