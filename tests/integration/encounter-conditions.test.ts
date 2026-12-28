import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDatabase, getDatabase } from "@/server/db";
import { createCharacter } from "@/server/game/characters";
import { addInventoryItem, equipInventoryItem } from "@/server/game/inventory";
import { applyCharacterCondition, listCharacterConditions } from "@/server/game/conditions";
import { getPlayerWorldSnapshot, travelPlayer } from "@/server/game/player-world";
import { startEncounter, attackEncounter, endEncounterTurn } from "@/server/game/encounters";
import { SequenceRandomSource } from "../helpers/sequence-random";

let dataDirectory = "";
beforeAll(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-encounter-condition-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});
afterAll(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("condition duration in encounters", () => {
  it("keeps a one-turn condition through the enemy response and expires it at the next player turn", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "Condition Duration Tester" }, db);
    getPlayerWorldSnapshot(character.id, db);
    addInventoryItem(character.id, "straight-sword", 1, db);
    equipInventoryItem(character.id, "straight-sword", db);
    travelPlayer(character.id, "loc-bamboo-grove", db);
    applyCharacterCondition({ characterId: character.id, condition: "poisoned", remainingTurns: 1 }, db);

    const encounter = startEncounter(character.id, db, new SequenceRandomSource([20, 1]));
    expect(encounter.activeActor).toBe("player");
    expect(listCharacterConditions(character.id, db).some((condition) => condition.condition === "poisoned")).toBe(true);

    const missed = attackEncounter(character.id, "5d0d91d4-fd8e-44e0-9df3-05d5caa8d9e2", db, new SequenceRandomSource([20, 1]));
    expect(missed.status).toBe("active");
    expect(missed.enemy.hitPoints).toBe(missed.enemy.maxHitPoints);

    const nextRound = endEncounterTurn(character.id, "d3e3f0f5-0f9c-4a9f-b7e5-4e1f63f93a0b", db, new SequenceRandomSource([1]));
    expect(nextRound.round).toBe(2);
    expect(listCharacterConditions(character.id, db).some((condition) => condition.condition === "poisoned")).toBe(false);

    const victory = attackEncounter(character.id, "b3c2f4f1-7f7b-4f2b-a56f-f7e9a3b2e021", db, new SequenceRandomSource([20, 8, 8]));
    expect(victory.status).toBe("victory");
  });
});
