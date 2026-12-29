import Database from "better-sqlite3";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { validateDatabaseInWorker } from "@/server/db/worker";

type Journal = { entries: Array<{ when: number; tag: string }> };
let directory: string | null = null;

async function createCandidate(omitColumn = false): Promise<string> {
  directory = await mkdtemp(join(tmpdir(), "atom-save-validation-"));
  const filePath = join(directory, "candidate.sqlite");
  const db = new Database(filePath);
  const journal = JSON.parse(readFileSync(join(process.cwd(), "drizzle/meta/_journal.json"), "utf8")) as Journal;
  for (const entry of journal.entries) {
    const migration = await readFile(join(process.cwd(), "drizzle", entry.tag + ".sql"), "utf8");
    for (const statement of migration.split("--> statement-breakpoint").map((part) => part.trim()).filter(Boolean)) {
      db.exec(statement);
    }
  }
  db.exec('CREATE TABLE "__drizzle_migrations" ("id" INTEGER PRIMARY KEY AUTOINCREMENT, "hash" TEXT NOT NULL, "created_at" numeric)');
  const insert = db.prepare('INSERT INTO "__drizzle_migrations" ("hash", "created_at") VALUES (?, ?)');
  for (const entry of journal.entries) {
    const migration = await readFile(join(process.cwd(), "drizzle", entry.tag + ".sql"));
    insert.run(createHash("sha256").update(migration).digest("hex"), entry.when);
  }
  if (omitColumn) db.exec('ALTER TABLE "world_events" RENAME COLUMN "created_at" TO "created_at_missing"');
  db.close();
  return filePath;
}

afterEach(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
  directory = null;
});

describe("SQLite save validation", () => {
  it("accepts the complete current Atom schema and migration history", async () => {
    const filePath = await createCandidate();
    await expect(validateDatabaseInWorker(filePath)).resolves.toMatchObject({ valid: true });
  });
  it("rejects a missing required column even when migration hashes are current", async () => {
    const filePath = await createCandidate(true);
    await expect(validateDatabaseInWorker(filePath)).rejects.toThrow(/world_events\.created_at is missing/);
  });
  it("rejects incomplete migration history", async () => {
    const filePath = await createCandidate();
    const db = new Database(filePath);
    db.prepare('DELETE FROM "__drizzle_migrations" WHERE "id" = (SELECT MAX("id") FROM "__drizzle_migrations")').run();
    db.close();
    await expect(validateDatabaseInWorker(filePath)).rejects.toThrow(/migration history/);
  });
  it("rejects unknown future migration records", async () => {
    const filePath = await createCandidate();
    const db = new Database(filePath);
    db.prepare('INSERT INTO "__drizzle_migrations" ("hash", "created_at") VALUES (?, ?)').run("future", 9_999_999_999_999);
    db.close();
    await expect(validateDatabaseInWorker(filePath)).rejects.toThrow(/migration history/);
  });
  it("rejects extra tables even when the migration history is unchanged", async () => {
    const filePath = await createCandidate();
    const db = new Database(filePath);
    db.exec('CREATE TABLE "unexpected_extension" ("id" TEXT PRIMARY KEY)');
    db.close();
    await expect(validateDatabaseInWorker(filePath)).rejects.toThrow(/schema does not match/);
  });
});
