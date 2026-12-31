import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { WORLD_ID, WorldNpcStateSchema } from "@/game/world/types";
import { worldNpcs } from "@/server/db/schema";
import { recordObservedWorldEvent } from "@/server/game/world";
import { createCharacter } from "@/server/game/characters";
import { getPlayerWorldSnapshot, gatherPlayerResource, interactWithNpc, travelPlayer } from "@/server/game/player-world";
import { closeDatabase, getDatabase } from "@/server/db";
import { processFreeTextDialogue } from "@/server/game/dialogue-service";
import { adjustNpcRelationshipTx } from "@/server/game/relationships";

let dataDirectory = "";

function pinNpcAtSeededLocation(db: ReturnType<typeof getDatabase>, npcId: string): void {
  const npc = db.select().from(worldNpcs).where(eq(worldNpcs.id, npcId)).get();
  if (!npc) throw new Error("NPC fixture was not seeded: " + npcId);
  const state = WorldNpcStateSchema.parse(JSON.parse(npc.payload) as unknown);
  state.schedule = Array.from({ length: 24 }, (_, hour) => ({ hour, action: "rest" as const }));
  db.update(worldNpcs).set({ payload: JSON.stringify(state) }).where(eq(worldNpcs.id, npcId)).run();
}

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
    pinNpcAtSeededLocation(db, "npc-li-xue");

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
  it("uses only episodic memories known by the NPC being addressed", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "NPC Memory Boundary Tester" }, db);
    const initial = getPlayerWorldSnapshot(character.id, db);
    pinNpcAtSeededLocation(db, "npc-li-xue");
    pinNpcAtSeededLocation(db, "npc-shen-rui");

    recordObservedWorldEvent({
      worldId: WORLD_ID,
      locationId: null,
      eventType: "private-report",
      title: "Hidden eastern pass",
      description: "Shen Rui witnessed a private courier meeting about the hidden eastern pass.",
      clockHour: initial.world.clockHour,
      actorNpcIds: ["npc-shen-rui"],
    }, db);

    const liXueReply = processFreeTextDialogue(
      character.id,
      "npc-li-xue",
      "What's happening near the hidden eastern pass?",
      db,
    );
    expect(liXueReply.turn.intent).toBe("ask_about_world");
    expect(liXueReply.reply).not.toContain("hidden eastern pass");

    // Put Shen Rui at the player's current location without granting the event
    // to other NPCs; his episodic memory remains scoped to his own NPC id.
    db.update(worldNpcs).set({ locationId: "loc-kaifeng" })
      .where(eq(worldNpcs.id, "npc-shen-rui")).run();

    const shenRuiReply = processFreeTextDialogue(
      character.id,
      "npc-shen-rui",
      "What's happening near the hidden eastern pass?",
      db,
    );
    expect(shenRuiReply.turn.intent).toBe("ask_about_world");
    expect(shenRuiReply.reply).toContain("I know this directly");
    expect(shenRuiReply.reply).toContain("hidden eastern pass");
  });

  it("caps positive affinity and trust gains per NPC per game day", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "Relationship Cap Tester" }, db);
    getPlayerWorldSnapshot(character.id, db);
    const now = new Date("2026-12-30T09:00:00.000Z");

    db.transaction((tx) => {
      for (let index = 0; index < 8; index += 1) {
        adjustNpcRelationshipTx(tx, character.id, "npc-li-xue", 1, 1, 12, now);
      }
    });

    let npc = getPlayerWorldSnapshot(character.id, db).npcs.find((entry) => entry.id === "npc-li-xue");
    expect(npc).toMatchObject({ affinity: 3, trust: 3 });

    db.transaction((tx) => {
      adjustNpcRelationshipTx(tx, character.id, "npc-li-xue", 1, 1, 13, now);
      adjustNpcRelationshipTx(tx, character.id, "npc-li-xue", 1, 1, 13, now);
    });

    npc = getPlayerWorldSnapshot(character.id, db).npcs.find((entry) => entry.id === "npc-li-xue");
    expect(npc).toMatchObject({ affinity: 5, trust: 5 });
  });

});
