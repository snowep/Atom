import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { WorldNpcStateSchema } from "@/game/world/types";
import { advanceWorldHours } from "@/server/game/world";
import { closeDatabase, getDatabase } from "@/server/db";
import { worldNpcs } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { createCharacter, loadCharacter } from "@/server/game/characters";
import { getPlayerWorldSnapshot, interactWithNpc, travelPlayer, gatherPlayerResource, PlayerWorldError } from "@/server/game/player-world";
import { craftItem } from "@/server/game/economy";
import { addInventoryItem, equipInventoryItem } from "@/server/game/inventory";
import { startEncounter, attackEncounter } from "@/server/game/encounters";
import { SequenceRandomSource } from "../helpers/sequence-random";

let dataDirectory = "";

function pinNpcAtSeededLocation(db: ReturnType<typeof getDatabase>, npcId: string): void {
  const npc = db.select().from(worldNpcs).where(eq(worldNpcs.id, npcId)).get();
  if (!npc) throw new Error("NPC fixture was not seeded: " + npcId);
  const state = WorldNpcStateSchema.parse(JSON.parse(npc.payload) as unknown);
  state.schedule = Array.from({ length: 24 }, (_, hour) => ({ hour, action: "rest" as const }));
  db.update(worldNpcs).set({ payload: JSON.stringify(state) }).where(eq(worldNpcs.id, npcId)).run();
}
beforeEach(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-quest-lifecycle-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});
afterEach(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("versioned quest lifecycle", () => {
  it("enforces prerequisites and advances gather, craft, and defeat objectives with atomic rewards", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "Quest Lifecycle Tester" }, db);
    getPlayerWorldSnapshot(character.id, db);
    pinNpcAtSeededLocation(db, "npc-li-xue");

    expect(() => interactWithNpc(character.id, "npc-li-xue", "ask-about-bandits", db)).toThrow(PlayerWorldError);
    interactWithNpc(character.id, "npc-li-xue", "ask-for-work", db);
    expect(() => interactWithNpc(character.id, "npc-li-xue", "ask-about-bandits", db)).toThrow(PlayerWorldError);

    travelPlayer(character.id, "loc-bamboo-grove", db);
    gatherPlayerResource(character.id, "wild-herb", 3, db);
    travelPlayer(character.id, "loc-kaifeng", db);
    interactWithNpc(character.id, "npc-li-xue", "turn-in-restock-herbs", db);
    expect(loadCharacter(character.id, db)?.experience).toBe(60);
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
    expect(snapshot.player.currency).toBe(75);
    expect(snapshot.inventory.items.find((item) => item.itemId === "medicinal-salve")?.quantity).toBe(1);
    snapshot = interactWithNpc(character.id, "npc-li-xue", "turn-in-craft-salve", db).snapshot;
    expect(snapshot.player.currency).toBe(85);
    expect(loadCharacter(character.id, db)?.experience).toBe(110);
    expect(snapshot.inventory.items.find((item) => item.itemId === "medicinal-salve")?.quantity ?? 0).toBe(0);

    addInventoryItem(character.id, "straight-sword", 1, db);
    equipInventoryItem(character.id, "straight-sword", db);
    travelPlayer(character.id, "loc-bamboo-grove", db);
    startEncounter(character.id, db, new SequenceRandomSource([20, 1]));
    const encounter = attackEncounter(character.id, "bd51bb42-c4c6-4d5b-8d62-3e24f1f4a75d", db, new SequenceRandomSource([20, 8, 8]));
    expect(encounter.status).toBe("victory");
    snapshot = getPlayerWorldSnapshot(character.id, db);
    expect(snapshot.quests.find((quest) => quest.id === "clear-bandit")).toMatchObject({ status: "completed", progress: 1 });
    expect(snapshot.player.currency).toBe(140);

    const afterRewards = loadCharacter(character.id, db);
    expect(afterRewards?.experience).toBe(255);
    const experienceAfterVictory = afterRewards?.experience;
    const replayed = attackEncounter(
      character.id,
      "bd51bb42-c4c6-4d5b-8d62-3e24f1f4a75d",
      db,
      new SequenceRandomSource([1]),
    );
    expect(replayed.status).toBe("victory");
    expect(loadCharacter(character.id, db)?.experience).toBe(experienceAfterVictory);
  });

  it("unlocks the spirit bamboo gathering and training staff crafting quest chain", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "Training Staff Quest Tester" }, db);
    getPlayerWorldSnapshot(character.id, db);
    pinNpcAtSeededLocation(db, "npc-li-xue");

    const initialOptions = getPlayerWorldSnapshot(character.id, db).npcs.find((npc) => npc.id === "npc-li-xue")?.dialogueOptions ?? [];
    expect(initialOptions.map((option) => option.id)).not.toContain("ask-about-bamboo");

    interactWithNpc(character.id, "npc-li-xue", "ask-for-work", db);
    travelPlayer(character.id, "loc-bamboo-grove", db);
    gatherPlayerResource(character.id, "wild-herb", 3, db);
    travelPlayer(character.id, "loc-kaifeng", db);
    interactWithNpc(character.id, "npc-li-xue", "turn-in-restock-herbs", db);

    let npc = getPlayerWorldSnapshot(character.id, db).npcs.find((entry) => entry.id === "npc-li-xue");
    expect(npc?.dialogueOptions.map((option) => option.id)).toContain("ask-about-bamboo");
    interactWithNpc(character.id, "npc-li-xue", "ask-about-bamboo", db);
    const statusReply = interactWithNpc(character.id, "npc-li-xue", "ask-bamboo-status", db);
    expect(statusReply.reply).toContain("Gathered: 0 of 3");

    travelPlayer(character.id, "loc-bamboo-grove", db);
    gatherPlayerResource(character.id, "spirit-bamboo", 3, db);
    travelPlayer(character.id, "loc-kaifeng", db);

    interactWithNpc(character.id, "npc-li-xue", "turn-in-gather-spirit-bamboo", db);
    npc = getPlayerWorldSnapshot(character.id, db).npcs.find((entry) => entry.id === "npc-li-xue");
    expect(npc?.dialogueOptions.map((option) => option.id)).toContain("ask-about-staff");
    interactWithNpc(character.id, "npc-li-xue", "ask-about-staff", db);
    const craftStatus = interactWithNpc(character.id, "npc-li-xue", "ask-staff-status", db);
    expect(craftStatus.reply).toContain("Crafted: 0 of 1");

    travelPlayer(character.id, "loc-bamboo-grove", db);
    gatherPlayerResource(character.id, "spirit-bamboo", 3, db);
    travelPlayer(character.id, "loc-kaifeng", db);

    craftItem({
      characterId: character.id,
      actionId: "5e3e76b7-18c4-4d59-93a5-e97c48ad8f43",
      recipeId: "craft-wooden-staff",
    }, db);
    const snapshot = getPlayerWorldSnapshot(character.id, db);
    expect(snapshot.inventory.items.find((item) => item.itemId === "wooden-staff")?.quantity).toBe(1);
    expect(snapshot.quests.find((quest) => quest.id === "gather-spirit-bamboo"))
      .toMatchObject({ status: "completed", progress: 3 });
    expect(snapshot.quests.find((quest) => quest.id === "craft-training-staff"))
      .toMatchObject({ status: "completed", progress: 1 });
    expect(snapshot.player.currency).toBe(90);
    const staffHandIn = interactWithNpc(character.id, "npc-li-xue", "turn-in-craft-training-staff", db);
    expect(staffHandIn.snapshot.player.currency).toBe(110);
    expect(loadCharacter(character.id, db)?.experience).toBe(200);
    expect(staffHandIn.snapshot.inventory.items.find((item) => item.itemId === "wooden-staff")?.quantity ?? 0).toBe(0);
  });

  it("fails an expired quest when its deadline is reached", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "Quest Deadline Tester" }, db);
    getPlayerWorldSnapshot(character.id, db);
    interactWithNpc(character.id, "npc-li-xue", "ask-for-work", db);
    for (let i = 0; i < 12; i += 1) advanceWorldHours(6, db, new Date());
    const snapshot = getPlayerWorldSnapshot(character.id, db);
    expect(snapshot.quests.find((quest) => quest.id === "restock-herbs")).toMatchObject({
      status: "failed", failureReason: "deadline-expired", progress: 0,
    });
  });

  it("completes the iron-sand gathering and patrol-spear crafting quest chain", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "Iron Patrol Quest Tester" }, db);
    const initial = getPlayerWorldSnapshot(character.id, db);
    expect(initial.npcs.find((npc) => npc.id === "npc-chen-wei")).toBeDefined();

    interactWithNpc(character.id, "npc-chen-wei", "ask-for-iron-sand", db);
    travelPlayer(character.id, "loc-jade-river", db);
    gatherPlayerResource(character.id, "iron-sand", 4, db);

    const guard = getPlayerWorldSnapshot(character.id, db).npcs.find((npc) => npc.id === "npc-chen-wei");
    expect(guard?.locationId).toBe("loc-jade-river");
    expect(guard?.dialogueOptions.map((option) => option.id)).toContain("ask-about-spear");
    expect(guard?.dialogueOptions.map((option) => option.id)).toContain("turn-in-gather-iron-sand");
    pinNpcAtSeededLocation(db, "npc-chen-wei");
    interactWithNpc(character.id, "npc-chen-wei", "turn-in-gather-iron-sand", db);
    interactWithNpc(character.id, "npc-chen-wei", "ask-about-spear", db);
    gatherPlayerResource(character.id, "iron-sand", 3, db);
    travelPlayer(character.id, "loc-kaifeng", db);

    craftItem({
      characterId: character.id,
      actionId: "f274b9ba-03ee-492a-a12b-12e3a01a12f0",
      recipeId: "iron-ingot",
    }, db);
    addInventoryItem(character.id, "spirit-bamboo", 1, db);
    const crafted = craftItem({
      characterId: character.id,
      actionId: "9e644b18-8b5d-4ea1-a581-7254c701d9ca",
      recipeId: "forge-spear",
    }, db);

    expect(crafted.inventory.find((item) => item.itemId === "spear")?.quantity).toBe(1);
    expect(getPlayerWorldSnapshot(character.id, db).quests.find((quest) => quest.id === "gather-iron-sand"))
      .toMatchObject({ status: "completed", progress: 4 });
    expect(getPlayerWorldSnapshot(character.id, db).quests.find((quest) => quest.id === "forge-spear"))
      .toMatchObject({ status: "completed", progress: 1 });
    travelPlayer(character.id, "loc-jade-river", db);
    const spearHandIn = interactWithNpc(character.id, "npc-chen-wei", "turn-in-forge-spear", db);
    expect(spearHandIn.snapshot.inventory.items.find((item) => item.itemId === "spear")?.quantity ?? 0).toBe(0);
    expect(loadCharacter(character.id, db)?.experience).toBe(140);
  });
});
