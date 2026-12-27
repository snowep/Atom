import { mkdtempSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDatabase, getDatabase } from "../../src/server/db";

const originalDataDirectory = process.env.ATOM_DATA_DIR;
const originalBackupDirectory = process.env.ATOM_BACKUP_DIR;
const originalMigrationsDirectory = process.env.ATOM_MIGRATIONS_DIR;
let testRoot = "";
let dataDirectory = "";
let backupDirectory = "";
let migrationsDirectory = "";

function writeJournal(entries: Array<{ idx: number; when: number; tag: string }>): void {
  writeFileSync(
    join(migrationsDirectory, "meta", "_journal.json"),
    JSON.stringify({ version: "7", dialect: "sqlite", entries: entries.map((entry) => ({
      ...entry,
      version: "6",
      breakpoints: true,
    })) }, null, 2),
  );
}

beforeAll(() => {
  testRoot = mkdtempSync(join(tmpdir(), "atom-migration-backup-test-"));
  dataDirectory = join(testRoot, "data");
  backupDirectory = join(testRoot, "backups");
  migrationsDirectory = join(testRoot, "migrations");
  mkdirSync(join(migrationsDirectory, "meta"), { recursive: true });
  process.env.ATOM_DATA_DIR = dataDirectory;
  process.env.ATOM_BACKUP_DIR = backupDirectory;
  process.env.ATOM_MIGRATIONS_DIR = migrationsDirectory;

  writeJournal([{ idx: 0, when: 1_000, tag: "0000_initial" }]);
  writeFileSync(
    join(migrationsDirectory, "0000_initial.sql"),
    "CREATE TABLE migration_backup_probe (id TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);",
  );
});

afterAll(() => {
  closeDatabase();
  if (originalDataDirectory === undefined) delete process.env.ATOM_DATA_DIR;
  else process.env.ATOM_DATA_DIR = originalDataDirectory;
  if (originalBackupDirectory === undefined) delete process.env.ATOM_BACKUP_DIR;
  else process.env.ATOM_BACKUP_DIR = originalBackupDirectory;
  if (originalMigrationsDirectory === undefined) delete process.env.ATOM_MIGRATIONS_DIR;
  else process.env.ATOM_MIGRATIONS_DIR = originalMigrationsDirectory;
  rmSync(testRoot, { recursive: true, force: true });
});

describe("pre-migration SQLite backups", () => {
  it("creates an integrity-checked save snapshot before applying a pending migration", () => {
    const firstDatabase = getDatabase();
    const seed = new Database(join(dataDirectory, "atom.db"));
    seed.prepare("INSERT INTO migration_backup_probe (id, value) VALUES (?, ?)").run("save-1", "player-progress-before-upgrade");
    seed.close();
    closeDatabase();

    writeFileSync(
      join(migrationsDirectory, "0001_add_marker.sql"),
      "ALTER TABLE migration_backup_probe ADD COLUMN upgraded_at TEXT;",
    );
    writeJournal([
      { idx: 0, when: 1_000, tag: "0000_initial" },
      { idx: 1, when: 2_000, tag: "0001_add_marker" },
    ]);

    const migratedDatabase = getDatabase();
    const liveDatabase = new Database(join(dataDirectory, "atom.db"), { readonly: true });
    try {
      const liveRow = liveDatabase.prepare(
        "SELECT id, value, upgraded_at FROM migration_backup_probe WHERE id = ?",
      ).get("save-1") as { id: string; value: string; upgraded_at: string | null } | undefined;
      expect(liveRow).toEqual({
        id: "save-1",
        value: "player-progress-before-upgrade",
        upgraded_at: null,
      });
    } finally {
      liveDatabase.close();
    }

    const backupFiles = readdirSync(backupDirectory).filter((file) => file.endsWith(".db"));
    expect(backupFiles).toHaveLength(1);

    const backupDatabase = new Database(join(backupDirectory, backupFiles[0]), {
      readonly: true,
      fileMustExist: true,
    });
    try {
      const backupRow = backupDatabase.prepare(
        "SELECT id, value FROM migration_backup_probe WHERE id = ?",
      ).get("save-1") as { id: string; value: string } | undefined;
      expect(backupRow).toEqual({
        id: "save-1",
        value: "player-progress-before-upgrade",
      });
      const backupColumns = backupDatabase.pragma("table_info(migration_backup_probe)") as Array<{ name: string }>;
      expect(backupColumns.some((column) => column.name === "upgraded_at")).toBe(false);
      const integrity = backupDatabase.pragma("quick_check") as Array<{ quick_check: string }>;
      expect(integrity).toEqual([{ quick_check: "ok" }]);
    } finally {
      backupDatabase.close();
    }

    closeDatabase();
    getDatabase();
    expect(readdirSync(backupDirectory).filter((file) => file.endsWith(".db"))).toHaveLength(1);
    closeDatabase();
    void firstDatabase;
    void migratedDatabase;
  });
});
