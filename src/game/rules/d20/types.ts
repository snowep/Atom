import type { AbilityKey } from "@/game/character/types";
import type { D20CheckMode, DiceRollRecord } from "@/game/rules/dice/types";

export const SKILL_KEYS = [
  "acrobatics",
  "animalHandling",
  "arcana",
  "athletics",
  "deception",
  "history",
  "insight",
  "intimidation",
  "investigation",
  "medicine",
  "nature",
  "perception",
  "performance",
  "persuasion",
  "religion",
  "sleightOfHand",
  "stealth",
  "survival",
] as const;

export type SkillKey = (typeof SKILL_KEYS)[number];
export type D20TestKind = "ability-check" | "saving-throw" | "attack-roll";

export type D20TestInput = {
  kind: D20TestKind;
  ability: AbilityKey;
  abilityScore: number;
  level: number;
  proficient?: boolean;
  expertise?: boolean;
  otherModifier?: number;
  targetNumber: number;
  mode?: D20CheckMode;
};

export type D20TestResult = {
  kind: D20TestKind;
  ability: AbilityKey;
  abilityScore: number;
  abilityModifier: number;
  proficiencyBonus: number;
  proficiencyApplied: number;
  otherModifier: number;
  targetNumber: number;
  roll: DiceRollRecord;
  total: number;
  success: boolean;
};
