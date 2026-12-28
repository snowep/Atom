import { existsSync } from "node:fs";
import { join } from "node:path";
import { Worker } from "node:worker_threads";

export type SqliteValidationResult = { valid: true; sizeInBytes: number; tables: number; workerThreadId: number };
export type SqliteArchiveResult = { archived: number; cutoffClockHour: number };
export type SqliteCompactionResult = SqliteValidationResult & { beforeBytes: number; afterBytes: number };
type SqliteWorkerResult = SqliteValidationResult | (SqliteValidationResult & { path: string }) | SqliteArchiveResult | SqliteCompactionResult;

type SqliteWorkerTask =
  | { task: "validate"; databasePath: string }
  | { task: "backup"; databasePath: string; targetPath: string }
  | { task: "archive-world-events"; databasePath: string; retentionHours: number }
  | { task: "compact"; databasePath: string };

type SqliteWorkerMessage =
  | { ok: true; result: SqliteWorkerResult }
  | { ok: false; error: string };

/**
 * Runs long-duration SQLite maintenance in a dedicated Node worker thread.
 * The existing synchronous Drizzle query API remains on the main thread.
 */
export function runSqliteWorker<T extends SqliteWorkerResult>(task: SqliteWorkerTask): Promise<T> {
  const workerPath = join(process.cwd(), "src", "server", "db", "sqlite-worker.cjs");
  if (!existsSync(workerPath)) {
    return Promise.reject(new Error("Atom SQLite worker bundle is missing: " + workerPath));
  }

  return new Promise<T>((resolve, reject) => {
    const worker = new Worker(workerPath, { workerData: task });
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

export function validateDatabaseInWorker(databasePath: string): Promise<SqliteValidationResult> {
  return runSqliteWorker<SqliteValidationResult>({ task: "validate", databasePath });
}

export function createDatabaseBackupInWorker(
  databasePath: string,
  targetPath: string,
): Promise<SqliteValidationResult & { path: string }> {
  return runSqliteWorker<SqliteValidationResult & { path: string }>({ task: "backup", databasePath, targetPath });
}

export function archiveWorldEventsInWorker(
  databasePath: string,
  retentionHours = 24 * 30,
): Promise<SqliteArchiveResult> {
  return runSqliteWorker<SqliteArchiveResult>({ task: "archive-world-events", databasePath, retentionHours });
}

export function compactDatabaseInWorker(databasePath: string): Promise<SqliteCompactionResult> {
  return runSqliteWorker<SqliteCompactionResult>({ task: "compact", databasePath });
}
