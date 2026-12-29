import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDatabase, getDatabase } from "@/server/db";
import {
  acquireWorldSchedulerLock,
  releaseWorldSchedulerLock,
} from "@/server/game/world/scheduler-lock";

let dataDirectory = "";
beforeAll(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-scheduler-lock-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});
afterAll(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("persistent world scheduler lock", () => {
  it("allows one owner and blocks a competing process until release", () => {
    const db = getDatabase();
    const now = new Date("2026-12-28T00:00:00.000Z");
    expect(acquireWorldSchedulerLock("owner-a", db, now, 60_000)).toBe(true);
    expect(acquireWorldSchedulerLock("owner-b", db, now, 60_000)).toBe(false);
    releaseWorldSchedulerLock("owner-a", db);
    expect(acquireWorldSchedulerLock("owner-b", db, now, 60_000)).toBe(true);
    releaseWorldSchedulerLock("owner-b", db);
  });

  it("allows takeover after a crashed owner's lease expires", () => {
    const db = getDatabase();
    const start = new Date("2026-12-28T00:00:00.000Z");
    expect(acquireWorldSchedulerLock("abandoned-owner", db, start, 1_000)).toBe(true);
    expect(acquireWorldSchedulerLock(
      "replacement-owner",
      db,
      new Date(start.getTime() + 1_001),
      1_000,
    )).toBe(true);
    releaseWorldSchedulerLock("replacement-owner", db);
  });

  it("does not allow a former owner to release a replacement lease", () => {
    const db = getDatabase();
    const start = new Date("2026-12-28T00:00:00.000Z");
    expect(acquireWorldSchedulerLock("old-owner", db, start, 1_000)).toBe(true);
    expect(acquireWorldSchedulerLock(
      "new-owner",
      db,
      new Date(start.getTime() + 1_001),
      60_000,
    )).toBe(true);
    releaseWorldSchedulerLock("old-owner", db);
    expect(acquireWorldSchedulerLock(
      "third-owner",
      db,
      new Date(start.getTime() + 1_002),
      60_000,
    )).toBe(false);
    releaseWorldSchedulerLock("new-owner", db);
  });

  it("rejects invalid owner tokens and lease durations", () => {
    const db = getDatabase();
    expect(() => acquireWorldSchedulerLock("", db)).toThrow(RangeError);
    expect(() => acquireWorldSchedulerLock("owner", db, new Date(), 0)).toThrow(RangeError);
  });
});
