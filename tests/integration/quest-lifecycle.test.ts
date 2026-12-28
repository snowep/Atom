import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { advanceWorldHours } from "@/server/game/world";
import { closeDatabase, getDatabase } from "@/server/db";
import { createCharacter } from "@/server/game/characters";
import { getPlayerWorldSnapshot, interactWithNpc } from "@/server/game/player-world";
import { craftItem } from "@/server/game/economy";
import { addInventoryItem, equipInventoryItem } from "@/server/game/inventory";
import { travelPlayer, gatherPlayerResource, PlayerWorldError } from "@/server/game/player-world";
import { startEncounter, attackEncounter } from "@/server/game/encounters";
import { SequenceRandomSource } from "../helpers/sequence-random";
import { eq } from "drizzle-orm";
import { worldNpcs } from "@/server/db/schema";

let dataDirectory = "";
beforeAll(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-quest-lifecycle-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});
afterAll(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("versioned quest lifecycle", () => {
  it("enforces prerequisites and advances gather, craft, and defeat objectives with atomic rewards", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "Quest Lifecycle Tester" }, db);
    getPlayerWorldSnapshot(character.id, db);

    expect(() => interactWithNpc(character.id, "npc-li-xue", "ask-about-bandits", db)).toThrow(PlayerWorldError);
    interactWithNpc(character.id, "npc-li-xue", "ask-for-work", db);
    expect(() => interactWithNpc(character.id, "npc-li-xue", "ask-about-bandits", db)).toThrow(PlayerWorldError);

    travelPlayer(character.id, "loc-bamboo-grove", db);
    gatherPlayerResource(character.id, "wild-herb", 3, db);
    travelPlayer(character.id, "loc-kaifeng", db);
    const offered = getPlayerWorldSnapshot(character.id, db).npcs.find((npc) => npc.id === "npc-li-xue");
    expect(offered?.dialogueOptions.map((option) => option.id)).toContain("ask-about-bandits");
    expect(offered?.dialogueOptions.map((option) => option.id)).toContain("ask-about-salve");

    interactWithNpc(character.id, "npc-li-xue", "ask-about-bandits", db);
    interactWithNpc(character.id, "npc-li-xue", "ask-about-salve", db);
    addInventoryItem(character.id, "herb-bundle", 2, db);
    addInventoryItem(character.id, "mountain-ginseng", 1, db);
    craftItem({ characterId: character.id, actionId: "faea8a5a-b4bd-4c57-bad6-2c48b5ac42d1", recipeId: "medicinal-salve" }, db);
    let snapshot = getPlayerWorldSnapshot(character.id, db);
    expect(snapshot.quests.find((quest) => quest.id === "craft-salve")).toMatchObject({ status: "completed", progress: 1 });
    expect(snapshot.player.currency).toBe(85);

    addInventoryItem(character.id, "straight-sword", 1, db);
    equipInventoryItem(character.id, "straight-sword", db);
    travelPlayer(character.id, "loc-bamboo-grove", db);
    startEncounter(character.id, db, new SequenceRandomSource([20, 1]));
    const encounter = attackEncounter(character.id, "bd51bb42-c4c6-4d5b-8d62-3e24f1f4a75d", db, new SequenceRandomSource([20, 8, 8]));
    expect(encounter.status).toBe("victory");
    snapshot = getPlayerWorldSnapshot(character.id, db);
    expect(snapshot.quests.find((quest) => quest.id === "clear-bandit")).toMatchObject({ status: "completed", progress: 1 });
    expect(snapshot.player.currency).toBe(140);
  });

  it("fails an expired quest and permits a clean restart", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "Quest Deadline Tester" }, db);
    getPlayerWorldSnapshot(character.id, db);
    interactWithNpc(character.id, "npc-li-xue", "ask-for-work", db);
    for (let i = 0; i < 12; i += 1) advanceWorldHours(6, db, new Date());
    let snapshot = getPlayerWorldSnapshot(character.id, db);
    expect(snapshot.quests.find((quest) => quest.id === "restock-herbs")).toMatchObject({
      status: "failed", failureReason: "deadline-expired", progress: 0,
    });
    db.update(worldNpcs).set({ locationId: "loc-kaifeng" }).where(eq(worldNpcs.id, "npc-li-xue")).run();
    interactWithNpc(character.id, "npc-li-xue", "ask-for-work", db);
    snapshot = getPlayerWorldSnapshot(character.id, db);
    expect(snapshot.quests.find((quest) => quest.id === "restock-herbs")).toMatchObject({
      status: "active", failureReason: null, progress: 0,
    });
  });
});
