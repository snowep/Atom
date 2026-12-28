import { randomUUID } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { resolveD20Test } from "@/game/rules/d20";
import { D20TestRecordSchema } from "@/game/rules/d20/schema";
import type { D20TestRecord } from "@/game/rules/d20/schema";
import { rollDamageExpression } from "@/game/rules/combat/damage";
import type { RandomSource } from "@/game/rules/dice/random";
import { DiceRollRecordSchema } from "@/game/rules/dice/schema";
import {
  getWeaponDefinition,
  resolveWeaponAttackProfile,
  WeaponAttackRecordSchema,
  type WeaponAttackRecord,
  type WeaponGrip,
  type WeaponId,
} from "@/game/rules/combat/weapons";
import { getDatabase } from "@/server/db";
import { combatEvents, diceRolls, ruleChecks } from "@/server/db/schema";
import { loadCharacter } from "@/server/game/characters";
import { getConditionEffects } from "@/game/rules/conditions";
import { listCharacterConditions } from "@/server/game/conditions";
import { getCharacterInventory } from "@/server/game/inventory";

type GameDatabase = ReturnType<typeof getDatabase>;

export type WeaponAttackInput = {
  characterId: string;
  weaponId: WeaponId;
  targetDefense: number;
  targetDistance?: number;
  grip?: WeaponGrip;
  mode?: "normal" | "advantage" | "disadvantage";
};

export class WeaponAttackCannotActError extends Error {
  constructor() {
    super("This character cannot attack while incapacitated.");
    this.name = "WeaponAttackCannotActError";
  }
}

export class WeaponAttackCharacterNotFoundError extends Error {
  constructor() {
    super("Character was not found.");
    this.name = "WeaponAttackCharacterNotFoundError";
  }
}

export class WeaponAttackWeaponNotEquippedError extends Error {
  constructor() {
    super("The selected weapon must be owned and equipped in the main hand.");
    this.name = "WeaponAttackWeaponNotEquippedError";
  }
}

export class WeaponAttackEquipmentConflictError extends Error {
  constructor() {
    super("Unequip the shield before making an attack with this two-handed weapon.");
    this.name = "WeaponAttackEquipmentConflictError";
  }
}

export function performWeaponAttack(
  input: WeaponAttackInput,
  db: GameDatabase = getDatabase(),
  randomSource?: RandomSource,
): WeaponAttackRecord {
  if (!Number.isSafeInteger(input.targetDefense) || input.targetDefense < 1 || input.targetDefense > 1_000_000) {
    throw new RangeError("Target defense must be an integer between 1 and 1,000,000.");
  }

  const character = loadCharacter(input.characterId, db);
  if (!character) throw new WeaponAttackCharacterNotFoundError();

  const weapon = getWeaponDefinition(input.weaponId);
  const profile = resolveWeaponAttackProfile(
    weapon,
    input.grip ?? (weapon.properties.includes("two-handed") ? "two-handed" : "one-handed"),
    input.targetDistance ?? 5,
  );
  const proficient = character.weaponProficiencies.includes(weapon.proficiencyKey);
  const eventId = randomUUID();
  const createdAt = new Date().toISOString();

  const conditions = listCharacterConditions(character.id, db);
  const conditionEffects = getConditionEffects(
    conditions.map((condition) => condition.condition),
    "attack-roll",
    weapon.attackAbility,
    input.mode ?? "normal",
  );
  if (!conditionEffects.canAct) throw new WeaponAttackCannotActError();

  const inventory = getCharacterInventory(character.id, db);
  const equippedWeapon = inventory.items.find(
    (item) => item.equippedSlot === "main-hand" && item.item.weaponId === weapon.id,
  );
  if (!equippedWeapon) throw new WeaponAttackWeaponNotEquippedError();
  if (
    weapon.properties.includes("two-handed") &&
    inventory.items.some((item) => item.equippedSlot === "off-hand" && item.item.kind === "shield")
  ) {
    throw new WeaponAttackEquipmentConflictError();
  }

  const requestedMode = profile.rangeDisadvantage
    ? (conditionEffects.rollMode === "advantage" ? "normal" : "disadvantage")
    : conditionEffects.rollMode;

  const result = resolveD20Test({
    kind: "attack-roll",
    ability: weapon.attackAbility,
    abilityScore: character.abilityScores[weapon.attackAbility],
    level: character.level,
    proficient,
    targetNumber: input.targetDefense,
    mode: requestedMode,
    context: {
      actorId: character.id,
      eventId,
      purpose: "weapon-attack",
      source: weapon.id,
    },
  }, randomSource);

  const damageModifier = result.abilityModifier;
  const damageExpression = profile.damageExpression +
    (damageModifier > 0 ? "+" + String(damageModifier) : damageModifier < 0 ? String(damageModifier) : "");

  const damage = result.success
    ? rollDamageExpression(damageExpression, {
        critical: result.criticalHit,
        ...(randomSource ? { randomSource } : {}),
        context: {
          actorId: character.id,
          eventId,
          purpose: "weapon-damage",
          source: weapon.id,
        },
      })
    : null;

  const attackRecord = D20TestRecordSchema.parse({
    id: eventId,
    characterId: character.id,
    kind: "attack-roll",
    ability: weapon.attackAbility,
    weaponKey: weapon.proficiencyKey,
    targetNumber: input.targetDefense,
    result,
    createdAt,
  }) as D20TestRecord;

  const record = WeaponAttackRecordSchema.parse({
    id: eventId,
    characterId: character.id,
    weaponId: weapon.id,
    weaponName: weapon.name,
    targetDefense: input.targetDefense,
    attack: attackRecord,
    damage,
    grip: profile.grip,
    attackMode: profile.attackMode,
    targetDistance: input.targetDistance ?? 5,
    createdAt,
  }) as WeaponAttackRecord;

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

    if (damage) {
      const validDamageRoll = DiceRollRecordSchema.parse(damage.roll);
      tx.insert(diceRolls).values({
        id: validDamageRoll.id,
        expression: validDamageRoll.expression,
        total: validDamageRoll.total,
        rulesVersion: validDamageRoll.rulesVersion,
        context: validDamageRoll.context ? JSON.stringify(validDamageRoll.context) : null,
        payload: JSON.stringify(validDamageRoll),
        createdAt: new Date(validDamageRoll.createdAt),
      }).run();
    }

    tx.insert(ruleChecks).values({
      id: attackRecord.id,
      characterId: attackRecord.characterId,
      rollId: result.roll.id,
      kind: attackRecord.kind,
      targetNumber: attackRecord.targetNumber,
      total: result.total,
      success: result.success,
      payload: JSON.stringify(attackRecord),
      createdAt: new Date(attackRecord.createdAt),
    }).run();

    tx.insert(combatEvents).values({
      id: record.id,
      characterId: record.characterId,
      weaponId: record.weaponId,
      targetDefense: record.targetDefense,
      attackRollId: result.roll.id,
      damageRollId: damage?.roll.id ?? null,
      hit: result.success,
      damageTotal: damage?.roll.total ?? null,
      payload: JSON.stringify(record),
      createdAt: new Date(record.createdAt),
    }).run();
  });

  return record;
}

function parseWeaponAttackPayload(payload: string): WeaponAttackRecord {
  let value: unknown;
  try {
    value = JSON.parse(payload) as unknown;
  } catch {
    throw new Error("Stored weapon attack is not valid JSON.");
  }
  const parsed = WeaponAttackRecordSchema.safeParse(value);
  if (!parsed.success) throw new Error("Stored weapon attack does not match its schema.");
  return parsed.data as unknown as WeaponAttackRecord;
}

export function loadWeaponAttack(
  id: string,
  db: GameDatabase = getDatabase(),
): WeaponAttackRecord | null {
  const row = db.select().from(combatEvents).where(eq(combatEvents.id, id)).get();
  return row ? parseWeaponAttackPayload(row.payload) : null;
}

export function listWeaponAttacks(
  characterId: string,
  limit = 20,
  db: GameDatabase = getDatabase(),
): WeaponAttackRecord[] {
  const safeLimit = Math.max(1, Math.min(100, Math.trunc(limit)));
  const rows = db.select().from(combatEvents)
    .where(eq(combatEvents.characterId, characterId))
    .orderBy(desc(combatEvents.createdAt))
    .limit(safeLimit)
    .all();
  return rows.map((row) => parseWeaponAttackPayload(row.payload));
}
