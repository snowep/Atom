import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { WORLD_ID } from "@/game/world/types";
import { appMetadata, worlds } from "@/server/db/schema";
import { closeDatabase, getDatabase } from "@/server/db";
import {
  acquireWorldSchedulerLock,
  releaseWorldSchedulerLock,
} from "@/server/game/world/scheduler-lock";
import { runWorldSchedulerTick } from "@/server/game/world-scheduler";
import { catchUpWorld } from "@/server/game/world";

let dataDirectory = "";

beforeAll(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-world-scheduler-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});

afterAll(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("world scheduler execution", () => {
  it("initializes the world during the startup tick and releases its lease", () => {
    const db = getDatabase();
    expect(db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get()).toBeUndefined();

    runWorldSchedulerTick(true);

    expect(db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get()).toBeDefined();
    expect(acquireWorldSchedulerLock("startup-test-probe", db)).toBe(true);
    releaseWorldSchedulerLock("startup-test-probe", db);
  });

  it("skips a tick without taking over another process's active lease", () => {
    const db = getDatabase();
    const before = db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
    if (!before) throw new Error("World fixture was not initialized.");

    const leaseTime = new Date();
    expect(acquireWorldSchedulerLock("external-scheduler-owner", db, leaseTime, 60_000)).toBe(true);

    runWorldSchedulerTick();

    const lock = db.select().from(appMetadata)
      .where(eq(appMetadata.key, "world_scheduler_lock")).get();
    const after = db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
    expect(lock?.value).toBe("external-scheduler-owner");
    expect(after?.clockHour).toBe(before.clockHour);

    releaseWorldSchedulerLock("external-scheduler-owner", db);
  });

  it("fences an expired scheduler owner before committing world simulation", () => {
    const db = getDatabase();
    const current = db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
    if (!current) throw new Error("World fixture was not initialized.");

    const leaseStartedAt = new Date();
    const ownerToken = "expired-simulation-owner";
    const originalClockHour = current.clockHour;
    db.update(worlds).set({ lastSimulatedAt: new Date(leaseStartedAt.getTime() - 2 * 60 * 60 * 1000) })
      .where(eq(worlds.id, WORLD_ID)).run();
    expect(acquireWorldSchedulerLock(ownerToken, db, leaseStartedAt, 1)).toBe(true);

    expect(() => catchUpWorld(db, new Date(leaseStartedAt.getTime() + 2), ownerToken))
      .toThrow(/lease expired or ownership was lost/);
    expect(db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get()?.clockHour).toBe(originalClockHour);
    releaseWorldSchedulerLock(ownerToken, db);
  });

  it("releases the lease acquired for a normal scheduled tick", () => {
    const db = getDatabase();
    runWorldSchedulerTick();

    expect(acquireWorldSchedulerLock("release-test-probe", db)).toBe(true);
    releaseWorldSchedulerLock("release-test-probe", db);
  });
});
