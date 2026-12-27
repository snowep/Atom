import {
  getAbilityModifier,
  type AbilityKey,
} from "@/game/character/types";
import { rollD20Check } from "@/game/rules/dice";
import type { RandomSource } from "@/game/rules/dice/random";
import type { D20TestInput, D20TestResult, SkillKey } from "./types";

/**
 * Atom ability vocabulary adapts the six SRD abilities:
 * Strength→Physical Power, Dexterity→Agility, Constitution→Vitality,
 * Intelligence→Comprehension, Wisdom→Perception, Charisma→Presence.
 */
export const SKILL_ABILITIES: Record<SkillKey, AbilityKey> = {
  acrobatics: "agility",
  animalHandling: "perception",
  arcana: "comprehension",
  athletics: "physicalPower",
  deception: "presence",
  history: "comprehension",
  insight: "perception",
  intimidation: "presence",
  investigation: "comprehension",
  medicine: "perception",
  nature: "comprehension",
  perception: "perception",
  performance: "presence",
  persuasion: "presence",
  religion: "comprehension",
  sleightOfHand: "agility",
  stealth: "agility",
  survival: "perception",
};

export function getAbilityForSkill(skill: SkillKey): AbilityKey {
  return SKILL_ABILITIES[skill];
}

/**
 * SRD 5.2.1 proficiency progression by character level.
 * The same table is also used by the SRD for creature challenge ratings.
 */
export function getProficiencyBonus(level: number): number {
  if (!Number.isInteger(level) || level < 1 || level > 30) {
    throw new RangeError("Level must be an integer between 1 and 30.");
  }
  if (level <= 4) return 2;
  if (level <= 8) return 3;
  if (level <= 12) return 4;
  if (level <= 16) return 5;
  if (level <= 20) return 6;
  if (level <= 24) return 7;
  if (level <= 28) return 8;
  return 9;
}

export function getAppliedProficiencyBonus(
  level: number,
  proficient: boolean,
  expertise = false,
): number {
  if (expertise && !proficient) {
    throw new RangeError("Expertise requires proficiency.");
  }
  if (!proficient) return 0;
  const bonus = getProficiencyBonus(level);
  return expertise ? bonus * 2 : bonus;
}

export type D20ModifierInput = {
  abilityScore: number;
  level: number;
  proficient?: boolean;
  expertise?: boolean;
  otherModifier?: number;
};

export type D20ModifierBreakdown = {
  abilityModifier: number;
  proficiencyBonus: number;
  proficiencyApplied: number;
  otherModifier: number;
  totalModifier: number;
};

export function calculateD20Modifier(input: D20ModifierInput): D20ModifierBreakdown {
  const abilityModifier = getAbilityModifier(input.abilityScore);
  const proficiencyBonus = getProficiencyBonus(input.level);
  const proficiencyApplied = getAppliedProficiencyBonus(
    input.level,
    input.proficient ?? false,
    input.expertise ?? false,
  );
  const otherModifier = input.otherModifier ?? 0;

  if (!Number.isSafeInteger(otherModifier) || Math.abs(otherModifier) > 1_000_000) {
    throw new RangeError("Other modifier must be an integer between -1,000,000 and 1,000,000.");
  }

  return {
    abilityModifier,
    proficiencyBonus,
    proficiencyApplied,
    otherModifier,
    totalModifier: abilityModifier + proficiencyApplied + otherModifier,
  };
}

export function resolveD20Test(
  input: D20TestInput,
  randomSource?: RandomSource,
): D20TestResult {
  if (!Number.isSafeInteger(input.targetNumber) || input.targetNumber < 1 || input.targetNumber > 1_000_000) {
    throw new RangeError("Target number must be an integer between 1 and 1,000,000.");
  }
  const modifiers = calculateD20Modifier(input);
  const roll = rollD20Check(input.mode ?? "normal", {
    ...(randomSource ? { randomSource } : {}),
    context: { purpose: input.kind, source: "M1 D20 rules engine" },
  });
  const total = roll.total + modifiers.totalModifier;

  return {
    kind: input.kind,
    ability: input.ability,
    abilityScore: input.abilityScore,
    abilityModifier: modifiers.abilityModifier,
    proficiencyBonus: modifiers.proficiencyBonus,
    proficiencyApplied: modifiers.proficiencyApplied,
    otherModifier: modifiers.otherModifier,
    targetNumber: input.targetNumber,
    roll,
    total,
    success: total >= input.targetNumber,
  };
}
