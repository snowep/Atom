import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { WorldNpcStateSchema } from "@/game/world/types";
import { closeDatabase, getDatabase } from "@/server/db";
import { worldNpcs } from "@/server/db/schema";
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
