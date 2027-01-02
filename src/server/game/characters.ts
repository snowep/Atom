import { randomUUID } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { CharacterCreateInputSchema, CharacterRecordSchema, type CharacterCreateInput, type CharacterRecord } from "@/game/character/types";
import { calculateMaxHitPoints } from "@/game/character/health";
import { getMartialPathDefinition } from "@/game/character/martial-paths";
import { getDatabase } from "@/server/db";
import { characterHealth, characters } from "@/server/db/schema";

type GameDatabase = ReturnType<typeof getDatabase>;

function parseCharacterPayload(payload: string): CharacterRecord {
  let value: unknown;
  try {
    value = JSON.parse(payload) as unknown;
  } catch {
    throw new Error("Stored character data is not valid JSON.");
  }
  const parsed = CharacterRecordSchema.safeParse(value);
  if (!parsed.success) throw new Error("Stored character data does not match its schema.");
  return parsed.data;
}

export function createCharacter(
  input: CharacterCreateInput,
  db: GameDatabase = getDatabase(),
): CharacterRecord {
  const validInput = CharacterCreateInputSchema.parse(input);
  const path = getMartialPathDefinition(validInput.martialPath);
  const now = new Date();
  const character = CharacterRecordSchema.parse({
    id: randomUUID(),
    schemaVersion: 1,
    name: validInput.name,
    martialPath: validInput.martialPath,
    abilityScores: validInput.abilityScores,
    skillProficiencies: [...path.skillProficiencies],
    expertiseSkills: [],
    savingThrowProficiencies: [...path.savingThrowProficiencies],
    weaponProficiencies: [...path.weaponProficiencies],
    level: 1,
    experience: 0,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  });

  const maxHitPoints = calculateMaxHitPoints({
    hitDie: path.hitDie,
    vitalityScore: character.abilityScores.vitality,
    level: character.level,
  });

  db.transaction((tx) => {
    tx.insert(characters).values({
      id: character.id,
      name: character.name,
      martialPath: character.martialPath,
      payload: JSON.stringify(character),
      createdAt: now,
      updatedAt: now,
    }).run();

    tx.insert(characterHealth).values({
      characterId: character.id,
      hitDie: path.hitDie,
      maxHitPoints,
      currentHitPoints: maxHitPoints,
      hitDiceRemaining: character.level,
      updatedAt: now,
    }).run();
  });

  return character;
}

export function loadCharacter(
  id: string,
  db: GameDatabase = getDatabase(),
): CharacterRecord | null {
  const row = db.select().from(characters).where(eq(characters.id, id)).get();
  return row ? parseCharacterPayload(row.payload) : null;
}

export function listCharacters(
  db: GameDatabase = getDatabase(),
): CharacterRecord[] {
  const rows = db.select().from(characters).orderBy(desc(characters.createdAt)).all();
  return rows.map((row) => parseCharacterPayload(row.payload));
}
