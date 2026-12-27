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

export type ConditionResolutionContext = {
  fearSourceInLineOfSight?: boolean;
  targetActorId?: string;
  grapplerActorId?: string | null;
  checkRequiresSight?: boolean;
  checkRequiresHearing?: boolean;
};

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
  context: ConditionResolutionContext = {},
): ConditionEffects {
  const active = new Set(conditions);
  const canAct = !conditions.some((condition) => INCAPACITATING.has(condition));
  const canMove = !conditions.some((condition) => IMMOBILIZING.has(condition));
  const movementMode = !canMove ? "none" : active.has("prone") ? "crawl" : "normal";
  const frightenedPenalty = active.has("frightened") && context.fearSourceInLineOfSight === true;
  const grappledPenalty = active.has("grappled") &&
    context.targetActorId !== undefined &&
    context.targetActorId !== context.grapplerActorId;

  const hasAdvantage = kind === "attack-roll" && active.has("invisible");
  const hasDisadvantage = kind === "attack-roll"
    ? active.has("blinded") || frightenedPenalty || active.has("poisoned") ||
      active.has("prone") || active.has("restrained") || grappledPenalty
    : kind === "ability-check"
      ? frightenedPenalty || active.has("poisoned")
      : active.has("restrained") && ability === "agility";

  const conditionMode: D20Mode = hasAdvantage === hasDisadvantage
    ? "normal"
    : hasAdvantage ? "advantage" : "disadvantage";
  const physicalSaveAutomaticallyFails = kind === "saving-throw" &&
    (ability === "physicalPower" || ability === "agility") &&
    ["paralyzed", "petrified", "stunned", "unconscious"].some((c) => active.has(c as CharacterConditionId));
  const senseCheckAutomaticallyFails = kind === "ability-check" &&
    ((active.has("blinded") && context.checkRequiresSight === true) ||
      (active.has("deafened") && context.checkRequiresHearing === true));

  return {
    canAct,
    canMove,
    movementMode,
    automaticFailure: physicalSaveAutomaticallyFails || senseCheckAutomaticallyFails,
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

/** A frightened actor cannot willingly move closer to the source of its fear. */
export function canMoveCloserToTarget(
  activeConditions: readonly ConditionSource[],
  targetActorId: string,
): boolean {
  return !activeConditions.some(
    (condition) => condition.condition === "frightened" && condition.sourceActorId === targetActorId,
  );
}

/** The charmer has advantage on ability checks to interact socially with the charmed creature. */
export function getSocialInteractionMode(
  targetConditions: readonly ConditionSource[],
  actingActorId: string,
  requestedMode: D20Mode = "normal",
): D20Mode {
  const hasSocialAdvantage = targetConditions.some(
    (condition) => condition.condition === "charmed" && condition.sourceActorId === actingActorId,
  );
  return combineModes(requestedMode, hasSocialAdvantage ? "advantage" : "normal");
}
