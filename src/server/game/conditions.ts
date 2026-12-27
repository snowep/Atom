import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import {
  CharacterConditionSchema,
  type CharacterCondition,
  type CharacterConditionId,
} from "@/game/rules/conditions";
import { getDatabase } from "@/server/db";
import { characterConditions } from "@/server/db/schema";

type GameDatabase = ReturnType<typeof getDatabase>;

export type ApplyConditionInput = {
  characterId: string;
  condition: CharacterConditionId;
  sourceActorId?: string;
  remainingTurns?: number | null;
};

function mapCondition(row: typeof characterConditions.$inferSelect): CharacterCondition {
  return CharacterConditionSchema.parse({
    id: row.id,
    characterId: row.characterId,
    condition: row.condition,
    sourceActorId: row.sourceActorId,
    remainingTurns: row.remainingTurns,
    appliedAt: row.appliedAt.toISOString(),
  });
}

export function listCharacterConditions(characterId: string, db: GameDatabase = getDatabase()): CharacterCondition[] {
  return db.select().from(characterConditions)
    .where(eq(characterConditions.characterId, characterId))
    .orderBy(characterConditions.appliedAt)
    .all()
    .map(mapCondition);
}

export function applyCharacterCondition(input: ApplyConditionInput, db: GameDatabase = getDatabase()): CharacterCondition {
  if (input.remainingTurns !== undefined && input.remainingTurns !== null &&
      (!Number.isSafeInteger(input.remainingTurns) || input.remainingTurns < 1 || input.remainingTurns > 1000)) {
    throw new RangeError("Condition duration must be between 1 and 1,000 turns.");
  }
  const now = new Date();
  const existing = db.select().from(characterConditions).where(and(
    eq(characterConditions.characterId, input.characterId),
    eq(characterConditions.condition, input.condition),
  )).get();

  if (existing) {
    db.update(characterConditions)
      .set({ sourceActorId: input.sourceActorId ?? null, remainingTurns: input.remainingTurns ?? null, appliedAt: now })
      .where(eq(characterConditions.id, existing.id))
      .run();
    return mapCondition(db.select().from(characterConditions).where(eq(characterConditions.id, existing.id)).get()!);
  }

  const id = randomUUID();
  db.insert(characterConditions).values({
    id,
    characterId: input.characterId,
    condition: input.condition,
    sourceActorId: input.sourceActorId ?? null,
    remainingTurns: input.remainingTurns ?? null,
    appliedAt: now,
  }).run();
  return mapCondition(db.select().from(characterConditions).where(eq(characterConditions.id, id)).get()!);
}

export function removeCharacterCondition(characterId: string, conditionId: string, db: GameDatabase = getDatabase()): boolean {
  const result = db.delete(characterConditions).where(and(
    eq(characterConditions.characterId, characterId),
    eq(characterConditions.id, conditionId),
  )).run();
  return result.changes > 0;
}

export function advanceCharacterConditions(characterId: string, db: GameDatabase = getDatabase()): CharacterCondition[] {
  const current = listCharacterConditions(characterId, db);
  db.transaction((tx) => {
    for (const condition of current) {
      if (condition.remainingTurns === null) continue;
      if (condition.remainingTurns <= 1) {
        tx.delete(characterConditions).where(and(
          eq(characterConditions.characterId, characterId),
          eq(characterConditions.id, condition.id),
        )).run();
      } else {
        tx.update(characterConditions)
          .set({ remainingTurns: condition.remainingTurns - 1 })
          .where(and(
            eq(characterConditions.characterId, characterId),
            eq(characterConditions.id, condition.id),
          )).run();
      }
    }
  });
  return listCharacterConditions(characterId, db);
}
