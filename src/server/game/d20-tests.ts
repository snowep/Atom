import { randomUUID } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { getAbilityForSkill, resolveD20Test, type D20TestKind } from "@/game/rules/d20";
import type { AbilityKey, SkillKey } from "@/game/character/types";
import type { RandomSource } from "@/game/rules/dice/random";
import { getDatabase } from "@/server/db";
import { diceRolls, ruleChecks } from "@/server/db/schema";
import { loadCharacter } from "@/server/game/characters";
import { D20TestRecordSchema, type D20TestRecord } from "@/game/rules/d20/schema";
import { getConditionEffects } from "@/game/rules/conditions";
import { listCharacterConditions } from "@/server/game/conditions";

type GameDatabase = ReturnType<typeof getDatabase>;

export type D20TestRequest = {
  characterId: string;
  kind: D20TestKind;
  ability?: AbilityKey;
  skill?: SkillKey;
  weaponKey?: string;
  targetNumber: number;
  mode?: "normal" | "advantage" | "disadvantage";
  otherModifier?: number;
};

export class CharacterCannotActError extends Error {
  constructor() {
    super("This character cannot take actions while incapacitated.");
    this.name = "CharacterCannotActError";
  }
}

export class CharacterNotFoundError extends Error {
  constructor() {
    super("Character was not found.");
    this.name = "CharacterNotFoundError";
  }
}

export function createD20Test(
  request: D20TestRequest,
  db: GameDatabase = getDatabase(),
  randomSource?: RandomSource,
): D20TestRecord {
  const character = loadCharacter(request.characterId, db);
  if (!character) throw new CharacterNotFoundError();

  if (request.kind === "saving-throw" && !request.ability) {
    throw new RangeError("A saving throw requires an ability.");
  }
  if (request.kind === "attack-roll" && (!request.ability || !request.weaponKey)) {
    throw new RangeError("An attack roll requires an ability and weapon key.");
  }
  if (request.kind === "ability-check" && !request.ability && !request.skill) {
    throw new RangeError("An ability check requires an ability or skill.");
  }

  const ability = request.ability ?? (request.skill ? getAbilityForSkill(request.skill) : undefined);
  if (!ability) throw new RangeError("The D20 test ability could not be determined.");

  let proficient = false;
  let expertise = false;
  if (request.kind === "ability-check" && request.skill) {
    proficient = character.skillProficiencies.includes(request.skill);
    expertise = proficient && character.expertiseSkills.includes(request.skill);
  } else if (request.kind === "saving-throw") {
    proficient = character.savingThrowProficiencies.includes(ability);
  } else if (request.kind === "attack-roll" && request.weaponKey) {
    proficient = character.weaponProficiencies.includes(request.weaponKey);
  }

  const conditions = listCharacterConditions(character.id, db);
  const conditionEffects = getConditionEffects(
    conditions.map((condition) => condition.condition),
    request.kind,
    ability,
    request.mode ?? "normal",
  );
  if (!conditionEffects.canAct && request.kind === "attack-roll") {
    throw new CharacterCannotActError();
  }

  const result = resolveD20Test({
    kind: request.kind,
    ability,
    abilityScore: character.abilityScores[ability],
    level: character.level,
    proficient,
    expertise,
    otherModifier: request.otherModifier ?? 0,
    targetNumber: request.targetNumber,
    mode: conditionEffects.rollMode,
    automaticFailure: conditionEffects.automaticFailure,
    context: {
      actorId: character.id,
      purpose: request.kind,
      source: "Atom character rules service",
    },
  }, randomSource);

  const record = D20TestRecordSchema.parse({
    id: randomUUID(),
    characterId: character.id,
    kind: request.kind,
    ability,
    ...(request.skill ? { skill: request.skill } : {}),
    ...(request.weaponKey ? { weaponKey: request.weaponKey } : {}),
    targetNumber: request.targetNumber,
    result,
    createdAt: new Date().toISOString(),
  });

  db.transaction((tx) => {
    tx.insert(diceRolls).values({
      id: result.roll.id,
      expression: result.roll.expression,
      total: result.roll.total,
      rulesVersion: result.roll.rulesVersion,
      context: result.roll.context ? JSON.stringify(result.roll.context) : null,
      payload: JSON.stringify(result.roll),
      createdAt: new Date(result.roll.createdAt),
    }).run();

    tx.insert(ruleChecks).values({
      id: record.id,
      characterId: record.characterId,
      rollId: result.roll.id,
      kind: record.kind,
      targetNumber: record.targetNumber,
      total: result.total,
      success: result.success,
      payload: JSON.stringify(record),
      createdAt: new Date(record.createdAt),
    }).run();
  });

  return record;
}

function parseRecord(payload: string): D20TestRecord {
  let value: unknown;
  try {
    value = JSON.parse(payload) as unknown;
  } catch {
    throw new Error("Stored D20 test is not valid JSON.");
  }
  const parsed = D20TestRecordSchema.safeParse(value);
  if (!parsed.success) throw new Error("Stored D20 test does not match its schema.");
  return parsed.data;
}

export function loadD20Test(id: string, db: GameDatabase = getDatabase()): D20TestRecord | null {
  const row = db.select().from(ruleChecks).where(eq(ruleChecks.id, id)).get();
  return row ? parseRecord(row.payload) : null;
}

export function listD20Tests(
  characterId: string,
  limit = 20,
  db: GameDatabase = getDatabase(),
): D20TestRecord[] {
  const safeLimit = Math.max(1, Math.min(100, Math.trunc(limit)));
  const rows = db.select().from(ruleChecks)
    .where(eq(ruleChecks.characterId, characterId))
    .orderBy(desc(ruleChecks.createdAt))
    .limit(safeLimit)
    .all();
  return rows.map((row) => parseRecord(row.payload));
}
