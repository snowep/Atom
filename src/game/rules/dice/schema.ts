import { z } from "zod";

const DieResultSchema = z.object({
  sides: z.number().int(),
  face: z.number().int(),
  rawFaces: z.array(z.number().int()),
  kept: z.boolean(),
});
const DiceTermResultSchema = z.object({
  kind: z.literal("dice"),
  sign: z.union([z.literal(1), z.literal(-1)]),
  count: z.number().int().min(1),
  sides: z.number().int(),
  keep: z.object({ mode: z.enum(["highest", "lowest"]), count: z.number().int().min(1) }).optional(),
  dice: z.array(DieResultSchema),
  subtotal: z.number().int(),
  signedSubtotal: z.number().int(),
});
const ModifierTermResultSchema = z.object({
  kind: z.literal("modifier"),
  sign: z.union([z.literal(1), z.literal(-1)]),
  value: z.number().int(),
  signedValue: z.number().int(),
});

export const DiceRollRecordSchema = z.object({
  id: z.string().uuid(),
  expression: z.string().min(1).max(80),
  rulesVersion: z.literal("1"),
  createdAt: z.string().datetime(),
  context: z.object({
    actorId: z.string().max(100).optional(),
    eventId: z.string().max(100).optional(),
    purpose: z.string().max(120).optional(),
    source: z.string().max(120).optional(),
  }).strict().optional(),
  checkMode: z.enum(["normal", "advantage", "disadvantage"]).optional(),
  terms: z.array(z.discriminatedUnion("kind", [DiceTermResultSchema, ModifierTermResultSchema])),
  total: z.number().int(),
});
