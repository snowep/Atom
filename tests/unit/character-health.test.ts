import { describe, expect, it } from "vitest";
import {
  calculateMaxHitPoints,
  getHitDiceRecoveredOnLongRest,
  getHitPointsPerLevel,
} from "@/game/character/health";

describe("character health progression", () => {
  it("uses maximum Hit Die at first level and fixed average on later levels", () => {
    expect(calculateMaxHitPoints({ hitDie: 8, vitalityScore: 14, level: 1 })).toBe(10);
    expect(getHitPointsPerLevel(8, 14)).toBe(7);
    expect(calculateMaxHitPoints({ hitDie: 8, vitalityScore: 14, level: 3 })).toBe(24);
  });

  it("never grants less than one hit point per level", () => {
    expect(calculateMaxHitPoints({ hitDie: 6, vitalityScore: 1, level: 1 })).toBe(1);
    expect(getHitPointsPerLevel(6, 1)).toBe(1);
    expect(calculateMaxHitPoints({ hitDie: 6, vitalityScore: 1, level: 3 })).toBe(3);
  });

  it("recovers at least one and otherwise half the character's Hit Dice on a long rest", () => {
    expect(getHitDiceRecoveredOnLongRest(1)).toBe(1);
    expect(getHitDiceRecoveredOnLongRest(4)).toBe(2);
    expect(getHitDiceRecoveredOnLongRest(5)).toBe(3);
  });
});
