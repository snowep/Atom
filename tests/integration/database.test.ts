import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { appMetadata } from "../../src/server/db/schema";
import { closeDatabase, getDatabase, getDatabasePath } from "../../src/server/db";

let dataDirectory = "";

beforeAll(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-db-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});

afterAll(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("local SQLite persistence", () => {
  it("creates the database and applies the initial migration", () => {
    const db = getDatabase();
    expect(db.select().from(appMetadata).all()).toEqual([]);
    expect(getDatabasePath()).toContain("atom.db");
  });

  it("persists metadata through Drizzle", () => {
    const db = getDatabase();
    db.insert(appMetadata).values({
      key: "m0-test",
      value: "persisted",
      updatedAt: new Date(),
    }).run();

    const row = db.select().from(appMetadata)
      .where(eq(appMetadata.key, "m0-test"))
      .get();

    expect(row?.value).toBe("persisted");
  });
});


describe("M1 character and dice persistence", () => {
  it("creates, lists and reloads a character from SQLite", async () => {
    const { createCharacter, listCharacters, loadCharacter } = await import("../../src/server/game/characters");
    const character = createCharacter({
      name: "Mei Qinglan",
      martialPath: "Wanderer",
      abilityScores: {
        physicalPower: 11,
        agility: 14,
        vitality: 10,
        comprehension: 13,
        perception: 14,
        presence: 11,
      },
    }, getDatabase());

    expect(loadCharacter(character.id, getDatabase())).toEqual(character);
    expect(listCharacters(getDatabase()).some((entry) => entry.id === character.id)).toBe(true);
  });

  it("persists a dice audit record and retrieves the exact result", async () => {
    const { rollDiceExpression } = await import("../../src/game/rules/dice");
    const { listRecentDiceRolls, loadDiceRoll, saveDiceRoll } = await import("../../src/server/game/dice-rolls");
    const roll = rollDiceExpression("2d6+3", {
      randomSource: { nextInt: (minInclusive) => minInclusive },
      context: { purpose: "integration-test" },
    });
    saveDiceRoll(roll, getDatabase());
    expect(loadDiceRoll(roll.id, getDatabase())).toEqual(roll);
    expect(listRecentDiceRolls(10, getDatabase())).toContainEqual(roll);
    expect(() => listRecentDiceRolls(51, getDatabase())).toThrow(RangeError);
  });
});


describe("persistent D20 rule checks", () => {
  it("stores a D20 result, exact die faces and modifiers in SQLite", async () => {
    const { createD20Test, loadD20Test, listD20Tests } = await import("../../src/server/game/d20-tests");
    const { createCharacter } = await import("../../src/server/game/characters");
    const character = createCharacter({ name: "Rule Tester" }, getDatabase());
    const check = createD20Test({
      characterId: character.id,
      kind: "ability-check",
      ability: "physicalPower",
      targetNumber: 10,
    }, getDatabase());

    expect(loadD20Test(check.id, getDatabase())).toEqual(check);
    expect(listD20Tests(character.id, 10, getDatabase())).toContainEqual(check);
    expect(check.result.roll.terms[0]?.kind).toBe("dice");
    expect(check.result.total).toBe(check.result.roll.total + check.result.abilityModifier);
  });

  it("derives skill proficiency from saved character data", async () => {
    const { createD20Test } = await import("../../src/server/game/d20-tests");
    const { createCharacter } = await import("../../src/server/game/characters");
    const character = createCharacter({
      name: "Trained Iron Guard",
      martialPath: "Iron Guard",
    }, getDatabase());
    const check = createD20Test({
      characterId: character.id,
      kind: "ability-check",
      skill: "athletics",
      targetNumber: 10,
    }, getDatabase());

    expect(check.ability).toBe("physicalPower");
    expect(check.result.proficiencyApplied).toBe(2);
  });

  it("rejects unknown characters", async () => {
    const { CharacterNotFoundError, createD20Test } = await import("../../src/server/game/d20-tests");
    expect(() => createD20Test({
      characterId: "00000000-0000-4000-8000-000000000001",
      kind: "saving-throw",
      ability: "vitality",
      targetNumber: 12,
    }, getDatabase())).toThrow(CharacterNotFoundError);
  });
});


describe("idempotent XP reward grants", () => {
  it("advances level and applies the same reward event only once", async () => {
    const { createCharacter, loadCharacter } = await import("../../src/server/game/characters");
    const { grantExperience } = await import("../../src/server/game/experience");
    const character = createCharacter({ name: "Progression Tester" }, getDatabase());

    const first = grantExperience({
      characterId: character.id,
      eventId: "quest:kaifeng:arrival",
      amount: 300,
      source: "quest",
    }, getDatabase());

    expect(first.duplicate).toBe(false);
    expect(first.character.experience).toBe(300);
    expect(first.character.level).toBe(2);
    expect(first.levelsGained).toBe(1);

    const duplicate = grantExperience({
      characterId: character.id,
      eventId: "quest:kaifeng:arrival",
      amount: 300,
      source: "quest",
    }, getDatabase());

    expect(duplicate.duplicate).toBe(true);
    expect(duplicate.grantedAmount).toBe(0);
    expect(duplicate.character.experience).toBe(300);
    expect(loadCharacter(character.id, getDatabase())?.experience).toBe(300);
  });

  it("rejects reusing a reward event ID with a different payload", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { ExperienceEventConflictError, grantExperience } = await import("../../src/server/game/experience");
    const character = createCharacter({ name: "Event Conflict Tester" }, getDatabase());

    grantExperience({
      characterId: character.id,
      eventId: "combat:encounter:1",
      amount: 50,
      source: "combat",
    }, getDatabase());

    expect(() => grantExperience({
      characterId: character.id,
      eventId: "combat:encounter:1",
      amount: 75,
      source: "combat",
    }, getDatabase())).toThrow(ExperienceEventConflictError);
  });
});


async function equipTestStraightSword(characterId: string): Promise<void> {
  const { addInventoryItem, equipInventoryItem } = await import("../../src/server/game/inventory");
  addInventoryItem(characterId, "straight-sword", 1, getDatabase());
  equipInventoryItem(characterId, "straight-sword", getDatabase());
}

describe("persistent weapon attacks", () => {
  it("resolves and reloads a proficient weapon hit with damage", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { listWeaponAttacks, loadWeaponAttack, performWeaponAttack } = await import("../../src/server/game/weapon-attacks");
    const { SequenceRandomSource } = await import("../helpers/sequence-random");
    const character = createCharacter({
      name: "Sword Tester",
      abilityScores: {
        physicalPower: 15,
        agility: 10,
        vitality: 10,
        comprehension: 10,
        perception: 10,
        presence: 10,
      },
      weaponProficiencies: ["straight-sword"],
    }, getDatabase());
    await equipTestStraightSword(character.id);
    const attack = performWeaponAttack({
      characterId: character.id,
      weaponId: "straight-sword",
      targetDefense: 10,
    }, getDatabase(), new SequenceRandomSource([19, 6]));

    expect(attack.attack.result.total).toBe(23);
    expect(attack.attack.result.proficiencyApplied).toBe(2);
    expect(attack.damage?.roll.total).toBe(8);
    expect(loadWeaponAttack(attack.id, getDatabase())).toEqual(attack);
    expect(listWeaponAttacks(character.id, 10, getDatabase())).toContainEqual(attack);
  });

  it("uses two-handed versatile damage and persists the selected grip", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { performWeaponAttack } = await import("../../src/server/game/weapon-attacks");
    const { SequenceRandomSource } = await import("../helpers/sequence-random");
    const character = createCharacter({
      name: "Versatile Grip Tester",
      abilityScores: {
        physicalPower: 15, agility: 10, vitality: 10,
        comprehension: 10, perception: 10, presence: 10,
      },
      weaponProficiencies: ["straight-sword"],
    }, getDatabase());
    await equipTestStraightSword(character.id);
    const attack = performWeaponAttack({
      characterId: character.id,
      weaponId: "straight-sword",
      targetDefense: 1,
      grip: "two-handed",
      targetDistance: 5,
    }, getDatabase(), new SequenceRandomSource([10, 7]));
    expect(attack.grip).toBe("two-handed");
    expect(attack.attackMode).toBe("melee");
    expect(attack.damage?.sourceExpression).toBe("1d10+2");
    expect(attack.damage?.roll.total).toBe(9);
  });

  it("uses thrown range and long-range disadvantage for a spear", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { performWeaponAttack } = await import("../../src/server/game/weapon-attacks");
    const { addInventoryItem, equipInventoryItem } = await import("../../src/server/game/inventory");
    const { SequenceRandomSource } = await import("../helpers/sequence-random");
    const character = createCharacter({
      name: "Thrown Spear Tester",
      abilityScores: {
        physicalPower: 14, agility: 10, vitality: 10,
        comprehension: 10, perception: 10, presence: 10,
      },
      weaponProficiencies: ["spear"],
    }, getDatabase());
    addInventoryItem(character.id, "spear", 1, getDatabase());
    equipInventoryItem(character.id, "spear", getDatabase());
    const attack = performWeaponAttack({
      characterId: character.id,
      weaponId: "spear",
      targetDefense: 1,
      targetDistance: 40,
    }, getDatabase(), new SequenceRandomSource([18, 13, 4]));
    expect(attack.attackMode).toBe("ranged");
    expect(attack.targetDistance).toBe(40);
    expect(attack.attack.result.roll.checkMode).toBe("disadvantage");
    expect(attack.damage?.sourceExpression).toBe("1d6+2");
    expect(() => performWeaponAttack({
      characterId: character.id,
      weaponId: "spear",
      targetDefense: 1,
      targetDistance: 61,
    }, getDatabase())).toThrow(RangeError);
  });

  it("requires a free off-hand for a two-handed weapon attack", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { performWeaponAttack, WeaponAttackEquipmentConflictError } = await import("../../src/server/game/weapon-attacks");
    const { addInventoryItem, equipInventoryItem } = await import("../../src/server/game/inventory");
    const character = createCharacter({
      name: "Two-Handed Shield Conflict Tester",
      weaponProficiencies: ["shortbow"],
    }, getDatabase());
    addInventoryItem(character.id, "shortbow", 1, getDatabase());
    addInventoryItem(character.id, "shield", 1, getDatabase());
    equipInventoryItem(character.id, "shortbow", getDatabase());
    equipInventoryItem(character.id, "shield", getDatabase());
    expect(() => performWeaponAttack({
      characterId: character.id,
      weaponId: "shortbow",
      targetDefense: 10,
      targetDistance: 30,
      grip: "two-handed",
    }, getDatabase())).toThrow(WeaponAttackEquipmentConflictError);
  });

  it("doubles weapon damage dice on a critical hit and applies the ability modifier once", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { performWeaponAttack } = await import("../../src/server/game/weapon-attacks");
    const { SequenceRandomSource } = await import("../helpers/sequence-random");
    const character = createCharacter({
      name: "Critical Tester",
      abilityScores: {
        physicalPower: 15,
        agility: 10,
        vitality: 10,
        comprehension: 10,
        perception: 10,
        presence: 10,
      },
    }, getDatabase());
    await equipTestStraightSword(character.id);
    const attack = performWeaponAttack({
      characterId: character.id,
      weaponId: "straight-sword",
      targetDefense: 30,
    }, getDatabase(), new SequenceRandomSource([20, 8, 7]));

    expect(attack.attack.result.criticalHit).toBe(true);
    expect(attack.damage?.critical).toBe(true);
    expect(attack.damage?.rolledExpression).toBe("2d8+2");
    expect(attack.damage?.roll.total).toBe(17);
  });

  it("records misses without producing damage", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { performWeaponAttack } = await import("../../src/server/game/weapon-attacks");
    const { SequenceRandomSource } = await import("../helpers/sequence-random");
    const character = createCharacter({ name: "Miss Tester" }, getDatabase());
    await equipTestStraightSword(character.id);
    const attack = performWeaponAttack({
      characterId: character.id,
      weaponId: "straight-sword",
      targetDefense: 10,
    }, getDatabase(), new SequenceRandomSource([1]));

    expect(attack.attack.result.success).toBe(false);
    expect(attack.damage).toBeNull();
  });

  it("requires the selected weapon to be owned and equipped", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { WeaponAttackWeaponNotEquippedError, performWeaponAttack } = await import("../../src/server/game/weapon-attacks");
    const { addInventoryItem, equipInventoryItem } = await import("../../src/server/game/inventory");
    const { SequenceRandomSource } = await import("../helpers/sequence-random");
    const character = createCharacter({ name: "Unarmed Weapon Tester" }, getDatabase());

    expect(() => performWeaponAttack({
      characterId: character.id,
      weaponId: "straight-sword",
      targetDefense: 1,
    }, getDatabase())).toThrow(WeaponAttackWeaponNotEquippedError);

    addInventoryItem(character.id, "straight-sword", 1, getDatabase());
    expect(() => performWeaponAttack({
      characterId: character.id,
      weaponId: "straight-sword",
      targetDefense: 1,
    }, getDatabase())).toThrow(WeaponAttackWeaponNotEquippedError);

    equipInventoryItem(character.id, "straight-sword", getDatabase());
    const attack = performWeaponAttack({
      characterId: character.id,
      weaponId: "straight-sword",
      targetDefense: 1,
    }, getDatabase(), new SequenceRandomSource([10, 1]));
    expect(attack.attack.result.success).toBe(true);
  });
});


describe("persistent character conditions", () => {
  it("refreshes, advances and expires a timed condition", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const {
      advanceCharacterConditions,
      applyCharacterCondition,
      listCharacterConditions,
    } = await import("../../src/server/game/conditions");
    const character = createCharacter({ name: "Condition Tester" }, getDatabase());

    const first = applyCharacterCondition({
      characterId: character.id,
      condition: "poisoned",
      remainingTurns: 3,
    }, getDatabase());
    const refreshed = applyCharacterCondition({
      characterId: character.id,
      condition: "poisoned",
      remainingTurns: 2,
    }, getDatabase());

    expect(refreshed.id).toBe(first.id);
    expect(listCharacterConditions(character.id, getDatabase())).toHaveLength(1);
    expect(advanceCharacterConditions(character.id, getDatabase())[0]?.remainingTurns).toBe(1);
    expect(advanceCharacterConditions(character.id, getDatabase())).toEqual([]);
  });

  it("removes a condition when requested", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { applyCharacterCondition, removeCharacterCondition, listCharacterConditions } =
      await import("../../src/server/game/conditions");
    const character = createCharacter({ name: "Condition Removal Tester" }, getDatabase());
    const condition = applyCharacterCondition({
      characterId: character.id,
      condition: "blinded",
    }, getDatabase());

    expect(removeCharacterCondition(character.id, condition.id, getDatabase())).toBe(true);
    expect(listCharacterConditions(character.id, getDatabase())).toEqual([]);
  });
});


describe("condition-aware D20 and weapon rules", () => {
  it("applies poisoned disadvantage to a persisted attack roll", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { applyCharacterCondition } = await import("../../src/server/game/conditions");
    const { createD20Test } = await import("../../src/server/game/d20-tests");
    const { SequenceRandomSource } = await import("../helpers/sequence-random");
    const character = createCharacter({
      name: "Poisoned Rules Tester",
      martialPath: "Cloud Archer",
      abilityScores: {
        physicalPower: 15,
        agility: 10,
        vitality: 10,
        comprehension: 10,
        perception: 10,
        presence: 10,
      },
    }, getDatabase());
    applyCharacterCondition({
      characterId: character.id,
      condition: "poisoned",
      remainingTurns: 2,
    }, getDatabase());

    const check = createD20Test({
      characterId: character.id,
      kind: "attack-roll",
      ability: "physicalPower",
      weaponKey: "straight-sword",
      targetNumber: 10,
    }, getDatabase(), new SequenceRandomSource([18, 2]));

    const diceTerm = check.result.roll.terms.find((term) => term.kind === "dice");
    if (!diceTerm || diceTerm.kind !== "dice") {
      throw new Error("Expected a dice term in the poisoned attack roll.");
    }
    expect(diceTerm.dice).toHaveLength(2);
    expect(check.result.roll.total).toBe(2);
    expect(check.result.total).toBe(4);
  });

  it("forces paralyzed Strength or Agility saving throws to fail, even on a natural 20", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { applyCharacterCondition } = await import("../../src/server/game/conditions");
    const { createD20Test } = await import("../../src/server/game/d20-tests");
    const { SequenceRandomSource } = await import("../helpers/sequence-random");
    const character = createCharacter({ name: "Paralyzed Save Tester" }, getDatabase());
    applyCharacterCondition({
      characterId: character.id,
      condition: "paralyzed",
      remainingTurns: null,
    }, getDatabase());

    const check = createD20Test({
      characterId: character.id,
      kind: "saving-throw",
      ability: "agility",
      targetNumber: 10,
    }, getDatabase(), new SequenceRandomSource([20]));

    expect(check.result.naturalRoll).toBe(20);
    expect(check.result.automaticFailure).toBe(true);
    expect(check.result.success).toBe(false);
  });

  it("prevents an incapacitated character from making an attack", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { applyCharacterCondition } = await import("../../src/server/game/conditions");
    const { CharacterCannotActError, createD20Test } = await import("../../src/server/game/d20-tests");
    const character = createCharacter({ name: "Incapacitated Rules Tester" }, getDatabase());
    applyCharacterCondition({
      characterId: character.id,
      condition: "stunned",
      remainingTurns: 2,
    }, getDatabase());

    expect(() => createD20Test({
      characterId: character.id,
      kind: "attack-roll",
      ability: "physicalPower",
      weaponKey: "straight-sword",
      targetNumber: 10,
    }, getDatabase())).toThrow(CharacterCannotActError);
  });

  it("uses condition disadvantage for the stored weapon attack roll", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { applyCharacterCondition } = await import("../../src/server/game/conditions");
    const { performWeaponAttack } = await import("../../src/server/game/weapon-attacks");
    const { SequenceRandomSource } = await import("../helpers/sequence-random");
    const character = createCharacter({
      name: "Weapon Condition Tester",
      abilityScores: {
        physicalPower: 15,
        agility: 10,
        vitality: 10,
        comprehension: 10,
        perception: 10,
        presence: 10,
      },
      weaponProficiencies: ["straight-sword"],
    }, getDatabase());
    applyCharacterCondition({
      characterId: character.id,
      condition: "poisoned",
      remainingTurns: 2,
    }, getDatabase());

    await equipTestStraightSword(character.id);
    const attack = performWeaponAttack({
      characterId: character.id,
      weaponId: "straight-sword",
      targetDefense: 10,
    }, getDatabase(), new SequenceRandomSource([18, 13, 6]));

    const diceTerm = attack.attack.result.roll.terms.find((term) => term.kind === "dice");
    if (!diceTerm || diceTerm.kind !== "dice") {
      throw new Error("Expected a dice term in the conditioned weapon attack.");
    }
    expect(diceTerm.dice).toHaveLength(2);
    expect(attack.attack.result.naturalRoll).toBe(13);
    expect(attack.damage?.roll.total).toBe(8);
  });

  it("blocks weapon attacks while stunned", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { applyCharacterCondition } = await import("../../src/server/game/conditions");
    const { WeaponAttackCannotActError, performWeaponAttack } = await import("../../src/server/game/weapon-attacks");
    const character = createCharacter({ name: "Stunned Weapon Tester" }, getDatabase());
    applyCharacterCondition({
      characterId: character.id,
      condition: "stunned",
      remainingTurns: 1,
    }, getDatabase());

    expect(() => performWeaponAttack({
      characterId: character.id,
      weaponId: "straight-sword",
      targetDefense: 10,
    }, getDatabase())).toThrow(WeaponAttackCannotActError);
  });
});


describe("persistent character health and recovery", () => {
  it("applies damage, unconsciousness and healing with bounded HP", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { applyCharacterDamage, getCharacterHealth, healCharacter, listCharacterHealthEvents } =
      await import("../../src/server/game/health");
    const { listCharacterConditions } = await import("../../src/server/game/conditions");
    const character = createCharacter({
      name: "Health State Tester",
      abilityScores: {
        physicalPower: 10,
        agility: 10,
        vitality: 14,
        comprehension: 10,
        perception: 10,
        presence: 10,
      },
      hitDie: 8,
    }, getDatabase());

    const initial = getCharacterHealth(character.id, getDatabase());
    expect(initial.maxHitPoints).toBe(10);
    expect(initial.currentHitPoints).toBe(10);
    expect(initial.hitDiceRemaining).toBe(1);

    const damage = applyCharacterDamage(character.id, 20, "unit-test", getDatabase());
    expect(damage.health.currentHitPoints).toBe(0);
    expect(listCharacterConditions(character.id, getDatabase()).some((c) => c.condition === "unconscious")).toBe(true);

    const healing = healCharacter(character.id, 4, "medicine", getDatabase());
    expect(healing.health.currentHitPoints).toBe(4);
    expect(listCharacterConditions(character.id, getDatabase()).some((c) => c.condition === "unconscious")).toBe(false);

    const capped = healCharacter(character.id, 999, "overflow-test", getDatabase());
    expect(capped.health.currentHitPoints).toBe(capped.health.maxHitPoints);
    expect(listCharacterHealthEvents(character.id, 10, getDatabase())).toHaveLength(3);
  });

  it("spends Hit Dice on a short rest and recovers HP using Vitality", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { applyCharacterDamage, getCharacterHealth, takeShortRest } = await import("../../src/server/game/health");
    const { SequenceRandomSource } = await import("../helpers/sequence-random");
    const character = createCharacter({
      name: "Short Rest Tester",
      abilityScores: {
        physicalPower: 10,
        agility: 10,
        vitality: 14,
        comprehension: 10,
        perception: 10,
        presence: 10,
      },
      hitDie: 8,
    }, getDatabase());

    applyCharacterDamage(character.id, 4, "combat", getDatabase());
    const result = takeShortRest(character.id, 1, getDatabase(), new SequenceRandomSource([5]));
    expect(result.event.roll?.total).toBe(5);
    expect(result.health.currentHitPoints).toBe(10);
    expect(result.health.hitDiceRemaining).toBe(0);
    expect(getCharacterHealth(character.id, getDatabase())).toEqual(result.health);
  });

  it("recovers half the spent Hit Dice and all missing HP on a long rest", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { applyCharacterDamage, getCharacterHealth, takeLongRest } = await import("../../src/server/game/health");
    const character = createCharacter({
      name: "Long Rest Tester",
      abilityScores: {
        physicalPower: 10,
        agility: 10,
        vitality: 14,
        comprehension: 10,
        perception: 10,
        presence: 10,
      },
      hitDie: 10,
    }, getDatabase());

    applyCharacterDamage(character.id, 7, "combat", getDatabase());
    const result = takeLongRest(character.id, getDatabase());
    expect(result.health.currentHitPoints).toBe(result.health.maxHitPoints);
    expect(result.health.hitDiceRemaining).toBe(1);
    expect(getCharacterHealth(character.id, getDatabase())).toEqual(result.health);
  });

  it("adds fixed-average HP and one Hit Die per level gained", async () => {
    const { createCharacter } = await import("../../src/server/game/characters");
    const { grantExperience } = await import("../../src/server/game/experience");
    const { applyCharacterDamage, getCharacterHealth } = await import("../../src/server/game/health");
    const character = createCharacter({
      name: "Level Health Tester",
      abilityScores: {
        physicalPower: 10,
        agility: 10,
        vitality: 14,
        comprehension: 10,
        perception: 10,
        presence: 10,
      },
      hitDie: 8,
    }, getDatabase());

    applyCharacterDamage(character.id, 3, "combat", getDatabase());
    const levelUp = grantExperience({
      characterId: character.id,
      eventId: "level-health-test",
      amount: 300,
      source: "unit-test",
    }, getDatabase());
    const health = getCharacterHealth(character.id, getDatabase());

    expect(levelUp.character.level).toBe(2);
    expect(health.maxHitPoints).toBe(17);
    expect(health.currentHitPoints).toBe(14);
    expect(health.hitDiceRemaining).toBe(2);
  });
});
