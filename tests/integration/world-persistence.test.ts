import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { WORLD_ID, WorldNpcStateSchema } from "@/game/world/types";
import { closeDatabase, getDatabase } from "@/server/db";
import { eq } from "drizzle-orm";
import { appMetadata, worldNpcs, worldResources } from "@/server/db/schema";
import {
  advanceWorldHours,
  catchUpWorld,
  getWorldSnapshot,
  recordObservedWorldEvent,
  ensureWorld,
} from "@/server/game/world";

let dataDirectory = "";

beforeAll(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-world-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});

afterAll(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("M2 living-world persistence and simulation", () => {
  it("seeds a persistent world with locations, NPCs, factions and market resources", () => {
    const now = new Date("2026-12-28T00:00:00.000Z");
    const snapshot = getWorldSnapshot(getDatabase(), now);

    expect(snapshot.world.id).toBe(WORLD_ID);
    expect(snapshot.locations.length).toBeGreaterThanOrEqual(4);
    expect(snapshot.npcs.length).toBeGreaterThanOrEqual(4);
    expect(snapshot.factions.length).toBeGreaterThanOrEqual(3);
    expect(snapshot.markets.length).toBeGreaterThan(0);
    expect(snapshot.markets.some((market) => market.locationId === "loc-bamboo-grove" && market.itemId === "travel-rations")).toBe(true);
    expect(snapshot.markets.some((market) => market.locationId === "loc-jade-river" && market.itemId === "travel-rations")).toBe(true);
    expect(snapshot.markets.some((market) => market.locationId === "loc-azure-peak" && market.itemId === "travel-rations")).toBe(true);
    expect(snapshot.locations.some((location) => location.resources.length > 0)).toBe(true);
  });

  it("backfills new workers, river fish and one-time production inputs into existing saves", () => {
    const db = getDatabase();
    const now = new Date("2026-12-28T00:00:00.000Z");
    getWorldSnapshot(db, now);

    const oldLi = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-li-xue")).get();
    const oldDu = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-old-du")).get();
    if (!oldLi || !oldDu) throw new Error("Legacy NPC fixtures were not seeded.");
    const liState = WorldNpcStateSchema.parse(JSON.parse(oldLi.payload) as unknown);
    liState.inventory = { "dried-herb": 4 };
    db.update(worldNpcs).set({ payload: JSON.stringify(liState) })
      .where(eq(worldNpcs.id, oldLi.id)).run();
    const duState = WorldNpcStateSchema.parse(JSON.parse(oldDu.payload) as unknown);
    duState.inventory = { "tea-leaf": 6, rations: 4 };
    db.update(worldNpcs).set({ payload: JSON.stringify(duState) })
      .where(eq(worldNpcs.id, oldDu.id)).run();

    db.delete(worldNpcs).where(eq(worldNpcs.id, "npc-bao-ren")).run();
    db.delete(worldNpcs).where(eq(worldNpcs.id, "npc-yu-lin")).run();
    db.delete(worldResources).where(eq(worldResources.id, "resource-river-fish")).run();
    db.delete(appMetadata).where(eq(appMetadata.key, "npc_production_inputs_seeded_v1")).run();

    ensureWorld(db, now);
    const upgradedLi = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-li-xue")).get();
    const upgradedDu = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-old-du")).get();
    const riverResource = db.select().from(worldResources).where(eq(worldResources.id, "resource-river-fish")).get();
    const blacksmith = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-bao-ren")).get();
    const fisher = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-yu-lin")).get();
    if (!upgradedLi || !upgradedDu || !riverResource || !blacksmith || !fisher) {
      throw new Error("Existing world save did not receive the supplemental production content.");
    }
    const upgradedLiState = WorldNpcStateSchema.parse(JSON.parse(upgradedLi.payload) as unknown);
    const upgradedDuState = WorldNpcStateSchema.parse(JSON.parse(upgradedDu.payload) as unknown);
    expect(upgradedLiState.inventory["wild-herb"]).toBe(4);
    expect(upgradedDuState.inventory["river-fish"]).toBe(4);
    expect(upgradedDuState.inventory["river-tea"]).toBe(4);

    delete upgradedDuState.inventory["river-fish"];
    delete upgradedDuState.inventory["river-tea"];
    db.update(worldNpcs).set({ payload: JSON.stringify(upgradedDuState) })
      .where(eq(worldNpcs.id, upgradedDu.id)).run();
    getWorldSnapshot(db, now);
    const afterRestart = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-old-du")).get();
    if (!afterRestart) throw new Error("Old Du fixture disappeared after the save reload.");
    const afterRestartState = WorldNpcStateSchema.parse(JSON.parse(afterRestart.payload) as unknown);
    expect(afterRestartState.inventory["river-fish"]).toBeUndefined();
    expect(afterRestartState.inventory["river-tea"]).toBeUndefined();
  });

  it("runs NPC schedules without player actions and persists social memory", () => {
    const now = new Date("2026-12-28T00:00:00.000Z");
    getWorldSnapshot(getDatabase(), now);
    advanceWorldHours(7, getDatabase(), new Date(now.getTime() + 1));
    const snapshot = getWorldSnapshot(getDatabase(), new Date(now.getTime() + 1));

    expect(snapshot.world.clockHour).toBe(13);
    expect(snapshot.events.some((event) => event.eventType === "npc-travel")).toBe(true);
    expect(snapshot.events.some((event) => event.eventType === "social-interaction")).toBe(true);
    expect(snapshot.relationships.length).toBeGreaterThan(0);
    expect(snapshot.npcs.some((npc) => npc.memoryCount > 0)).toBe(true);
  });

  it("limits event knowledge to witnesses and explicit actors", () => {
    const before = getWorldSnapshot(getDatabase(), new Date("2026-12-28T00:00:00.000Z"));
    const oldDuBefore = before.npcs.find((npc) => npc.id === "npc-old-du")?.memoryCount ?? 0;
    recordObservedWorldEvent({
      worldId: WORLD_ID,
      locationId: "loc-bamboo-grove",
      eventType: "test-observation",
      title: "A distant bell",
      description: "A bell rang in the bamboo grove.",
      clockHour: before.world.clockHour,
    }, getDatabase());
    const after = getWorldSnapshot(getDatabase(), new Date("2026-12-28T00:00:00.000Z"));
    const oldDuAfter = after.npcs.find((npc) => npc.id === "npc-old-du")?.memoryCount ?? 0;
    expect(oldDuAfter).toBe(oldDuBefore);
  });

  it("caps offline progression and keeps the resulting world clock", () => {
    const start = new Date("2026-12-28T00:00:00.000Z");
    const initial = getWorldSnapshot(getDatabase(), start);
    const catchUp = catchUpWorld(getDatabase(), new Date(start.getTime() + 101 * 60 * 60 * 1000));
    const updated = getWorldSnapshot(getDatabase(), new Date(start.getTime() + 101 * 60 * 60 * 1000));

    expect(catchUp).toEqual({ hours: 72, skippedHours: 28 });
    expect(updated.world.clockHour).toBe(initial.world.clockHour + 72);
  });

  it("reloads the same clock and NPC state after closing the database connection", () => {
    const snapshot = getWorldSnapshot(getDatabase(), new Date("2026-12-28T00:00:00.000Z"));
    closeDatabase();
    const reloaded = getWorldSnapshot(getDatabase(), new Date("2026-12-28T00:00:00.000Z"));
    expect(reloaded.world.clockHour).toBe(snapshot.world.clockHour);
    expect(reloaded.npcs.map((npc) => [npc.id, npc.locationId, npc.activity]))
      .toEqual(snapshot.npcs.map((npc) => [npc.id, npc.locationId, npc.activity]));
  });
});
