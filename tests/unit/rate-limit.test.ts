import { beforeEach, describe, expect, it } from "vitest";
import { __resetRateLimitsForTests, consumeApiRateLimit } from "@/server/http/rate-limit";
import { getApiRateLimitRule } from "@/server/http/rate-limit-rules";

describe("API sliding-window rate limiter", () => {
  beforeEach(() => __resetRateLimitsForTests());

  it("keeps the production character-creation limit scoped to ten requests", () => {
    expect(getApiRateLimitRule("POST /api/characters")).toEqual({ limit: 10, windowMs: 60_000 });
  });

  it("matches condition mutation routes to their configured production limits", () => {
    expect(getApiRateLimitRule("POST /api/characters/[id]/conditions")).toEqual({ limit: 30, windowMs: 60_000 });
    expect(getApiRateLimitRule("PATCH /api/characters/[id]/conditions")).toEqual({ limit: 30, windowMs: 60_000 });
    expect(getApiRateLimitRule("DELETE /api/characters/[id]/conditions")).toEqual({ limit: 30, windowMs: 60_000 });
  });

  it("allows requests up to the configured limit and rejects the next", () => {
    const rule = { limit: 3, windowMs: 60_000 };
    expect(consumeApiRateLimit("dice", 1_000, rule).allowed).toBe(true);
    expect(consumeApiRateLimit("dice", 2_000, rule).allowed).toBe(true);
    expect(consumeApiRateLimit("dice", 3_000, rule).allowed).toBe(true);
    expect(consumeApiRateLimit("dice", 4_000, rule)).toEqual({
      allowed: false,
      retryAfterSeconds: 57,
    });
  });

  it("expires requests individually rather than resetting at a fixed boundary", () => {
    const rule = { limit: 2, windowMs: 10_000 };
    consumeApiRateLimit("dice", 1_000, rule);
    consumeApiRateLimit("dice", 8_000, rule);
    expect(consumeApiRateLimit("dice", 10_500, rule)).toEqual({
      allowed: false,
      retryAfterSeconds: 1,
    });
    expect(consumeApiRateLimit("dice", 10_001, rule).allowed).toBe(false);
    expect(consumeApiRateLimit("dice", 11_001, rule).allowed).toBe(true);
  });

  it("tracks different routes independently", () => {
    const rule = { limit: 1, windowMs: 60_000 };
    consumeApiRateLimit("route-a", 9_000, rule);
    expect(consumeApiRateLimit("route-b", 9_000, rule).allowed).toBe(true);
  });

  it("does not extend a blocked request's window", () => {
    const rule = { limit: 1, windowMs: 10_000 };
    consumeApiRateLimit("dice", 1_000, rule);
    consumeApiRateLimit("dice", 2_000, rule);
    expect(consumeApiRateLimit("dice", 11_001, rule).allowed).toBe(true);
  });
});
