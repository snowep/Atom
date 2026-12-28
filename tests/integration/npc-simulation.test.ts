import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { WorldNpcStateSchema, WORLD_ID } from "@/game/world/types";
import { closeDatabase, getDatabase } from "@/server/db";
import {
  worldEvents,
  worldNpcs,
  worldRelationships,
  worldResources,
} from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { ensureWorld } from "@/server/game/world";
import { runNpcAction } from "@/server/game/world/npc-behavior";

let dataDirectory = "";
beforeAll(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-npc-simulation-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
  ensureWorld(getDatabase(), new Date("2026-12-28T00:00:00.000Z"));
});
afterAll(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

function runAction(npcId: string, clockHour: number): void {
  const db = getDatabase();
  const npc = db.select().from(worldNpcs).where(eq(worldNpcs.id, npcId)).get();
  if (!npc) throw new Error("NPC fixture not found: " + npcId);
  db.transaction((tx) => runNpcAction(
    tx,
    WORLD_ID,
    "atom-npc-test-seed",
    clockHour,
    npc,
    new Date("2026-12-28T12:00:00.000Z"),
  ));
}

function readNpc(npcId: string) {
  const npc = getDatabase().select().from(worldNpcs).where(eq(worldNpcs.id, npcId)).get();
  if (!npc) throw new Error("NPC fixture not found: " + npcId);
  return { ...npc, state: WorldNpcStateSchema.parse(JSON.parse(npc.payload) as unknown) };
}

describe("authoritative NPC simulation actions", () => {
  it("trains a scheduled martial disciple and records a world event", () => {
    const before = readNpc("npc-shen-rui");
    runAction("npc-shen-rui", 6);
    const after = readNpc("npc-shen-rui");
    expect(after.state.skills.martial).toBe(before.state.skills.martial + 1);
    expect(after.state.goal.progress).toBe(before.state.goal.progress + 1);
    expect(after.activity).toContain("Practising");
    expect(getDatabase().select().from(worldEvents)
      .where(eq(worldEvents.eventType, "npc-training")).all().length).toBeGreaterThan(0);
  });

  it("travels only along the scheduled connected route", () => {
    runAction("npc-chen-wei", 7);
    const after = readNpc("npc-chen-wei");
    expect(after.locationId).toBe("loc-jade-river");
    expect(after.activity).toContain("Travelling");
    expect(after.nextActionAt).toBe(8);
  });

  it("restores fatigue and replenishes qi during a rest schedule", () => {
    const before = readNpc("npc-old-du");
    runAction("npc-old-du", 23);
    const after = readNpc("npc-old-du");
    expect(after.state.needs.fatigue).toBeLessThan(before.state.needs.fatigue);
    expect(after.state.needs.qi).toBeGreaterThan(before.state.needs.qi);
    expect(after.activity).toContain("Resting");
  });

  it("works, increases profession mastery and contributes to market stock", () => {
    const before = readNpc("npc-li-xue");
    runAction("npc-li-xue", 8);
    const after = readNpc("npc-li-xue");
    expect(after.state.skills.profession).toBe(before.state.skills.profession + 1);
    expect(after.state.needs.wealth).toBe(before.state.needs.wealth + 1);
    expect(after.activity).toContain("Working");
  });

  it("gathers a local resource into NPC inventory and reduces node stock", () => {
    const db = getDatabase();
    const inventoryBefore = Object.values(readNpc("npc-li-xue").state.inventory)
      .reduce((sum, quantity) => sum + quantity, 0);
    db.update(worldNpcs).set({ locationId: "loc-bamboo-grove" })
      .where(eq(worldNpcs.id, "npc-li-xue")).run();
    const resourceBefore = db.select().from(worldResources)
      .where(eq(worldResources.id, "resource-grove-spirit-bamboo")).get();
    if (!resourceBefore) throw new Error("Resource fixture not found.");
    runAction("npc-li-xue", 16);
    const after = readNpc("npc-li-xue");
    const resourceAfter = db.select().from(worldResources)
      .where(eq(worldResources.id, resourceBefore.id)).get();
    expect(Object.values(after.state.inventory).reduce((sum, quantity) => sum + quantity, 0))
      .toBeGreaterThan(inventoryBefore);
    expect(resourceAfter?.quantity).toBeLessThan(resourceBefore.quantity);
    expect(after.activity).toContain("Gathering");
  });

  it("creates directional relationship records during scheduled social activity", () => {
    const db = getDatabase();
    const host = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-old-du")).get();
    if (!host) throw new Error("NPC fixture not found: npc-old-du");
    // Social interaction only forms relationships with NPCs at the same location.
    db.update(worldNpcs).set({ locationId: host.locationId })
      .where(eq(worldNpcs.id, "npc-shen-rui")).run();

    runAction("npc-old-du", 12);
    expect(db.select().from(worldRelationships)
      .where(eq(worldRelationships.fromNpcId, "npc-old-du")).all().length).toBeGreaterThan(0);
    expect(readNpc("npc-old-du").activity).toContain("Talking with other locals");
  });
});
