import { eq } from "drizzle-orm";
import { CharacterRecordSchema, type CharacterRecord } from "@/game/character/types";
import { getLevelForExperience } from "@/game/character/progression";
import { calculateMaxHitPoints, type HitDie } from "@/game/character/health";
import { getMartialPathDefinition } from "@/game/character/martial-paths";
import { getDatabase } from "@/server/db";
import { characterHealth, characters, experienceEvents } from "@/server/db/schema";

type GameDatabase = ReturnType<typeof getDatabase>;
export type GameTransaction = Parameters<Parameters<GameDatabase["transaction"]>[0]>[0];

export type GrantExperienceInput = {
  characterId: string;
  eventId: string;
  amount: number;
  source: string;
};

export type GrantExperienceResult = {
  character: CharacterRecord;
  eventId: string;
  grantedAmount: number;
  previousLevel: number;
  levelsGained: number;
  duplicate: boolean;
};

export class ExperienceEventConflictError extends Error {
  constructor() {
    super("This experience event ID has already been used with different reward data.");
    this.name = "ExperienceEventConflictError";
  }
}

function validateInput(input: GrantExperienceInput): { eventId: string; source: string } {
  const eventId = input.eventId.trim();
  const source = input.source.trim();
  if (!/^[A-Za-z0-9._:-]{1,100}$/.test(eventId)) {
    throw new RangeError("Experience event ID must contain 1 to 100 safe characters.");
  }
  if (!Number.isSafeInteger(input.amount) || input.amount < 1 || input.amount > 1_000_000) {
    throw new RangeError("Experience reward must be an integer between 1 and 1,000,000.");
  }
  if (source.length < 2 || source.length > 100) {
    throw new RangeError("Experience source must contain 2 to 100 characters.");
  }
  return { eventId, source };
}

/** Applies one authoritative reward inside an existing transaction; identical retries are idempotent. */
export function grantExperienceTx(
  tx: GameTransaction,
  input: GrantExperienceInput,
  now = new Date(),
): GrantExperienceResult {
  const { eventId, source } = validateInput(input);
  const existingEvent = tx.select().from(experienceEvents)
    .where(eq(experienceEvents.eventId, eventId))
    .get();
  const characterRow = tx.select().from(characters)
    .where(eq(characters.id, input.characterId))
    .get();
  if (!characterRow) throw new Error("Character was not found.");

  let storedValue: unknown;
  try {
    storedValue = JSON.parse(characterRow.payload) as unknown;
  } catch {
    throw new Error("Stored character data is not valid JSON.");
  }
  const parsedCharacter = CharacterRecordSchema.safeParse(storedValue);
  if (!parsedCharacter.success) {
    throw new Error("Stored character data does not match its schema.");
  }
  const character = parsedCharacter.data;

  if (existingEvent) {
    if (
      existingEvent.characterId !== input.characterId ||
      existingEvent.amount !== input.amount ||
      existingEvent.source !== source
    ) {
      throw new ExperienceEventConflictError();
    }
    return {
      character,
      eventId,
      grantedAmount: 0,
      previousLevel: character.level,
      levelsGained: 0,
      duplicate: true,
    };
  }

  const nextExperience = character.experience + input.amount;
  if (!Number.isSafeInteger(nextExperience)) {
    throw new RangeError("Character experience exceeds the supported safe integer range.");
  }
  const nextLevel = getLevelForExperience(nextExperience);
  const updatedCharacter = CharacterRecordSchema.parse({
    ...character,
    experience: nextExperience,
    level: nextLevel,
    updatedAt: now.toISOString(),
  });

  let healthRow = tx.select().from(characterHealth)
    .where(eq(characterHealth.characterId, character.id))
    .get();
  if (!healthRow) {
    let hitDie: HitDie;
    try { hitDie = getMartialPathDefinition(character.martialPath).hitDie; }
    catch { hitDie = 8; }
    const maxHitPoints = calculateMaxHitPoints({
      hitDie,
      vitalityScore: character.abilityScores.vitality,
      level: character.level,
    });
    tx.insert(characterHealth).values({
      characterId: character.id,
      hitDie,
      maxHitPoints,
      currentHitPoints: maxHitPoints,
      hitDiceRemaining: character.level,
      updatedAt: now,
    }).run();
    healthRow = tx.select().from(characterHealth)
      .where(eq(characterHealth.characterId, character.id))
      .get();
  }
  if (healthRow && nextLevel > character.level) {
    const levelsGained = nextLevel - character.level;
    const nextMaxHp = calculateMaxHitPoints({
      hitDie: healthRow.hitDie as HitDie,
      vitalityScore: character.abilityScores.vitality,
      level: nextLevel,
    });
    const hpGain = Math.max(0, nextMaxHp - healthRow.maxHitPoints);
    tx.update(characterHealth).set({
      maxHitPoints: nextMaxHp,
      currentHitPoints: Math.min(nextMaxHp, healthRow.currentHitPoints + hpGain),
      hitDiceRemaining: Math.min(nextLevel, healthRow.hitDiceRemaining + levelsGained),
      updatedAt: now,
    }).where(eq(characterHealth.characterId, character.id)).run();
  }

  tx.insert(experienceEvents).values({
    eventId,
    characterId: input.characterId,
    amount: input.amount,
    source,
    createdAt: now,
  }).run();
  tx.update(characters).set({
    payload: JSON.stringify(updatedCharacter),
    updatedAt: now,
  }).where(eq(characters.id, input.characterId)).run();

  return {
    character: updatedCharacter,
    eventId,
    grantedAmount: input.amount,
    previousLevel: character.level,
    levelsGained: Math.max(0, nextLevel - character.level),
    duplicate: false,
  };
}

/** Applies one authoritative reward in its own transaction. */
export function grantExperience(
  input: GrantExperienceInput,
  db: GameDatabase = getDatabase(),
  now = new Date(),
): GrantExperienceResult {
  return db.transaction((tx) => grantExperienceTx(tx, input, now));
}
