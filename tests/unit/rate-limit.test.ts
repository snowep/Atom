import { describe, expect, it } from "vitest";
import { consumeApiRateLimit } from "@/server/http/rate-limit";

describe("API rate limiter", () => {
  it("allows 30 requests in a route window and rejects the next request", () => {
    const route = "test-rate-limit-" + crypto.randomUUID();
    for (let index = 0; index < 30; index += 1) {
      expect(consumeApiRateLimit(route, 1_000).allowed).toBe(true);
    }
    expect(consumeApiRateLimit(route, 1_000)).toEqual({
      allowed: false,
      retryAfterSeconds: 60,
    });
  });

  it("resets after the one-minute window", () => {
    const route = "test-rate-reset-" + crypto.randomUUID();
    for (let index = 0; index < 30; index += 1) consumeApiRateLimit(route, 5_000);
    expect(consumeApiRateLimit(route, 65_000).allowed).toBe(true);
  });

  it("keeps route windows independent", () => {
    const suffix = crypto.randomUUID();
    for (let index = 0; index < 30; index += 1) consumeApiRateLimit("route-a-" + suffix, 9_000);
    expect(consumeApiRateLimit("route-b-" + suffix, 9_000).allowed).toBe(true);
  });
});
