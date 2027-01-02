import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDatabase, getDatabase } from "../../src/server/db";
import { createCharacter } from "../../src/server/game/characters";
import { getPlayerWorldSnapshot } from "@/server/game/player-world";
import { characterHealth, characterWorldStates } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { advanceWorldHours } from "@/server/game/world";
import { applyCharacterDamage, CharacterCannotRestError, CharacterUnsafeRestLocationError, LongRestCooldownError, getCharacterHealth, takeLongRest, takeShortRest } from "../../src/server/game/health";
import { grantExperience } from "../../src/server/game/experience";
import { SequenceRandomSource } from "../helpers/sequence-random";

let dataDirectory = "";

beforeAll(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-rest-rules-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});

afterAll(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("SRD 5.2.1 rest rules", () => {
  it("derives a missing legacy health row from the martial path when XP is granted first", () => {
    const db = getDatabase();
    const character = createCharacter({
      name: "Legacy Iron Guard",
      martialPath: "Iron Guard",
    }, db);
    db.delete(characterHealth)
      .where(eq(characterHealth.characterId, character.id))
      .run();

    const reward = grantExperience({
      characterId: character.id,
      eventId: "legacy-iron-guard-first-xp",
      amount: 1,
      source: "integration-test",
    }, db);

    expect(reward.duplicate).toBe(false);
    expect(getCharacterHealth(character.id, db).hitDie).toBe(10);
  });

  it("requires at least 1 HP to start either rest", () => {
    const character = createCharacter({ name: "Unconscious Rest Tester" }, getDatabase());
    applyCharacterDamage(character.id, 100, "test", getDatabase());

    expect(() => takeShortRest(character.id, 1, getDatabase())).toThrow(CharacterCannotRestError);
    expect(() => takeLongRest(character.id, getDatabase())).toThrow(CharacterCannotRestError);
  });

  it("restores every spent Hit Die and all missing HP after a Long Rest", () => {
    const character = createCharacter({
      name: "Full Rest Tester",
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

    grantExperience({
      characterId: character.id,
      eventId: "long-rest-level-up",
      amount: 2_700,
      source: "integration-test",
    }, getDatabase());

    applyCharacterDamage(character.id, 20, "combat", getDatabase());
    const shortRest = takeShortRest(
      character.id,
      4,
      getDatabase(),
      new SequenceRandomSource([1, 1, 1, 1]),
    );
    expect(shortRest.health.hitDiceRemaining).toBe(0);

    const longRest = takeLongRest(character.id, getDatabase());
    expect(longRest.health.currentHitPoints).toBe(longRest.health.maxHitPoints);
    expect(longRest.health.hitDiceRemaining).toBe(4);
    expect(longRest.event.hitDiceDelta).toBe(4);
  });

  it("applies the minimum of 1 HP to the total short-rest recovery", () => {
    const character = createCharacter({
      name: "Low Vitality Rest Tester",
      abilityScores: {
        physicalPower: 10,
        agility: 10,
        vitality: 8,
        comprehension: 10,
        perception: 10,
        presence: 10,
      },
      hitDie: 6,
    }, getDatabase());

    grantExperience({
      characterId: character.id,
      eventId: "short-rest-level-up",
      amount: 900,
      source: "integration-test",
    }, getDatabase());

    applyCharacterDamage(character.id, 2, "combat", getDatabase());
    const shortRest = takeShortRest(
      character.id,
      3,
      getDatabase(),
      new SequenceRandomSource([1, 1, 1]),
    );

    expect(shortRest.event.roll?.total).toBe(3);
    expect(shortRest.event.amount).toBe(1);
  });
  it("derives starting training and Hit Die from the martial path on the server", () => {
    const db = getDatabase();
    const character = createCharacter({
      name: "Forged Training Tester", martialPath: "Iron Guard", hitDie: 6,
      skillProficiencies: ["stealth"], expertiseSkills: ["stealth"],
      savingThrowProficiencies: ["agility"], weaponProficiencies: ["shortbow"],
    }, db);
    expect(character.skillProficiencies).toEqual(["athletics", "intimidation"]);
    expect(character.expertiseSkills).toEqual([]);
    expect(character.savingThrowProficiencies).toEqual(["physicalPower", "vitality"]);
    expect(character.weaponProficiencies).toEqual(["straight-sword", "spear", "wooden-staff"]);
    expect(getCharacterHealth(character.id, db).hitDie).toBe(10);
  });

  it("requires a safe location, advances 8 world hours, and enforces a 24-hour Long Rest cooldown", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "Long Rest Gate Tester" }, db);
    const initial = getPlayerWorldSnapshot(character.id, db);
    applyCharacterDamage(character.id, 4, "test", db);
    const firstRest = takeLongRest(character.id, db);
    expect(firstRest.health.currentHitPoints).toBe(firstRest.health.maxHitPoints);
    expect(getPlayerWorldSnapshot(character.id, db).world.clockHour - initial.world.clockHour).toBe(8);
    expect(() => takeLongRest(character.id, db)).toThrow(LongRestCooldownError);
    advanceWorldHours(16, db);
    expect(() => takeLongRest(character.id, db)).not.toThrow();

    const unsafe = createCharacter({ name: "Unsafe Rest Tester" }, db);
    getPlayerWorldSnapshot(unsafe.id, db);
    db.update(characterWorldStates).set({ locationId: "loc-bamboo-grove" })
      .where(eq(characterWorldStates.characterId, unsafe.id)).run();
    expect(() => takeLongRest(unsafe.id, db)).toThrow(CharacterUnsafeRestLocationError);
  });

});
