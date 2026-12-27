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
