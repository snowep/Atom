import type { AbilityKey } from "@/game/character/types";
import type { D20CheckMode, DiceRollContext, DiceRollRecord } from "@/game/rules/dice/types";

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
  automaticFailure?: boolean;
  context?: DiceRollContext;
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
  naturalRoll: number;
  criticalHit: boolean;
  automaticFailure?: boolean;
  total: number;
  success: boolean;
};
