import { getAbilityModifier, type AbilityKey, type SkillKey } from "@/game/character/types";
import { rollD20Check } from "@/game/rules/dice";
import { CryptoRandomSource } from "@/game/rules/dice/random";
import type { RandomSource } from "@/game/rules/dice/random";
import type { D20TestInput, D20TestResult } from "./types";

/** Maps the SRD ability/skill framework into Atom's adapted six-attribute vocabulary. */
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

/** SRD 5.2.1 character progression ends at level 20. */
export function getProficiencyBonus(level: number): number {
  if (!Number.isInteger(level) || level < 1 || level > 20) {
    throw new RangeError("Level must be an integer between 1 and 20.");
  }
  if (level <= 4) return 2;
  if (level <= 8) return 3;
  if (level <= 12) return 4;
  if (level <= 16) return 5;
  return 6;
}

export function getAppliedProficiencyBonus(level: number, proficient: boolean, expertise = false): number {
  if (expertise && !proficient) throw new RangeError("Expertise requires proficiency.");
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


export type ContestedAbilityCheckInput = D20ModifierInput & {
  mode?: "normal" | "advantage" | "disadvantage";
  context?: import("@/game/rules/dice/types").DiceRollContext;
};

export type ContestedAbilityCheckSide = {
  roll: import("@/game/rules/dice/types").DiceRollRecord;
  modifiers: D20ModifierBreakdown;
  total: number;
};

export type ContestedAbilityCheckResult = {
  first: ContestedAbilityCheckSide;
  second: ContestedAbilityCheckSide;
  winner: "first" | "second" | null;
  tied: boolean;
};

/**
 * Resolves opposed ability checks. Equal totals produce a tie, leaving the
 * pre-contest state unchanged as required by the contested-check procedure.
 */
export function resolveContestedAbilityCheck(
  firstInput: ContestedAbilityCheckInput,
  secondInput: ContestedAbilityCheckInput,
  randomSource?: RandomSource,
): ContestedAbilityCheckResult {
  const source = randomSource ?? new (requireCryptoRandomSource())();
  const resolveSide = (input: ContestedAbilityCheckInput, side: "first" | "second"): ContestedAbilityCheckSide => {
    const modifiers = calculateD20Modifier(input);
    const roll = rollD20Check(input.mode ?? "normal", {
      randomSource: source,
      context: {
        ...input.context,
        purpose: "contested-ability-check",
        source: input.context?.source ?? "M1 contested ability check (" + side + ")",
      },
    });
    return { roll, modifiers, total: roll.total + modifiers.totalModifier };
  };

  const first = resolveSide(firstInput, "first");
  const second = resolveSide(secondInput, "second");
  return {
    first,
    second,
    winner: first.total === second.total ? null : first.total > second.total ? "first" : "second",
    tied: first.total === second.total,
  };
}

function requireCryptoRandomSource() {
  return CryptoRandomSource;
}

export function resolveD20Test(input: D20TestInput, randomSource?: RandomSource): D20TestResult {
  if (!Number.isSafeInteger(input.targetNumber) || input.targetNumber < 1 || input.targetNumber > 1_000_000) {
    throw new RangeError("Target number must be an integer between 1 and 1,000,000.");
  }
  const modifiers = calculateD20Modifier(input);
  const roll = rollD20Check(input.mode ?? "normal", {
    ...(randomSource ? { randomSource } : {}),
    context: {
      ...input.context,
      purpose: input.kind,
      source: input.context?.source ?? "M1 D20 rules engine",
    },
  });
  const total = roll.total + modifiers.totalModifier;
  const naturalRoll = roll.total;
  const criticalHit = input.kind === "attack-roll" && naturalRoll === 20;
  const automaticMiss = input.kind === "attack-roll" && naturalRoll === 1;
  const automaticFailure = input.automaticFailure ?? false;
  const success = automaticFailure
    ? false
    : input.kind === "attack-roll"
      ? criticalHit || (!automaticMiss && total >= input.targetNumber)
      : total >= input.targetNumber;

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
    naturalRoll,
    criticalHit,
    ...(automaticFailure ? { automaticFailure: true } : {}),
    total,
    success,
  };
}
