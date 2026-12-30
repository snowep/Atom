import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Worker } from "node:worker_threads";

export type SqliteValidationResult = { valid: true; sizeInBytes: number; tables: number; workerThreadId: number };
export type SqliteArchiveResult = { archived: number; cutoffClockHour: number };
export type SqliteCompactionResult = SqliteValidationResult & { beforeBytes: number; afterBytes: number };
type SqliteWorkerResult = SqliteValidationResult | (SqliteValidationResult & { path: string }) | SqliteArchiveResult | SqliteCompactionResult;
type MigrationJournal = { entries: Array<{ when: number; tag: string }> };
type ExpectedMigration = { when: number; tag: string; hash: string };
type SqliteWorkerTaskInput =
  | { task: "validate"; databasePath: string }
  | { task: "backup"; databasePath: string; targetPath: string }
  | { task: "archive-world-events"; databasePath: string; retentionHours: number }
  | { task: "compact"; databasePath: string }
  | { task: "migrate"; databasePath: string };
type SqliteWorkerTask = SqliteWorkerTaskInput & { expectedMigrationHistory: ExpectedMigration[] };
type SqliteWorkerMessage = { ok: true; result: SqliteWorkerResult } | { ok: false; error: string };

function getExpectedMigrationHistory(): ExpectedMigration[] {
  const migrationDirectory = process.env.ATOM_MIGRATIONS_DIR ?? join(process.cwd(), "drizzle");
  const journal = JSON.parse(readFileSync(join(migrationDirectory, "meta", "_journal.json"), "utf8")) as MigrationJournal;
  if (!Array.isArray(journal.entries) || journal.entries.length === 0) {
    throw new Error("Atom migration journal is empty or invalid.");
  }
  const history = journal.entries.map((entry) => {
    if (!Number.isSafeInteger(entry.when) || typeof entry.tag !== "string" || !/^[a-z0-9_]+$/.test(entry.tag)) {
      throw new Error("Atom migration journal contains an invalid entry.");
    }
    const migrationSql = readFileSync(join(migrationDirectory, entry.tag + ".sql"));
    return { when: entry.when, tag: entry.tag, hash: createHash("sha256").update(migrationSql).digest("hex") };
  }).sort((a, b) => a.when - b.when);
  if (new Set(history.map((entry) => entry.when)).size !== history.length) {
    throw new Error("Atom migration journal contains duplicate timestamps.");
  }
  return history;
}

export function runSqliteWorker<T extends SqliteWorkerResult>(task: SqliteWorkerTaskInput): Promise<T> {
  const workerPath = join(process.cwd(), "src", "server", "db", "sqlite-worker.cjs");
  if (!existsSync(workerPath)) return Promise.reject(new Error("Atom SQLite worker bundle is missing: " + workerPath));
  const workerTask: SqliteWorkerTask = { ...task, expectedMigrationHistory: getExpectedMigrationHistory() };
  return new Promise<T>((resolve, reject) => {
    const worker = new Worker(workerPath, { workerData: workerTask });
    let settled = false;
    worker.once("message", (message: SqliteWorkerMessage) => {
      settled = true;
      if (message.ok) resolve(message.result as T);
      else reject(new Error(message.error));
    });
    worker.once("error", (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    });
    worker.once("exit", (code) => {
      if (settled) return;
      settled = true;
      reject(new Error("Atom SQLite worker exited before returning a result (code " + code + ")."));
    });
  });
}

export function migrateDatabaseInWorker(databasePath: string): Promise<SqliteValidationResult> {
  return runSqliteWorker<SqliteValidationResult>({ task: "migrate", databasePath });
}
export function validateDatabaseInWorker(databasePath: string): Promise<SqliteValidationResult> {
  return runSqliteWorker<SqliteValidationResult>({ task: "validate", databasePath });
}
export function createDatabaseBackupInWorker(databasePath: string, targetPath: string): Promise<SqliteValidationResult & { path: string }> {
  return runSqliteWorker<SqliteValidationResult & { path: string }>({ task: "backup", databasePath, targetPath });
}
export function archiveWorldEventsInWorker(databasePath: string, retentionHours = 24 * 30): Promise<SqliteArchiveResult> {
  return runSqliteWorker<SqliteArchiveResult>({ task: "archive-world-events", databasePath, retentionHours });
}
export function compactDatabaseInWorker(databasePath: string): Promise<SqliteCompactionResult> {
  return runSqliteWorker<SqliteCompactionResult>({ task: "compact", databasePath });
}
