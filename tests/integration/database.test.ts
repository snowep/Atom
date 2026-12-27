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
        perception: 15,
        presence: 12,
      },
    }, getDatabase());

    expect(loadCharacter(character.id, getDatabase())).toEqual(character);
    expect(listCharacters(getDatabase()).some((entry) => entry.id === character.id)).toBe(true);
  });

  it("persists a dice audit record and retrieves the exact result", async () => {
    const { rollDiceExpression } = await import("../../src/game/rules/dice");
    const { loadDiceRoll, saveDiceRoll } = await import("../../src/server/game/dice-rolls");
    const roll = rollDiceExpression("2d6+3", {
      randomSource: { nextInt: (minInclusive) => minInclusive },
      context: { purpose: "integration-test" },
    });
    saveDiceRoll(roll, getDatabase());
    expect(loadDiceRoll(roll.id, getDatabase())).toEqual(roll);
  });
});
