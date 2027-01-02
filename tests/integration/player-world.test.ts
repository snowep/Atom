import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDatabase, getDatabase } from "@/server/db";
import { createCharacter } from "@/server/game/characters";
import {
  gatherPlayerResource, getPlayerWorldSnapshot, interactWithNpc, PlayerWorldError, travelPlayer,
} from "@/server/game/player-world";

let dataDirectory = "";

beforeAll(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-player-world-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});

afterAll(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("M3 player world actions", () => {
  it("spawns at Kaifeng, accepts a quest, travels, gathers, completes the objective and resumes after restart", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "Player World Tester" }, db);
    const initial = getPlayerWorldSnapshot(character.id, db);
    expect(initial.player.locationId).toBe("loc-kaifeng");
    expect(initial.player.currency).toBe(50);
    expect(initial.npcs.some((npc) => npc.id === "npc-li-xue")).toBe(true);

    const dialogue = interactWithNpc(character.id, "npc-li-xue", "ask-for-work", db);
    expect(dialogue.reply).toContain("three wild herbs");
    expect(dialogue.snapshot.quests[0]).toMatchObject({ id: "restock-herbs", status: "active", progress: 0 });

    const grove = travelPlayer(character.id, "loc-bamboo-grove", db);
    expect(grove.player.locationId).toBe("loc-bamboo-grove");
    expect(grove.world.clockHour).toBeGreaterThan(initial.world.clockHour);

    const partial = gatherPlayerResource(character.id, "wild-herb", 2, db);
    expect(partial.inventory.items.find((item) => item.itemId === "herb-bundle")?.quantity).toBe(2);
    expect(partial.quests[0]).toMatchObject({ status: "active", progress: 2 });
    expect(partial.locations.find((location) => location.id === "loc-bamboo-grove")?.resources
      .find((resource) => resource.resourceId === "wild-herb")?.quantity).toBe(16);

    const completed = gatherPlayerResource(character.id, "wild-herb", 1, db);
    expect(completed.quests[0]).toMatchObject({ status: "completed", progress: 3 });
    expect(completed.player.currency).toBe(50);
    expect(completed.inventory.items.find((item) => item.itemId === "herb-bundle")?.quantity).toBe(3);

    travelPlayer(character.id, "loc-kaifeng", db);
    const liXue = getPlayerWorldSnapshot(character.id, db).npcs.find((npc) => npc.id === "npc-li-xue");
    expect(liXue?.dialogueOptions.map((option) => option.id)).toContain("turn-in-restock-herbs");
    const handIn = interactWithNpc(character.id, "npc-li-xue", "turn-in-restock-herbs", db);
    expect(handIn.reply).toContain("completing the herb request");
    expect(handIn.snapshot.player.currency).toBe(75);
    expect(handIn.snapshot.inventory.items.find((item) => item.itemId === "herb-bundle")?.quantity ?? 0).toBe(0);

    travelPlayer(character.id, "loc-bamboo-grove", db);
    const afterExtraGather = gatherPlayerResource(character.id, "wild-herb", 1, db);
    expect(afterExtraGather.player.currency).toBe(75);
    expect(afterExtraGather.quests[0].progress).toBe(3);

    expect(() => travelPlayer(character.id, "loc-jade-river", db)).toThrow(PlayerWorldError);
    expect(() => gatherPlayerResource(character.id, "iron-sand", 1, db)).toThrow(PlayerWorldError);

    closeDatabase();
    const resumed = getPlayerWorldSnapshot(character.id, getDatabase());
    expect(resumed.player.locationId).toBe("loc-bamboo-grove");
    expect(resumed.player.currency).toBe(75);
    expect(resumed.quests[0]).toMatchObject({ status: "completed", progress: 3 });
    expect(resumed.inventory.items.find((item) => item.itemId === "herb-bundle")?.quantity).toBe(1);
  });
});
