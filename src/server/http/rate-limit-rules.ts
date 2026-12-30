import type { RateLimitRule } from "@/server/http/rate-limit";

/** Route-specific limits for Atom's local, single-player runtime. */
export const RATE_LIMITS = {
  "POST /api/dice/roll": { limit: 60, windowMs: 60_000 },
  "POST /api/characters": { limit: 10, windowMs: 60_000 },
  "POST /api/characters/[id]/conditions": { limit: 30, windowMs: 60_000 },
  "PATCH /api/characters/[id]/conditions": { limit: 30, windowMs: 60_000 },
  "DELETE /api/characters/[id]/conditions": { limit: 30, windowMs: 60_000 },
  "POST /api/characters/[id]/health": { limit: 30, windowMs: 60_000 },
  "POST /api/characters/inventory": { limit: 20, windowMs: 60_000 },
  "PATCH /api/characters/inventory": { limit: 30, windowMs: 60_000 },
  "DELETE /api/characters/inventory": { limit: 30, windowMs: 60_000 },
  "POST /api/combat/weapon-attack": { limit: 30, windowMs: 60_000 },
  "POST /api/economy/buy": { limit: 30, windowMs: 60_000 },
  "POST /api/economy/craft": { limit: 20, windowMs: 60_000 },
  "POST /api/economy/sell": { limit: 30, windowMs: 60_000 },
  "POST /api/encounters/attack": { limit: 20, windowMs: 60_000 },
  "POST /api/encounters/end-turn": { limit: 20, windowMs: 60_000 },
  "POST /api/player-world/gather": { limit: 30, windowMs: 60_000 },
  "POST /api/player-world/interact": { limit: 30, windowMs: 60_000 },
  "POST /api/player-world/travel": { limit: 30, windowMs: 60_000 },
  "POST /api/rules/d20-test": { limit: 30, windowMs: 60_000 },
  "POST /api/world/advance": { limit: 5, windowMs: 60_000 },
} satisfies Record<string, RateLimitRule>;

export function getApiRateLimitRule(routeKey: string): RateLimitRule | undefined {
  const rule = RATE_LIMITS[routeKey as keyof typeof RATE_LIMITS];
  if (!rule || process.env.ATOM_E2E_TEST_MODE !== "1") return rule;

  // Browser projects share one local Next.js server; keep requests independent
  // of test scheduling while unit tests continue to exercise production limits.
  return { ...rule, limit: Math.max(rule.limit, 120) };
}
