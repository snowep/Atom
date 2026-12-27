import { z } from "zod";
import type { D20TestKind } from "@/game/rules/d20/types";

export const CHARACTER_CONDITION_IDS = [
  "blinded", "charmed", "deafened", "frightened", "grappled", "incapacitated",
  "invisible", "paralyzed", "petrified", "poisoned", "prone", "restrained",
  "stunned", "unconscious",
] as const;

export const CharacterConditionIdSchema = z.enum(CHARACTER_CONDITION_IDS);
export type CharacterConditionId = (typeof CHARACTER_CONDITION_IDS)[number];

export const CharacterConditionSchema = z.object({
  id: z.string().uuid(),
  characterId: z.string().uuid(),
  condition: CharacterConditionIdSchema,
  sourceActorId: z.string().uuid().nullable(),
  remainingTurns: z.number().int().min(1).max(1000).nullable(),
  appliedAt: z.string().datetime(),
}).strict();

export type CharacterCondition = z.infer<typeof CharacterConditionSchema>;
export type D20Mode = "normal" | "advantage" | "disadvantage";

export type ConditionEffects = {
  canAct: boolean;
  canMove: boolean;
  movementMode: "normal" | "crawl" | "none";
  automaticFailure: boolean;
  rollMode: D20Mode;
};

export type TargetAttackEffects = {
  rollMode: D20Mode;
  criticalHitOnHit: boolean;
};

export type ConditionSource = Pick<CharacterCondition, "condition" | "sourceActorId">;

const INCAPACITATING: ReadonlySet<CharacterConditionId> = new Set([
  "incapacitated", "paralyzed", "petrified", "stunned", "unconscious",
]);
const IMMOBILIZING: ReadonlySet<CharacterConditionId> = new Set([
  "grappled", "paralyzed", "petrified", "restrained", "stunned", "unconscious",
]);

function combineModes(requested: D20Mode, effect: D20Mode): D20Mode {
  const advantage = requested === "advantage" || effect === "advantage";
  const disadvantage = requested === "disadvantage" || effect === "disadvantage";
  if (advantage === disadvantage) return "normal";
  return advantage ? "advantage" : "disadvantage";
}

export function getConditionEffects(
  conditions: readonly CharacterConditionId[],
  kind: D20TestKind,
  ability?: "physicalPower" | "agility" | "vitality" | "comprehension" | "perception" | "presence",
  requestedMode: D20Mode = "normal",
): ConditionEffects {
  const active = new Set(conditions);
  const canAct = !conditions.some((condition) => INCAPACITATING.has(condition));
  const canMove = !conditions.some((condition) => IMMOBILIZING.has(condition));
  const movementMode = !canMove ? "none" : active.has("prone") ? "crawl" : "normal";

  const hasAdvantage = kind === "attack-roll" && active.has("invisible");
  const hasDisadvantage = kind === "attack-roll"
    ? ["blinded", "frightened", "poisoned", "prone", "restrained"].some((c) => active.has(c as CharacterConditionId))
    : kind === "ability-check"
      ? active.has("frightened") || active.has("poisoned")
      : active.has("restrained") && ability === "agility";

  const conditionMode: D20Mode = hasAdvantage === hasDisadvantage
    ? "normal"
    : hasAdvantage ? "advantage" : "disadvantage";
  const automaticFailure = kind === "saving-throw" &&
    (ability === "physicalPower" || ability === "agility") &&
    ["paralyzed", "petrified", "stunned", "unconscious"].some((c) => active.has(c as CharacterConditionId));

  return {
    canAct,
    canMove,
    movementMode,
    automaticFailure,
    rollMode: combineModes(requestedMode, conditionMode),
  };
}

/**
 * Resolves the attack-roll effects caused by a target's conditions.
 * Distance is measured in feet from attacker to target. A target within 5 feet
 * is close enough for the Prone rule and for close-range critical hits.
 */
export function getTargetAttackEffects(input: {
  conditions: readonly CharacterConditionId[];
  attackRangeFeet: number;
  requestedMode?: D20Mode;
}): TargetAttackEffects {
  if (!Number.isSafeInteger(input.attackRangeFeet) || input.attackRangeFeet < 0 || input.attackRangeFeet > 10_000) {
    throw new RangeError("Attack range must be an integer between 0 and 10,000 feet.");
  }

  const active = new Set(input.conditions);
  const withinFiveFeet = input.attackRangeFeet <= 5;
  const hasAdvantage =
    active.has("blinded") ||
    active.has("paralyzed") ||
    active.has("petrified") ||
    active.has("restrained") ||
    active.has("stunned") ||
    active.has("unconscious") ||
    (active.has("prone") && withinFiveFeet);
  const hasDisadvantage =
    active.has("invisible") ||
    (active.has("prone") && !withinFiveFeet);
  const targetMode: D20Mode = hasAdvantage === hasDisadvantage
    ? "normal"
    : hasAdvantage ? "advantage" : "disadvantage";

  return {
    rollMode: combineModes(input.requestedMode ?? "normal", targetMode),
    criticalHitOnHit: withinFiveFeet && (active.has("paralyzed") || active.has("unconscious")),
  };
}

/** A charmed actor cannot use a harmful action against the creature that charmed it. */
export function canUseHarmfulActionAgainstTarget(
  activeConditions: readonly ConditionSource[],
  targetActorId: string,
): boolean {
  return !activeConditions.some(
    (condition) => condition.condition === "charmed" && condition.sourceActorId === targetActorId,
  );
}
