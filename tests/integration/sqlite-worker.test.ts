import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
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

type Journal = { entries: Array<{ when: number; tag: string }> };
let directory = "";
let databasePath = "";

beforeAll(() => {
  directory = mkdtempSync(join(tmpdir(), "atom-worker-test-"));
  databasePath = join(directory, "atom.db");
  const db = new Database(databasePath);
  const migrationDirectory = join(process.cwd(), "drizzle");
  const journal = JSON.parse(readFileSync(join(migrationDirectory, "meta", "_journal.json"), "utf8")) as Journal;
  for (const entry of journal.entries) {
    const migration = readFileSync(join(migrationDirectory, entry.tag + ".sql"), "utf8");
    for (const statement of migration.split("--> statement-breakpoint").map((part) => part.trim()).filter(Boolean)) {
      db.exec(statement);
    }
  }
  db.exec('CREATE TABLE "__drizzle_migrations" ("id" INTEGER PRIMARY KEY AUTOINCREMENT, "hash" TEXT NOT NULL, "created_at" numeric)');
  const insertMigration = db.prepare('INSERT INTO "__drizzle_migrations" ("hash", "created_at") VALUES (?, ?)');
  for (const entry of journal.entries) {
    const migration = readFileSync(join(migrationDirectory, entry.tag + ".sql"));
    insertMigration.run(createHash("sha256").update(migration).digest("hex"), entry.when);
  }

  db.prepare("INSERT INTO worlds (id, name, seed, clock_hour, last_simulated_at, payload, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run("world-1", "Test world", "seed", 2000, 1, "{}", 1, 1);
  db.prepare("INSERT INTO world_locations (id, world_id, name, category, region, description, payload, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .run("location-1", "world-1", "Test location", "town", "region", "Test", "{}", 1, 1);
  db.prepare("INSERT INTO world_npcs (id, world_id, name, profession, location_id, activity, next_action_at, payload, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .run("npc-1", "world-1", "Test NPC", "herbalist", "location-1", "working", 1, "{}", 1, 1);

  const insertEvent = db.prepare(
    "INSERT INTO world_events (id, world_id, location_id, event_type, title, description, clock_hour, payload, created_at) " +
    "VALUES (?, 'world-1', NULL, 'test', ?, 'test description', ?, '{}', 1)",
  );
  insertEvent.run("old-unreferenced", "Old event", 100);
  insertEvent.run("old-referenced", "Memory event", 90);
  insertEvent.run("recent", "Recent event", 1900);
  db.prepare("INSERT INTO world_memories (id, world_id, npc_id, event_id, knowledge_kind, source_npc_id, clock_hour, payload, created_at) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?)")
    .run("memory-1", "world-1", "npc-1", "old-referenced", "witnessed", 90, "{}", 1);
  db.close();
});

afterAll(() => {
  rmSync(directory, { recursive: true, force: true });
});

describe("SQLite worker thread", () => {
  it("validates a complete database without opening it on the application thread", async () => {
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
    await expect(validateDatabaseInWorker(targetPath)).resolves.toMatchObject({ valid: true });
  });

  it("compacts the database and verifies integrity after maintenance", async () => {
    const result = await compactDatabaseInWorker(databasePath);
    expect(result.valid).toBe(true);
    expect(result.beforeBytes).toBeGreaterThan(0);
    expect(result.afterBytes).toBeGreaterThan(0);
  });

  it("archives old world events together with their NPC memories", async () => {
    const result = await archiveWorldEventsInWorker(databasePath, 720);
    expect(result).toEqual({ archived: 2, cutoffClockHour: 1280 });
    const db = new Database(databasePath, { readonly: true });
    try {
      expect((db.prepare("SELECT id FROM world_events").all() as Array<{ id: string }>).map((row) => row.id))
        .toEqual(["recent"]);
      expect((db.prepare("SELECT id FROM world_memories").all() as Array<{ id: string }>)).toHaveLength(0);
      const archived = db.prepare("SELECT id, payload FROM world_events_archive ORDER BY id")
        .all() as Array<{ id: string; payload: string }>;
      expect(archived.map((row) => row.id)).toEqual(["old-referenced", "old-unreferenced"]);
      const referenced = JSON.parse(archived[0]?.payload ?? "{}") as {
        eventPayload?: string;
        npcMemories?: Array<{ id: string; npc_id: string; event_id: string; knowledge_kind: string }>;
      };
      expect(referenced.eventPayload).toBe("{}");
      expect(referenced.npcMemories).toHaveLength(1);
      expect(referenced.npcMemories?.[0]).toMatchObject({
        id: "memory-1",
        npc_id: "npc-1",
        event_id: "old-referenced",
        knowledge_kind: "witnessed",
      });
      const unreferenced = JSON.parse(archived[1]?.payload ?? "{}") as { npcMemories?: unknown[] };
      expect(unreferenced.npcMemories).toEqual([]);
    } finally {
      db.close();
    }
  });
});
