import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrateDatabaseInWorker } from "@/server/db/worker";

let directory = "";
let databasePath = "";

beforeAll(() => {
  directory = mkdtempSync(join(tmpdir(), "atom-save-migration-test-"));
  databasePath = join(directory, "older-save.sqlite");
});

afterAll(() => {
  rmSync(directory, { recursive: true, force: true });
});

describe("older Atom save migration", () => {
  it("upgrades a valid earlier migration prefix to the current schema", async () => {
    const firstMigration = readFileSync(join(process.cwd(), "drizzle", "0000_init.sql"), "utf8");
    const firstHash = createHash("sha256").update(readFileSync(join(process.cwd(), "drizzle", "0000_init.sql"))).digest("hex");
    const db = new Database(databasePath);
    try {
      db.exec('CREATE TABLE "__drizzle_migrations" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "hash" text NOT NULL, "created_at" numeric);');
      for (const statement of firstMigration.split("--> statement-breakpoint").map((part) => part.trim()).filter(Boolean)) {
        db.exec(statement);
      }
      db.prepare('INSERT INTO "__drizzle_migrations" ("hash", "created_at") VALUES (?, ?)').run(firstHash, 1798329600000);
    } finally {
      db.close();
    }

    const result = await migrateDatabaseInWorker(databasePath);
    expect(result.valid).toBe(true);
    const migrated = new Database(databasePath, { readonly: true });
    try {
      const applied = migrated.prepare('SELECT COUNT(*) AS count FROM "__drizzle_migrations"').get() as { count: number };
      expect(applied.count).toBeGreaterThan(1);
      expect(migrated.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'character_encounters'").get()).toBeDefined();
    } finally {
      migrated.close();
    }
  });
});
