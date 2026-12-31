import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { WORLD_ID } from "@/game/world/types";
import { closeDatabase, getDatabase } from "@/server/db";
import {
  advanceWorldHours,
  catchUpWorld,
  getWorldSnapshot,
  recordObservedWorldEvent,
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
