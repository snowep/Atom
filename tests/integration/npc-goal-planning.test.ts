import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { WORLD_ID, WorldNpcStateSchema } from "@/game/world/types";
import { closeDatabase, getDatabase } from "@/server/db";
import { worldNpcs, worldResources, worlds } from "@/server/db/schema";
import { advanceWorldHours, getWorldSnapshot } from "@/server/game/world";

let dataDirectory = "";

beforeAll(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-npc-goal-plan-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});

afterAll(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("bounded multi-step NPC goal planning", () => {
  it("stops gathering after completing its bounded resource goal", () => {
    const db = getDatabase();
    const now = new Date("2026-12-28T00:04:00.000Z");
    getWorldSnapshot(db, now);

    const npc = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-li-xue")).get();
    if (!npc) throw new Error("Li Xue fixture was not seeded.");
    const state = WorldNpcStateSchema.parse(JSON.parse(npc.payload) as unknown);
    state.personality = { ...state.personality, diligence: 100, ambition: 0, sociability: 0 };
    state.needs = { fatigue: 0, hunger: 0, qi: 100, wealth: 100 };
    state.goal = {
      kind: "gather",
      description: "Gather a finite supply of medicinal herbs",
      targetLocationId: "loc-bamboo-grove",
      progress: 2,
    };
    state.schedule = [];

    const resource = db.select().from(worldResources)
      .where(eq(worldResources.id, "resource-grove-wild-herb")).get();
    if (!resource) throw new Error("Grove herb resource fixture was not seeded.");

    db.update(worldNpcs).set({
      locationId: "loc-bamboo-grove",
      payload: JSON.stringify(state),
      updatedAt: now,
    }).where(eq(worldNpcs.id, npc.id)).run();
    db.update(worldResources).set({ quantity: 10, updatedAt: now })
      .where(eq(worldResources.id, resource.id)).run();
    // Keep wild herb as the only available grove resource for deterministic selection.
    db.update(worldResources).set({ quantity: 0, updatedAt: now })
      .where(eq(worldResources.id, "resource-grove-spirit-bamboo")).run();

    advanceWorldHours(1, db, new Date(now.getTime() + 60_000));
    const afterCompletion = db.select().from(worldNpcs).where(eq(worldNpcs.id, npc.id)).get();
    const resourceAfterCompletion = db.select().from(worldResources)
      .where(eq(worldResources.id, resource.id)).get();
    if (!afterCompletion || !resourceAfterCompletion) throw new Error("NPC or resource state was lost.");
    const completedState = WorldNpcStateSchema.parse(JSON.parse(afterCompletion.payload) as unknown);

    expect(completedState.goal.progress).toBe(3);
    expect(completedState.goal.targetLocationId).toBeNull();
    expect(resourceAfterCompletion.quantity).toBe(9);

    advanceWorldHours(1, db, new Date(now.getTime() + 120_000));
    const afterNextTick = db.select().from(worldNpcs).where(eq(worldNpcs.id, npc.id)).get();
    const resourceAfterNextTick = db.select().from(worldResources)
      .where(eq(worldResources.id, resource.id)).get();
    if (!afterNextTick || !resourceAfterNextTick) throw new Error("NPC or resource state was lost on the next tick.");
    const nextState = WorldNpcStateSchema.parse(JSON.parse(afterNextTick.payload) as unknown);

    expect(nextState.goal.progress).toBe(3);
    expect(resourceAfterNextTick.quantity).toBe(9);
  });

  it("completes a scheduled multi-hop journey after its departure hour", () => {
    const db = getDatabase();
    const now = new Date("2026-12-28T00:12:00.000Z");
    getWorldSnapshot(db, now);

    const world = db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
    const npc = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-li-xue")).get();
    if (!world || !npc) throw new Error("Scheduled journey fixtures were not seeded.");

    const departureHour = (world.clockHour + 1) % 24;
    const state = WorldNpcStateSchema.parse(JSON.parse(npc.payload) as unknown);
    state.schedule = [{ hour: departureHour, action: "travel", locationId: "loc-kaifeng" }];
    state.scheduledDestinationId = null;
    state.goal = {
      kind: "gather",
      description: "Collect herbs without losing the authored return journey",
      targetLocationId: "loc-bamboo-grove",
      progress: 0,
    };

    db.update(worldNpcs).set({
      locationId: "loc-azure-peak",
      payload: JSON.stringify(state),
      updatedAt: now,
    }).where(eq(worldNpcs.id, npc.id)).run();

    advanceWorldHours(1, db, new Date(now.getTime() + 60_000));
    const firstHop = db.select().from(worldNpcs).where(eq(worldNpcs.id, npc.id)).get();
    if (!firstHop) throw new Error("NPC was lost after the scheduled departure.");
    const firstState = WorldNpcStateSchema.parse(JSON.parse(firstHop.payload) as unknown);
    expect(firstHop.locationId).toBe("loc-market-road");
    expect(firstState.scheduledDestinationId).toBe("loc-kaifeng");

    advanceWorldHours(1, db, new Date(now.getTime() + 120_000));
    const secondHop = db.select().from(worldNpcs).where(eq(worldNpcs.id, npc.id)).get();
    if (!secondHop) throw new Error("NPC was lost during the scheduled journey.");
    const secondState = WorldNpcStateSchema.parse(JSON.parse(secondHop.payload) as unknown);
    expect(secondHop.locationId).not.toBe("loc-kaifeng");
    expect(secondState.scheduledDestinationId).toBe("loc-kaifeng");

    advanceWorldHours(1, db, new Date(now.getTime() + 180_000));
    const arrival = db.select().from(worldNpcs).where(eq(worldNpcs.id, npc.id)).get();
    if (!arrival) throw new Error("NPC was lost on arrival at the scheduled destination.");
    const arrivalState = WorldNpcStateSchema.parse(JSON.parse(arrival.payload) as unknown);
    expect(arrival.locationId).toBe("loc-kaifeng");
    expect(arrivalState.scheduledDestinationId).toBeNull();
    expect(arrivalState.goal.kind).toBe("gather");
    expect(arrivalState.goal.targetLocationId).toBe("loc-bamboo-grove");
  });

  it("travels through intermediate locations and performs the goal action on arrival", () => {
    const db = getDatabase();
    const now = new Date("2026-12-28T00:00:00.000Z");
    getWorldSnapshot(db, now);

    const npc = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-li-xue")).get();
    if (!npc) throw new Error("Li Xue fixture was not seeded.");
    const state = WorldNpcStateSchema.parse(JSON.parse(npc.payload) as unknown);
    state.personality = { ...state.personality, ambition: 100, diligence: 100, sociability: 0 };
    state.needs = { fatigue: 0, hunger: 0, qi: 100, wealth: 100 };
    state.skills = { profession: 10, martial: 0 };
    state.goal = {
      kind: "train",
      description: "Train at Azure Peak",
      targetLocationId: "loc-azure-peak",
      progress: 0,
    };
    state.schedule = [];

    db.update(worldNpcs).set({
      locationId: "loc-kaifeng",
      payload: JSON.stringify(state),
      updatedAt: now,
    }).where(eq(worldNpcs.id, npc.id)).run();

    advanceWorldHours(1, db, new Date(now.getTime() + 60_000));
    const firstHop = db.select().from(worldNpcs).where(eq(worldNpcs.id, npc.id)).get();
    expect(firstHop?.locationId).toBe("loc-bamboo-grove");

    advanceWorldHours(1, db, new Date(now.getTime() + 120_000));
    const secondHop = db.select().from(worldNpcs).where(eq(worldNpcs.id, npc.id)).get();
    expect(secondHop?.locationId).toBe("loc-azure-peak");

    advanceWorldHours(1, db, new Date(now.getTime() + 180_000));
    const arrived = db.select().from(worldNpcs).where(eq(worldNpcs.id, npc.id)).get();
    if (!arrived) throw new Error("NPC state was lost after the goal plan.");
    const finalState = WorldNpcStateSchema.parse(JSON.parse(arrived.payload) as unknown);

    expect(arrived.locationId).toBe("loc-azure-peak");
    expect(finalState.skills.martial).toBe(1);
    expect(finalState.goal.progress).toBe(1);
  });
});
