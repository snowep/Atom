import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createCharacter } from "@/server/game/characters";
import { getPlayerWorldSnapshot, gatherPlayerResource, interactWithNpc, travelPlayer } from "@/server/game/player-world";
import { closeDatabase, getDatabase } from "@/server/db";
import { processFreeTextDialogue } from "@/server/game/dialogue-service";

let dataDirectory = "";

beforeEach(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-rime-dialogue-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});

afterEach(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("persistent RIME NPC conversations", () => {
  it("offers the road quest and accepts it through a contextual follow-up", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "RIME Integration Tester" }, db);
    getPlayerWorldSnapshot(character.id, db);

    // Complete Li Xue's prerequisite herb request so the bandit contract is available.
    interactWithNpc(character.id, "npc-li-xue", "ask-for-work", db);
    travelPlayer(character.id, "loc-bamboo-grove", db);
    gatherPlayerResource(character.id, "wild-herb", 3, db);
    travelPlayer(character.id, "loc-kaifeng", db);

    const first = processFreeTextDialogue(
      character.id,
      "npc-li-xue",
      "Hey Li Xue, I heard there was trouble on the road. Need any help?",
      db,
    );
    expect(first.turn.intent).toBe("ask_about_quest");
    expect(first.turn.nodeId).toBe("quest-offer-bandit");
    expect(first.turn.resolvedTopic).toBe("clear-bandit");
    expect(first.reply).toContain("bandit");

    const second = processFreeTextDialogue(
      character.id,
      "npc-li-xue",
      "I'll deal with him.",
      db,
    );
    expect(second.turn.intent).toBe("accept_quest");
    expect(second.turn.nodeId).toBe("accept-bandit");
    expect(second.turn.effectsApplied).toContain("acceptQuest:clear-bandit");
    expect(second.snapshot.quests.find((quest) => quest.id === "clear-bandit"))
      .toMatchObject({ status: "active", progress: 0 });

    const savedHistory = second.snapshot.npcs.find((npc) => npc.id === "npc-li-xue")?.dialogueHistory;
    expect(savedHistory).toHaveLength(2);
    expect(savedHistory?.[0].playerInput).toContain("trouble on the road");
    expect(savedHistory?.[1].resolvedTopic).toBe("clear-bandit");
  });
});
