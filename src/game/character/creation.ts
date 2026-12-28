import type { AbilityScores } from "./types";

export const POINT_BUY_BUDGET = 27;

export const POINT_BUY_COSTS: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

export function getPointBuyCost(scores: AbilityScores): number | null {
  let total = 0;
  for (const score of Object.values(scores)) {
    const cost = POINT_BUY_COSTS[score];
    if (cost === undefined) return null;
    total += cost;
  }
  return total;
}
