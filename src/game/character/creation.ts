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

export function getPointBuyCost(scores: AbilityScores): number {
  return Object.values(scores).reduce((total, score) => {
    const cost = POINT_BUY_COSTS[score];
    if (cost === undefined) {
      throw new RangeError("Starting ability scores must each be between 8 and 15.");
    }
    return total + cost;
  }, 0);
}
