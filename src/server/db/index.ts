import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

type AtomDatabase = {
  client: InstanceType<typeof Database>;
  db: BetterSQLite3Database<typeof schema>;
  filePath: string;
};

type AtomGlobal = typeof globalThis & {
  __atomDatabase?: AtomDatabase;
  __atomDatabaseReplacement?: boolean;
};
type MigrationJournal = { entries: Array<{ when: number; tag: string }> };
const atomGlobal = globalThis as AtomGlobal;

export function resolveDataDirectory(): string {
  if (process.env.ATOM_DATA_DIR) return process.env.ATOM_DATA_DIR;
  if (process.env.LOCALAPPDATA) return join(process.env.LOCALAPPDATA, "Atom", "data");
  return join(homedir(), ".local", "share", "atom", "data");
}

export function resolveBackupDirectory(): string {
  if (process.env.ATOM_BACKUP_DIR) return process.env.ATOM_BACKUP_DIR;
  return join(dirname(resolveDataDirectory()), "backups");
}

export function getDatabasePath(): string {
  return join(resolveDataDirectory(), "atom.db");
}

/** Prevent new Drizzle connections while a validated save file replaces the database. */
export function beginDatabaseReplacement(): void {
  if (atomGlobal.__atomDatabaseReplacement) {
    throw new Error("A database replacement is already in progress.");
  }
  atomGlobal.__atomDatabaseReplacement = true;
  closeDatabase();
}

export function endDatabaseReplacement(): void {
  delete atomGlobal.__atomDatabaseReplacement;
}

/**
 * Make a standalone, integrity-checked SQLite snapshot before Drizzle applies
 * any migration that is newer than the latest recorded migration timestamp.
 * VACUUM INTO includes a consistent view of the database even when WAL mode is
 * enabled, so the backup does not depend on sidecar WAL files.
 */
function backupBeforePendingMigrations(
  client: InstanceType<typeof Database>,
  filePath: string,
  migrationsFolder: string,
  databaseExisted: boolean,
): string | null {
  if (!databaseExisted || statSync(filePath).size === 0) return null;

  const journalPath = join(migrationsFolder, "meta", "_journal.json");
  const journalValue: unknown = JSON.parse(readFileSync(journalPath, "utf8"));
  if (
    typeof journalValue !== "object" ||
    journalValue === null ||
    !("entries" in journalValue) ||
    !Array.isArray(journalValue.entries)
  ) {
    throw new Error("Drizzle migration journal is missing or invalid; refusing to migrate without a verifiable backup check.");
  }

  const entries = (journalValue as MigrationJournal).entries;
  if (entries.length === 0) return null;
  for (const entry of entries) {
    if (!Number.isFinite(entry.when) || typeof entry.tag !== "string" || entry.tag.length === 0) {
      throw new Error("Drizzle migration journal contains an invalid entry.");
    }
  }

  const latestMigrationTime = Math.max(...entries.map((entry) => entry.when));
  const migrationTable = client.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?",
  ).get("__drizzle_migrations") as { name: string } | undefined;

  let lastAppliedMigrationTime = 0;
  if (migrationTable) {
    const migrationState = client.prepare(
      'SELECT MAX("created_at") AS "lastAppliedAt" FROM "__drizzle_migrations"',
    ).get() as { lastAppliedAt: number | null };
    lastAppliedMigrationTime = Number(migrationState.lastAppliedAt ?? 0);
  }

  if (lastAppliedMigrationTime >= latestMigrationTime) return null;

  const backupDirectory = resolveBackupDirectory();
  mkdirSync(backupDirectory, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = join(
    backupDirectory,
    "atom-pre-migration-" + stamp + "-" + randomUUID().slice(0, 8) + ".db",
  );
  const escapedBackupPath = backupPath.replace(/'/g, "''");

  client.exec("VACUUM INTO '" + escapedBackupPath + "'");

  const backupClient = new Database(backupPath, { readonly: true, fileMustExist: true });
  try {
    const integrity = backupClient.pragma("quick_check") as Array<{ quick_check: string }>;
    if (integrity.length !== 1 || integrity[0].quick_check !== "ok") {
      throw new Error("Pre-migration database backup failed its SQLite integrity check.");
    }
  } finally {
    backupClient.close();
  }

  return backupPath;
}

export function getDatabase(): BetterSQLite3Database<typeof schema> {
  if (atomGlobal.__atomDatabaseReplacement) {
    throw new Error("The local database is temporarily unavailable while a save is being imported.");
  }
  if (atomGlobal.__atomDatabase) return atomGlobal.__atomDatabase.db;

  const dataDirectory = resolveDataDirectory();
  mkdirSync(dataDirectory, { recursive: true });

  const filePath = join(dataDirectory, "atom.db");
  const databaseExisted = existsSync(filePath) && statSync(filePath).size > 0;
  const client = new Database(filePath);
  client.pragma("journal_mode = WAL");
  client.pragma("foreign_keys = ON");
  client.pragma("busy_timeout = 5000");

  const db = drizzle(client, { schema });
  const migrationsFolder =
    process.env.ATOM_MIGRATIONS_DIR ?? join(process.cwd(), "drizzle");

  try {
    backupBeforePendingMigrations(
      client,
      filePath,
      migrationsFolder,
      databaseExisted,
    );
    migrate(db, { migrationsFolder });
    atomGlobal.__atomDatabase = { client, db, filePath };
    return db;
  } catch (error) {
    client.close();
    throw error;
  }
}

export function closeDatabase(): void {
  const connection = atomGlobal.__atomDatabase;
  if (!connection) return;
  connection.client.close();
  delete atomGlobal.__atomDatabase;
}
