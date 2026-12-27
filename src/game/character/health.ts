import { z } from "zod";
import { getAbilityModifier } from "@/game/character/types";

export const HIT_DICE = [6, 8, 10, 12] as const;
export const HitDieSchema = z.union([z.literal(6), z.literal(8), z.literal(10), z.literal(12)]);
export type HitDie = (typeof HIT_DICE)[number];

export function getHitDieAverage(hitDie: HitDie): number {
  return Math.floor(hitDie / 2) + 1;
}

export function getHitPointsPerLevel(hitDie: HitDie, vitalityScore: number): number {
  return Math.max(1, getHitDieAverage(hitDie) + getAbilityModifier(vitalityScore));
}

/**
 * Maximum HP uses the maximum Hit Die at level 1, then the fixed average
 * (rounded up) plus the Vitality modifier for each additional level.
 */
export function calculateMaxHitPoints(input: {
  hitDie: HitDie;
  vitalityScore: number;
  level: number;
}): number {
  if (!Number.isInteger(input.level) || input.level < 1 || input.level > 20) {
    throw new RangeError("Character level must be between 1 and 20.");
  }
  const vitalityModifier = getAbilityModifier(input.vitalityScore);
  const firstLevel = Math.max(1, input.hitDie + vitalityModifier);
  const laterLevels = Math.max(1, input.level - 1) - 1 + 1;
  const perAdditionalLevel = getHitPointsPerLevel(input.hitDie, input.vitalityScore);
  return firstLevel + (input.level - 1) * perAdditionalLevel;
}

export function getHitDiceRecoveredOnLongRest(level: number): number {
  if (!Number.isInteger(level) || level < 1 || level > 20) {
    throw new RangeError("Character level must be between 1 and 20.");
  }
  return Math.max(1, Math.ceil(level / 2));
}
