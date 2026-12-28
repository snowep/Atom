import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { threadId } from "node:worker_threads";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  archiveWorldEventsInWorker,
  createDatabaseBackupInWorker,
  compactDatabaseInWorker,
  validateDatabaseInWorker,
} from "../../src/server/db/worker";

let directory = "";
let databasePath = "";

beforeAll(() => {
  directory = mkdtempSync(join(tmpdir(), "atom-worker-test-"));
  databasePath = join(directory, "atom.db");
  const db = new Database(databasePath);
  db.exec(`
    CREATE TABLE "__drizzle_migrations" ("id" INTEGER PRIMARY KEY, "hash" TEXT, "created_at" INTEGER);
    CREATE TABLE "characters" ("id" TEXT PRIMARY KEY);
    CREATE TABLE "dice_rolls" ("id" TEXT PRIMARY KEY);
    CREATE TABLE "worlds" ("id" TEXT PRIMARY KEY, "clock_hour" INTEGER NOT NULL);
    CREATE TABLE "world_events" (
      "id" TEXT PRIMARY KEY, "world_id" TEXT NOT NULL, "location_id" TEXT,
      "event_type" TEXT NOT NULL, "title" TEXT NOT NULL, "description" TEXT NOT NULL,
      "clock_hour" INTEGER NOT NULL, "payload" TEXT NOT NULL, "created_at" INTEGER NOT NULL
    );
    CREATE TABLE "world_memories" (
      "id" TEXT PRIMARY KEY, "event_id" TEXT NOT NULL REFERENCES "world_events"("id")
    );
    CREATE TABLE "world_events_archive" (
      "id" TEXT PRIMARY KEY, "world_id" TEXT NOT NULL, "location_id" TEXT,
      "event_type" TEXT NOT NULL, "title" TEXT NOT NULL, "description" TEXT NOT NULL,
      "clock_hour" INTEGER NOT NULL, "payload" TEXT NOT NULL, "created_at" INTEGER NOT NULL,
      "archived_at" INTEGER NOT NULL
    );
    CREATE INDEX "world_events_archive_world_clock_idx"
      ON "world_events_archive" ("world_id", "clock_hour");
  `);
  db.prepare("INSERT INTO worlds (id, clock_hour) VALUES (?, ?)").run("world-1", 2000);
  const insertEvent = db.prepare(
    "INSERT INTO world_events (id, world_id, location_id, event_type, title, description, clock_hour, payload, created_at) " +
    "VALUES (?, 'world-1', NULL, 'test', ?, 'test description', ?, '{}', 1)",
  );
  insertEvent.run("old-unreferenced", "Old event", 100);
  insertEvent.run("old-referenced", "Memory event", 90);
  insertEvent.run("recent", "Recent event", 1900);
  db.prepare("INSERT INTO world_memories (id, event_id) VALUES (?, ?)").run("memory-1", "old-referenced");
  db.close();
});

afterAll(() => {
  rmSync(directory, { recursive: true, force: true });
});

describe("SQLite worker thread", () => {
  it("validates a database without opening it on the application thread", async () => {
    const result = await validateDatabaseInWorker(databasePath);
    expect(result.valid).toBe(true);
    expect(result.workerThreadId).not.toBe(threadId);
    expect(result.tables).toBeGreaterThanOrEqual(6);
    expect(result.sizeInBytes).toBeGreaterThan(0);
  });

  it("creates and verifies a consistent SQLite backup in the worker", async () => {
    const targetPath = join(directory, "backups", "atom-export.db");
    const result = await createDatabaseBackupInWorker(databasePath, targetPath);
    expect(result.valid).toBe(true);
    expect(result.path).toBe(targetPath);
    expect(await validateDatabaseInWorker(targetPath)).toMatchObject({ valid: true });
  });

  it("compacts the database and verifies integrity after maintenance", async () => {
    const result = await compactDatabaseInWorker(databasePath);
    expect(result.valid).toBe(true);
    expect(result.beforeBytes).toBeGreaterThan(0);
    expect(result.afterBytes).toBeGreaterThan(0);
  });

  it("archives old unreferenced world events but preserves events with NPC memories", async () => {
    const result = await archiveWorldEventsInWorker(databasePath, 720);
    expect(result).toEqual({ archived: 1, cutoffClockHour: 1280 });

    const db = new Database(databasePath, { readonly: true });
    try {
      expect((db.prepare("SELECT id FROM world_events").all() as Array<{ id: string }>).map((row) => row.id).sort())
        .toEqual(["old-referenced", "recent"]);
      expect((db.prepare("SELECT id FROM world_events_archive").all() as Array<{ id: string }>).map((row) => row.id))
        .toEqual(["old-unreferenced"]);
    } finally {
      db.close();
    }
  });
});
