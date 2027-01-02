import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDatabase, getDatabase } from "@/server/db";
import { characterConditions, characterHealth, characterWorldStates } from "@/server/db/schema";
import { createCharacter, loadCharacter } from "@/server/game/characters";
import { recoverAfterDefeat } from "@/server/game/health";
import { POST as travelPost } from "@/app/api/player-world/travel/route";
import { addInventoryItem, equipInventoryItem } from "@/server/game/inventory";
import { startEncounter, attackEncounter, endEncounterTurn, getActiveEncounter, listEncounterHistory, EncounterError } from "@/server/game/encounters";
import { advanceWorldHours } from "@/server/game/world";
import { getPlayerWorldSnapshot, travelPlayer } from "@/server/game/player-world";
import { SequenceRandomSource } from "../helpers/sequence-random";

let dataDirectory = "";
beforeAll(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-encounter-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});
afterAll(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

function prepareCharacter(name: string) {
  const db = getDatabase();
  const character = createCharacter({ name }, db);
  addInventoryItem(character.id, "straight-sword", 1, db);
  equipInventoryItem(character.id, "straight-sword", db);
  getPlayerWorldSnapshot(character.id, db);
  travelPlayer(character.id, "loc-bamboo-grove", db);
  return character;
}

describe("persistent turn-based encounters", () => {
  it("resolves initiative, a critical weapon attack, victory rewards, and reload persistence", () => {
    const db = getDatabase();
    const character = prepareCharacter("Encounter Victory Tester");
    const encounter = startEncounter(character.id, db, new SequenceRandomSource([20, 1]));
    expect(encounter.status).toBe("active");
    expect(encounter.activeActor).toBe("player");
    expect(encounter.initiativeOrder).toEqual(["player", "enemy"]);
    expect(encounter.enemy.hitPoints).toBe(14);

    const actionId = "b8a72a5c-fb4f-48a4-a76c-8c9c7db51c14";
    const victory = attackEncounter(character.id, actionId, db, new SequenceRandomSource([20, 8, 8]));
    expect(victory.status).toBe("victory");
    expect(victory.enemy.hitPoints).toBe(0);
    expect(victory.enemy.defeated).toBe(true);
    expect(victory.log.some((entry) => entry.kind === "victory")).toBe(true);
    const replay = attackEncounter(character.id, actionId, db, new SequenceRandomSource([]));
    expect(replay.status).toBe("victory");
    expect(getActiveEncounter(character.id, db)).toBeNull();

    const history = listEncounterHistory(character.id, 5, db);
    expect(history[0]?.id).toBe(encounter.id);
    expect(history[0]?.status).toBe("victory");
    const worldState = db.select().from(characterWorldStates)
      .where(eq(characterWorldStates.characterId, character.id)).get();
    expect(worldState?.currency).toBe(65);
    expect(loadCharacter(character.id, db)?.experience).toBe(25);
  });

  it("rejects travel through the API while an encounter is active", async () => {
    const db = getDatabase();
    const character = prepareCharacter("Encounter Travel Lock Tester");
    startEncounter(character.id, db, new SequenceRandomSource([20, 1]));
    const response = await travelPost(new Request("http://127.0.0.1:3000/api/player-world/travel", {
      method: "POST",
      headers: {
        Origin: "http://127.0.0.1:3000",
        "Sec-Fetch-Site": "same-origin",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ characterId: character.id, destinationId: "loc-kaifeng" }),
    }));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ error: "This action is unavailable during an active encounter." });
  });

  it("resolves an enemy-first initiative and automatically returns control to the player", () => {
    const db = getDatabase();
    const character = prepareCharacter("Encounter Initiative Tester");
    const encounter = startEncounter(character.id, db, new SequenceRandomSource([1, 20, 1]));
    expect(encounter.initiativeOrder).toEqual(["enemy", "player"]);
    expect(encounter.activeActor).toBe("player");
    expect(encounter.log.some((entry) => entry.actor === "enemy" && entry.kind === "attack")).toBe(true);
    expect(getActiveEncounter(character.id, db)?.id).toBe(encounter.id);

    const next = endEncounterTurn(character.id, "e3ab3c7f-cc71-43d9-9fb1-22a3a2f74e43", db, new SequenceRandomSource([1]));
    expect(next.round).toBe(2);
    expect(next.activeActor).toBe("player");
    expect(next.player.actionAvailable).toBe(true);
    closeDatabase();
    const resumed = getActiveEncounter(character.id, getDatabase());
    expect(resumed?.round).toBe(2);
    expect(resumed?.id).toBe(encounter.id);
  });
  it("selects distinct regional enemies at Jade River and Azure Peak", () => {
    const db = getDatabase();
    const riverCharacter = prepareCharacter("Jade River Encounter Tester");
    db.update(characterWorldStates).set({ locationId: "loc-jade-river" })
      .where(eq(characterWorldStates.characterId, riverCharacter.id)).run();
    const riverEncounter = startEncounter(riverCharacter.id, db, new SequenceRandomSource([20, 1]));
    expect(riverEncounter.enemy.name).toBe("Jade River Marauder");
    expect(riverEncounter.enemy.hitPoints).toBe(18);

    const peakCharacter = prepareCharacter("Azure Peak Encounter Tester");
    db.update(characterWorldStates).set({ locationId: "loc-azure-peak" })
      .where(eq(characterWorldStates.characterId, peakCharacter.id)).run();
    const peakEncounter = startEncounter(peakCharacter.id, db, new SequenceRandomSource([20, 1]));
    expect(peakEncounter.enemy.name).toBe("Azure Peak Wolf");
    expect(peakEncounter.enemy.hitPoints).toBe(12);
  });

  it("persists defeat and applies Unconscious when an enemy critical hit reduces HP to zero", () => {
    const db = getDatabase();
    const character = prepareCharacter("Encounter Defeat Tester");
    const encounter = startEncounter(character.id, db, new SequenceRandomSource([1, 20, 20, 6, 6]));
    expect(encounter.status).toBe("defeat");
    expect(encounter.activeActor).toBe("none");
    expect(encounter.player.hitPoints).toBe(0);
    const health = db.select().from(characterHealth).where(eq(characterHealth.characterId, character.id)).get();
    expect(health?.currentHitPoints).toBe(0);
    const conditions = db.select().from(characterConditions).where(eq(characterConditions.characterId, character.id)).all();
    expect(conditions.some((condition) => condition.condition === "unconscious")).toBe(true);
    expect(listEncounterHistory(character.id)[0]?.status).toBe("defeat");
    expect(() => startEncounter(character.id, db)).toThrow(/wait 60 seconds/);
    const recovery = recoverAfterDefeat(character.id, db);
    expect(recovery.health.currentHitPoints).toBe(1);
    expect(recovery.locationId).toBe("loc-kaifeng");
    expect(recovery.currencyPenalty).toBeGreaterThanOrEqual(0);
    expect(getPlayerWorldSnapshot(character.id, db).player.locationId).toBe("loc-kaifeng");
  });
  it("blocks immediate repeat victories and reduces later rewards for the same enemy", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "Combat Reward Gate Tester" }, db);
    getPlayerWorldSnapshot(character.id, db);
    addInventoryItem(character.id, "straight-sword", 1, db);
    equipInventoryItem(character.id, "straight-sword", db);
    travelPlayer(character.id, "loc-bamboo-grove", db);
    const first = startEncounter(character.id, db, new SequenceRandomSource([20, 1]));
    const firstWin = attackEncounter(character.id, "c1a6efb5-7771-4f53-9a4b-ff51c8e2e101", db, new SequenceRandomSource([20, 8, 8]));
    expect(firstWin.status).toBe("victory");
    expect(() => startEncounter(character.id, db, new SequenceRandomSource([20, 1]))).toThrow(EncounterError);
    advanceWorldHours(6, db);
    const second = startEncounter(character.id, db, new SequenceRandomSource([20, 1]));
    expect(second.rewardCurrency).toBe(Math.floor(first.rewardCurrency / 2));
    expect(second.rewardExperience).toBe(Math.floor(first.rewardExperience / 2));
  });

});
