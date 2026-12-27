import { z } from "zod";
import { ABILITY_KEYS, SKILL_KEYS } from "@/game/character/types";
import { DiceRollRecordSchema } from "@/game/rules/dice/schema";

const D20TestResultSchema = z.object({
  kind: z.enum(["ability-check", "saving-throw", "attack-roll"]),
  ability: z.enum(ABILITY_KEYS),
  abilityScore: z.number().int().min(1).max(30),
  abilityModifier: z.number().int(),
  proficiencyBonus: z.number().int().min(0).max(6),
  proficiencyApplied: z.number().int().min(0).max(12),
  otherModifier: z.number().int(),
  targetNumber: z.number().int().min(1).max(1_000_000),
  roll: DiceRollRecordSchema,
  naturalRoll: z.number().int().min(1).max(20).optional(),
  criticalHit: z.boolean().optional(),
  automaticFailure: z.boolean().optional(),
  total: z.number().int(),
  success: z.boolean(),
});

export const D20TestRecordSchema = z.object({
  id: z.string().uuid(),
  characterId: z.string().uuid(),
  kind: z.enum(["ability-check", "saving-throw", "attack-roll"]),
  ability: z.enum(ABILITY_KEYS),
  skill: z.enum(SKILL_KEYS).optional(),
  weaponKey: z.string().min(1).max(60).optional(),
  targetNumber: z.number().int().min(1).max(1_000_000),
  result: D20TestResultSchema,
  createdAt: z.string().datetime(),
}).strict();

export type D20TestRecord = z.infer<typeof D20TestRecordSchema>;
