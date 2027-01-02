import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { WORLD_ID } from "@/game/world/types";
import { closeDatabase, getDatabase } from "@/server/db";
import { worldEvents, worldEventsArchive, worldMemories, worlds } from "@/server/db/schema";
import { advanceWorldHours, ensureWorld, recordObservedWorldEvent } from "@/server/game/world";

let dataDirectory = "";

beforeAll(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-world-event-retention-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});

afterAll(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("world event and NPC memory retention", () => {
  it("archives stale events with their NPC memories during a daily world tick", () => {
    const db = getDatabase();
    const now = new Date("2026-12-28T00:00:00.000Z");
    ensureWorld(db, now);

    const oldEventId = recordObservedWorldEvent({
      worldId: WORLD_ID,
      locationId: "loc-bamboo-grove",
      eventType: "retention-old-event",
      title: "An old medicinal cache was found",
      description: "Li Xue found a cache before the current retention window.",
      clockHour: 10,
      actorNpcIds: ["npc-li-xue"],
      now,
    }, db);
    const recentEventId = recordObservedWorldEvent({
      worldId: WORLD_ID,
      locationId: "loc-bamboo-grove",
      eventType: "retention-recent-event",
      title: "A recent trail marker was placed",
      description: "A traveler marked a safe path through the grove.",
      clockHour: 24,
      actorNpcIds: ["npc-li-xue"],
      now,
    }, db);

    expect(db.select().from(worldMemories).where(eq(worldMemories.eventId, oldEventId)).all().length).toBeGreaterThan(0);
    expect(db.select().from(worldMemories).where(eq(worldMemories.eventId, recentEventId)).all().length).toBeGreaterThan(0);

    db.update(worlds).set({ clockHour: 743 }).where(eq(worlds.id, WORLD_ID)).run();
    advanceWorldHours(1, db, new Date(now.getTime() + 60 * 60 * 1000));

    expect(db.select().from(worldEvents).where(eq(worldEvents.id, oldEventId)).get()).toBeUndefined();
    expect(db.select().from(worldMemories).where(eq(worldMemories.eventId, oldEventId)).all()).toHaveLength(0);
    expect(db.select().from(worldEvents).where(eq(worldEvents.id, recentEventId)).get()).toBeDefined();
    expect(db.select().from(worldMemories).where(eq(worldMemories.eventId, recentEventId)).all().length).toBeGreaterThan(0);

    const archived = db.select().from(worldEventsArchive)
      .where(eq(worldEventsArchive.id, oldEventId)).get();
    expect(archived).toBeDefined();
    const archivedPayload = JSON.parse(archived?.payload ?? "{}") as {
      schemaVersion?: number;
      eventPayload?: string;
      npcMemories?: Array<{ id: string; npcId: string; eventId: string; knowledgeKind: string }>;
    };
    expect(archivedPayload.schemaVersion).toBe(1);
    expect(archivedPayload.eventPayload).toContain("npc-li-xue");
    expect(archivedPayload.npcMemories?.length).toBeGreaterThan(0);
    expect(archivedPayload.npcMemories?.every((memory) => memory.eventId === oldEventId)).toBe(true);
  });
});
