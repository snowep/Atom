import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { calculateMaxHitPoints, getHitDiceRecoveredOnLongRest, HitDieSchema, type HitDie } from "@/game/character/health";
import { CharacterRecordSchema } from "@/game/character/types";
import { getMartialPathDefinition } from "@/game/character/martial-paths";
import { DiceRollRecordSchema } from "@/game/rules/dice/schema";
import { rollDiceExpression } from "@/game/rules/dice";
import type { RandomSource } from "@/game/rules/dice/random";
import { getDatabase } from "@/server/db";
import { getPlayerWorldSnapshot } from "@/server/game/player-world";
import { runWorldAction } from "@/server/game/world";
import { characterConditions, characterHealth, characterHealthEvents, characterWorldStates, characters, diceRolls, worldLocations } from "@/server/db/schema";

type GameDatabase = ReturnType<typeof getDatabase>;
export type GameTransaction = Parameters<Parameters<GameDatabase["transaction"]>[0]>[0];
type Tx = GameTransaction;

export const CharacterHealthSchema = z.object({
  characterId: z.string().uuid(),
  hitDie: HitDieSchema,
  maxHitPoints: z.number().int().min(1).max(100_000),
  currentHitPoints: z.number().int().min(0).max(100_000),
  hitDiceRemaining: z.number().int().min(0).max(20),
  updatedAt: z.string().datetime(),
}).strict().superRefine((value, context) => {
  if (value.currentHitPoints > value.maxHitPoints) {
    context.addIssue({
      code: "custom",
      path: ["currentHitPoints"],
      message: "Current HP cannot exceed maximum HP.",
    });
  }
});

export const CharacterHealthEventSchema = z.object({
  id: z.string().uuid(),
  characterId: z.string().uuid(),
  eventType: z.enum(["damage", "healing", "short-rest", "long-rest"]),
  amount: z.number().int().min(0).max(100_000),
  appliedHpChange: z.number().int().min(-100_000).max(100_000),
  previousHitPoints: z.number().int().min(0).max(100_000),
  currentHitPoints: z.number().int().min(0).max(100_000),
  hitDiceDelta: z.number().int().min(-20).max(20),
  remainingHitDice: z.number().int().min(0).max(20),
  source: z.string().max(100).nullable(),
  roll: DiceRollRecordSchema.nullable(),
  createdAt: z.string().datetime(),
}).strict();

export type CharacterHealthRecord = z.infer<typeof CharacterHealthSchema>;
export type CharacterHealthEvent = z.infer<typeof CharacterHealthEventSchema>;

export class CharacterHealthNotFoundError extends Error {
  constructor() {
    super("Character health profile was not found.");
    this.name = "CharacterHealthNotFoundError";
  }
}
export class InsufficientHitDiceError extends Error {
  constructor() {
    super("The character does not have enough unspent Hit Dice.");
    this.name = "InsufficientHitDiceError";
  }
}
export class CharacterCannotRestError extends Error {
  constructor() {
    super("A character must have at least 1 HP to start a rest.");
    this.name = "CharacterCannotRestError";
  }
}

export class CharacterUnsafeRestLocationError extends Error {
  constructor() {
    super("A Long Rest requires a safe settlement or sect sanctuary.");
    this.name = "CharacterUnsafeRestLocationError";
  }
}

export class LongRestCooldownError extends Error {
  constructor() {
    super("A Long Rest can only be completed once every 24 world hours.");
    this.name = "LongRestCooldownError";
  }
}

function mapHealth(row: typeof characterHealth.$inferSelect): CharacterHealthRecord {
  return CharacterHealthSchema.parse({
    characterId: row.characterId,
    hitDie: row.hitDie,
    maxHitPoints: row.maxHitPoints,
    currentHitPoints: row.currentHitPoints,
    hitDiceRemaining: row.hitDiceRemaining,
    updatedAt: row.updatedAt.toISOString(),
  });
}

function parseHealthEvent(payload: string): CharacterHealthEvent {
  let value: unknown;
  try {
    value = JSON.parse(payload) as unknown;
  } catch {
    throw new Error("Stored character health event is not valid JSON.");
  }
  const parsed = CharacterHealthEventSchema.safeParse(value);
  if (!parsed.success) throw new Error("Stored character health event does not match its schema.");
  return parsed.data;
}

/**
 * Existing M0/M1 characters predate the health table. Their first health read
 * initializes a d8 profile without changing their character payload.
 */
export function getCharacterHealth(
  characterId: string,
  db: GameDatabase = getDatabase(),
): CharacterHealthRecord {
  return db.transaction((tx) => {
    const existing = tx.select().from(characterHealth)
      .where(eq(characterHealth.characterId, characterId))
      .get();
    if (existing) return mapHealth(existing);

    const characterRow = tx.select().from(characters)
      .where(eq(characters.id, characterId))
      .get();
    if (!characterRow) throw new CharacterHealthNotFoundError();

    let value: unknown;
    try {
      value = JSON.parse(characterRow.payload) as unknown;
    } catch {
      throw new Error("Stored character data is not valid JSON.");
    }
    const parsed = CharacterRecordSchema.safeParse(value);
    if (!parsed.success) throw new Error("Stored character data does not match its schema.");
    const character = parsed.data;
    let hitDie: HitDie = 8;
    try { hitDie = getMartialPathDefinition(character.martialPath).hitDie; }
    catch { hitDie = 8; }
    const maxHitPoints = calculateMaxHitPoints({
      hitDie,
      vitalityScore: character.abilityScores.vitality,
      level: character.level,
    });
    const now = new Date();

    tx.insert(characterHealth).values({
      characterId,
      hitDie,
      maxHitPoints,
      currentHitPoints: maxHitPoints,
      hitDiceRemaining: character.level,
      updatedAt: now,
    }).run();

    return CharacterHealthSchema.parse({
      characterId,
      hitDie,
      maxHitPoints,
      currentHitPoints: maxHitPoints,
      hitDiceRemaining: character.level,
      updatedAt: now.toISOString(),
    });
  });
}

export function listCharacterHealthEvents(
  characterId: string,
  limit = 50,
  db: GameDatabase = getDatabase(),
): CharacterHealthEvent[] {
  const safeLimit = Math.max(1, Math.min(200, Math.trunc(limit)));
  const rows = db.select().from(characterHealthEvents)
    .where(eq(characterHealthEvents.characterId, characterId))
    .orderBy(desc(characterHealthEvents.createdAt))
    .limit(safeLimit)
    .all();
  return rows.map((row) => parseHealthEvent(row.payload));
}

function recordHealthEvent(
  tx: Parameters<Parameters<GameDatabase["transaction"]>[0]>[0],
  event: CharacterHealthEvent,
): void {
  tx.insert(characterHealthEvents).values({
    id: event.id,
    characterId: event.characterId,
    eventType: event.eventType,
    amount: event.amount,
    appliedHpChange: event.appliedHpChange,
    previousHitPoints: event.previousHitPoints,
    currentHitPoints: event.currentHitPoints,
    hitDiceDelta: event.hitDiceDelta,
    remainingHitDice: event.remainingHitDice,
    payload: JSON.stringify(event),
    createdAt: new Date(event.createdAt),
  }).run();
}

/** HP reaching zero applies Unconscious; healing above zero removes it. */
function syncUnconsciousCondition(
  tx: Parameters<Parameters<GameDatabase["transaction"]>[0]>[0],
  characterId: string,
  currentHitPoints: number,
  now: Date,
): void {
  const existing = tx.select().from(characterConditions).where(and(
    eq(characterConditions.characterId, characterId),
    eq(characterConditions.condition, "unconscious"),
  )).get();

  if (currentHitPoints === 0 && !existing) {
    tx.insert(characterConditions).values({
      id: randomUUID(),
      characterId,
      condition: "unconscious",
      sourceActorId: null,
      remainingTurns: null,
      appliedAt: now,
    }).run();
  } else if (currentHitPoints > 0 && existing) {
    tx.delete(characterConditions).where(eq(characterConditions.id, existing.id)).run();
  }
}

export function applyCharacterDamage(
  characterId: string,
  amount: number,
  source: string | null = null,
  db: GameDatabase = getDatabase(),
): { health: CharacterHealthRecord; event: CharacterHealthEvent } {
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 100_000) {
    throw new RangeError("Damage must be an integer between 1 and 100,000.");
  }
  getCharacterHealth(characterId, db);

  return db.transaction((tx) => {
    const row = tx.select().from(characterHealth)
      .where(eq(characterHealth.characterId, characterId))
      .get();
    if (!row) throw new CharacterHealthNotFoundError();
    const previousHitPoints = row.currentHitPoints;
    const currentHitPoints = Math.max(0, previousHitPoints - amount);
    const now = new Date();
    tx.update(characterHealth).set({ currentHitPoints, updatedAt: now })
      .where(eq(characterHealth.characterId, characterId)).run();
    syncUnconsciousCondition(tx, characterId, currentHitPoints, now);

    const event = CharacterHealthEventSchema.parse({
      id: randomUUID(),
      characterId,
      eventType: "damage",
      amount,
      appliedHpChange: currentHitPoints - previousHitPoints,
      previousHitPoints,
      currentHitPoints,
      hitDiceDelta: 0,
      remainingHitDice: row.hitDiceRemaining,
      source,
      roll: null,
      createdAt: now.toISOString(),
    });
    recordHealthEvent(tx, event);
    return {
      health: CharacterHealthSchema.parse({
        characterId,
        hitDie: row.hitDie,
        maxHitPoints: row.maxHitPoints,
        currentHitPoints,
        hitDiceRemaining: row.hitDiceRemaining,
        updatedAt: now.toISOString(),
      }),
      event,
    };
  });
}

export function healCharacter(
  characterId: string,
  amount: number,
  source: string | null = null,
  db: GameDatabase = getDatabase(),
): { health: CharacterHealthRecord; event: CharacterHealthEvent } {
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 100_000) {
    throw new RangeError("Healing must be an integer between 1 and 100,000.");
  }
  getCharacterHealth(characterId, db);

  return db.transaction((tx) => {
    const row = tx.select().from(characterHealth)
      .where(eq(characterHealth.characterId, characterId))
      .get();
    if (!row) throw new CharacterHealthNotFoundError();
    const previousHitPoints = row.currentHitPoints;
    const currentHitPoints = Math.min(row.maxHitPoints, previousHitPoints + amount);
    const now = new Date();
    tx.update(characterHealth).set({ currentHitPoints, updatedAt: now })
      .where(eq(characterHealth.characterId, characterId)).run();
    syncUnconsciousCondition(tx, characterId, currentHitPoints, now);

    const event = CharacterHealthEventSchema.parse({
      id: randomUUID(),
      characterId,
      eventType: "healing",
      amount,
      appliedHpChange: currentHitPoints - previousHitPoints,
      previousHitPoints,
      currentHitPoints,
      hitDiceDelta: 0,
      remainingHitDice: row.hitDiceRemaining,
      source,
      roll: null,
      createdAt: now.toISOString(),
    });
    recordHealthEvent(tx, event);
    return {
      health: CharacterHealthSchema.parse({
        characterId,
        hitDie: row.hitDie,
        maxHitPoints: row.maxHitPoints,
        currentHitPoints,
        hitDiceRemaining: row.hitDiceRemaining,
        updatedAt: now.toISOString(),
      }),
      event,
    };
  });
}

/** Recover a defeated character in Kaifeng, restore 1 HP, and charge a 10% currency penalty (minimum 5 copper). */

/** Apply a previously rolled consumable heal inside its owning transaction. */
export function applyRolledHealingTx(
  tx: Tx,
  characterId: string,
  amount: number,
  roll: ReturnType<typeof rollDiceExpression>,
  source: string,
  now: Date,
): { currentHitPoints: number; appliedHpChange: number } {
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 100_000) {
    throw new RangeError("Healing must be an integer between 1 and 100,000.");
  }
  const row = tx.select().from(characterHealth)
    .where(eq(characterHealth.characterId, characterId)).get();
  if (!row) throw new CharacterHealthNotFoundError();
  const validRoll = DiceRollRecordSchema.parse(roll);
  tx.insert(diceRolls).values({
    id: validRoll.id,
    expression: validRoll.expression,
    total: validRoll.total,
    rulesVersion: validRoll.rulesVersion,
    context: validRoll.context ? JSON.stringify(validRoll.context) : null,
    payload: JSON.stringify(validRoll),
    createdAt: new Date(validRoll.createdAt),
  }).run();
  const previousHitPoints = row.currentHitPoints;
  const currentHitPoints = Math.min(row.maxHitPoints, previousHitPoints + amount);
  tx.update(characterHealth).set({ currentHitPoints, updatedAt: now })
    .where(eq(characterHealth.characterId, characterId)).run();
  syncUnconsciousCondition(tx, characterId, currentHitPoints, now);
  const event = CharacterHealthEventSchema.parse({
    id: randomUUID(), characterId, eventType: "healing", amount,
    appliedHpChange: currentHitPoints - previousHitPoints,
    previousHitPoints, currentHitPoints, hitDiceDelta: 0,
    remainingHitDice: row.hitDiceRemaining, source, roll: validRoll,
    createdAt: now.toISOString(),
  });
  recordHealthEvent(tx, event);
  return { currentHitPoints, appliedHpChange: currentHitPoints - previousHitPoints };
}

export function recoverAfterDefeat(
  characterId: string,
  db: GameDatabase = getDatabase(),
): { health: CharacterHealthRecord; currencyPenalty: number; locationId: string } {
  getCharacterHealth(characterId, db);
  return db.transaction((tx) => {
    const row = tx.select().from(characterHealth)
      .where(eq(characterHealth.characterId, characterId)).get();
    if (!row) throw new CharacterHealthNotFoundError();
    if (row.currentHitPoints !== 0) throw new CharacterCannotRestError();
    const player = tx.select().from(characterWorldStates)
      .where(eq(characterWorldStates.characterId, characterId)).get();
    if (!player) throw new CharacterHealthNotFoundError();
    const currencyPenalty = Math.min(player.currency, Math.max(5, Math.floor(player.currency * 0.1)));
    const now = new Date();
    tx.update(characterWorldStates).set({
      locationId: "loc-kaifeng",
      currency: player.currency - currencyPenalty,
      updatedAt: now,
    }).where(eq(characterWorldStates.characterId, characterId)).run();
    tx.update(characterHealth).set({ currentHitPoints: 1, updatedAt: now })
      .where(eq(characterHealth.characterId, characterId)).run();
    syncUnconsciousCondition(tx, characterId, 1, now);
    const event = CharacterHealthEventSchema.parse({
      id: randomUUID(), characterId, eventType: "healing", amount: 1,
      appliedHpChange: 1, previousHitPoints: 0, currentHitPoints: 1,
      hitDiceDelta: 0, remainingHitDice: row.hitDiceRemaining,
      source: "defeat-recovery", roll: null, createdAt: now.toISOString(),
    });
    recordHealthEvent(tx, event);
    return {
      health: CharacterHealthSchema.parse({
        characterId, hitDie: row.hitDie, maxHitPoints: row.maxHitPoints,
        currentHitPoints: 1, hitDiceRemaining: row.hitDiceRemaining,
        updatedAt: now.toISOString(),
      }),
      currencyPenalty,
      locationId: "loc-kaifeng",
    };
  });
}

export function takeShortRest(
  characterId: string,
  hitDiceToSpend: number,
  db: GameDatabase = getDatabase(),
  randomSource?: RandomSource,
): { health: CharacterHealthRecord; event: CharacterHealthEvent } {
  const currentHealth = getCharacterHealth(characterId, db);
  const characterRow = db.select().from(characters).where(eq(characters.id, characterId)).get();
  if (!characterRow) throw new CharacterHealthNotFoundError();
  let stored: unknown;
  try { stored = JSON.parse(characterRow.payload) as unknown; }
  catch { throw new Error("Stored character data is not valid JSON."); }
  const character = CharacterRecordSchema.parse(stored);

  if (!Number.isSafeInteger(hitDiceToSpend) || hitDiceToSpend < 1 || hitDiceToSpend > currentHealth.hitDiceRemaining) {
    throw new InsufficientHitDiceError();
  }
  if (currentHealth.currentHitPoints === 0) throw new CharacterCannotRestError();

  const roll = rollDiceExpression(String(hitDiceToSpend) + "d" + String(currentHealth.hitDie), {
    ...(randomSource ? { randomSource } : {}),
    context: {
      actorId: characterId,
      purpose: "short-rest-hit-dice",
      source: "Atom short rest recovery",
    },
  });
  const diceTerm = roll.terms.find((term) => term.kind === "dice");
  if (!diceTerm || diceTerm.kind !== "dice") throw new Error("Short rest roll did not produce dice.");
  const vitalityModifier = Math.floor((character.abilityScores.vitality - 10) / 2);
  const rolledHealing = Math.max(1, diceTerm.dice.reduce(
    (total, die) => total + die.face + vitalityModifier,
    0,
  ));
  const now = new Date();

  return db.transaction((tx) => {
    const row = tx.select().from(characterHealth).where(eq(characterHealth.characterId, characterId)).get();
    if (!row) throw new CharacterHealthNotFoundError();
    if (hitDiceToSpend > row.hitDiceRemaining) throw new InsufficientHitDiceError();
    if (row.currentHitPoints === 0) throw new CharacterCannotRestError();

    const previousHitPoints = row.currentHitPoints;
    const currentHitPoints = Math.min(row.maxHitPoints, previousHitPoints + rolledHealing);
    const remainingHitDice = row.hitDiceRemaining - hitDiceToSpend;
    tx.update(characterHealth).set({
      currentHitPoints,
      hitDiceRemaining: remainingHitDice,
      updatedAt: now,
    }).where(eq(characterHealth.characterId, characterId)).run();

    const validRoll = DiceRollRecordSchema.parse(roll);
    tx.insert(diceRolls).values({
      id: validRoll.id,
      expression: validRoll.expression,
      total: validRoll.total,
      rulesVersion: validRoll.rulesVersion,
      context: validRoll.context ? JSON.stringify(validRoll.context) : null,
      payload: JSON.stringify(validRoll),
      createdAt: new Date(validRoll.createdAt),
    }).run();

    const event = CharacterHealthEventSchema.parse({
      id: randomUUID(),
      characterId,
      eventType: "short-rest",
      amount: rolledHealing,
      appliedHpChange: currentHitPoints - previousHitPoints,
      previousHitPoints,
      currentHitPoints,
      hitDiceDelta: -hitDiceToSpend,
      remainingHitDice,
      source: "short-rest",
      roll: validRoll,
      createdAt: now.toISOString(),
    });
    recordHealthEvent(tx, event);
    return {
      health: CharacterHealthSchema.parse({
        characterId,
        hitDie: row.hitDie,
        maxHitPoints: row.maxHitPoints,
        currentHitPoints,
        hitDiceRemaining: remainingHitDice,
        updatedAt: now.toISOString(),
      }),
      event,
    };
  });
}

export function takeLongRest(
  characterId: string,
  db: GameDatabase = getDatabase(),
  now = new Date(),
): { health: CharacterHealthRecord; event: CharacterHealthEvent } {
  getCharacterHealth(characterId, db);
  const characterRow = db.select().from(characters).where(eq(characters.id, characterId)).get();
  if (!characterRow) throw new CharacterHealthNotFoundError();
  let stored: unknown;
  try { stored = JSON.parse(characterRow.payload) as unknown; }
  catch { throw new Error("Stored character data is not valid JSON."); }
  const character = CharacterRecordSchema.parse(stored);
  getPlayerWorldSnapshot(characterId, db, now);

  return runWorldAction(8, (tx, world) => {
    const row = tx.select().from(characterHealth).where(eq(characterHealth.characterId, characterId)).get();
    if (!row) throw new CharacterHealthNotFoundError();
    if (row.currentHitPoints === 0) throw new CharacterCannotRestError();

    const player = tx.select().from(characterWorldStates)
      .where(eq(characterWorldStates.characterId, characterId)).get();
    if (!player) throw new CharacterHealthNotFoundError();
    const location = tx.select().from(worldLocations).where(and(
      eq(worldLocations.id, player.locationId), eq(worldLocations.worldId, world.id),
    )).get();
    if (!location || !["settlement", "mountain sect"].includes(location.category.toLowerCase())) {
      throw new CharacterUnsafeRestLocationError();
    }

    const lastLongRest = tx.select().from(characterHealthEvents).where(and(
      eq(characterHealthEvents.characterId, characterId), eq(characterHealthEvents.eventType, "long-rest"),
    )).orderBy(desc(characterHealthEvents.createdAt)).limit(1).get();
    if (lastLongRest) {
      const marker = /^world-clock:(\d+)$/.exec(parseHealthEvent(lastLongRest.payload).source ?? "");
      const elapsedWorldHours = marker ? world.clockHour - Number(marker[1]) : Number.POSITIVE_INFINITY;
      const legacyCooldownActive = !marker && now.getTime() - lastLongRest.createdAt.getTime() < 24 * 60 * 60 * 1000;
      if ((marker && elapsedWorldHours < 24) || legacyCooldownActive) throw new LongRestCooldownError();
    }

    const previousHitPoints = row.currentHitPoints;
    const maxHitPoints = calculateMaxHitPoints({
      hitDie: row.hitDie as HitDie, vitalityScore: character.abilityScores.vitality, level: character.level,
    });
    const remainingHitDice = getHitDiceRecoveredOnLongRest(character.level);
    const recoveredHitDice = remainingHitDice - row.hitDiceRemaining;
    const currentHitPoints = maxHitPoints;

    tx.update(characterHealth).set({
      maxHitPoints, currentHitPoints, hitDiceRemaining: remainingHitDice, updatedAt: now,
    }).where(eq(characterHealth.characterId, characterId)).run();
    syncUnconsciousCondition(tx, characterId, currentHitPoints, now);

    const event = CharacterHealthEventSchema.parse({
      id: randomUUID(), characterId, eventType: "long-rest",
      amount: currentHitPoints - previousHitPoints, appliedHpChange: currentHitPoints - previousHitPoints,
      previousHitPoints, currentHitPoints, hitDiceDelta: recoveredHitDice, remainingHitDice,
      source: "world-clock:" + world.clockHour, roll: null, createdAt: now.toISOString(),
    });
    recordHealthEvent(tx, event);
    return {
      health: CharacterHealthSchema.parse({
        characterId, hitDie: row.hitDie, maxHitPoints, currentHitPoints,
        hitDiceRemaining: remainingHitDice, updatedAt: now.toISOString(),
      }),
      event,
    };
  }, db, now);
}
