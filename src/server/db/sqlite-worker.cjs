"use strict";

const { parentPort, workerData, threadId } = require("node:worker_threads");
const { existsSync, mkdirSync, statSync } = require("node:fs");
const { dirname } = require("node:path");
const Database = require("better-sqlite3");

function assertDatabaseFile(filePath) {
  if (typeof filePath !== "string" || filePath.length === 0 || !existsSync(filePath)) {
    throw new Error("SQLite database file does not exist.");
  }
}

function validateDatabase(filePath, requireAtomSchema = true) {
  assertDatabaseFile(filePath);
  const db = new Database(filePath, { readonly: true, fileMustExist: true, timeout: 5000 });
  try {
    const quickCheck = db.pragma("quick_check");
    if (!Array.isArray(quickCheck) || quickCheck.length !== 1 || quickCheck[0].quick_check !== "ok") {
      throw new Error("SQLite quick_check failed.");
    }
    const foreignKeyViolations = db.pragma("foreign_key_check");
    if (Array.isArray(foreignKeyViolations) && foreignKeyViolations.length > 0) {
      throw new Error("SQLite foreign_key_check found " + foreignKeyViolations.length + " violation(s).");
    }

    const tables = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((row) => row.name));
    if (requireAtomSchema) {
      for (const required of ["__drizzle_migrations", "characters", "dice_rolls", "worlds", "world_events"]) {
        if (!tables.has(required)) throw new Error("Save file is missing required Atom table: " + required + ".");
      }
    }
    return { valid: true, sizeInBytes: statSync(filePath).size, tables: tables.size, workerThreadId: threadId };
  } finally {
    db.close();
  }
}

function createBackup(databasePath, targetPath) {
  assertDatabaseFile(databasePath);
  if (typeof targetPath !== "string" || targetPath.length === 0 || existsSync(targetPath)) {
    throw new Error("Backup target must be a new file path.");
  }
  mkdirSync(dirname(targetPath), { recursive: true });
  const source = new Database(databasePath, { timeout: 5000 });
  try {
    source.pragma("busy_timeout = 5000");
    source.exec("VACUUM INTO '" + targetPath.replace(/'/g, "''") + "'");
  } finally {
    source.close();
  }
  const validation = validateDatabase(targetPath);
  return { ...validation, path: targetPath };
}

function archiveWorldEvents(databasePath, retentionHours) {
  assertDatabaseFile(databasePath);
  if (!Number.isSafeInteger(retentionHours) || retentionHours < 24 || retentionHours > 24 * 3650) {
    throw new RangeError("Event retention must be between 24 hours and 10 years.");
  }
  const db = new Database(databasePath, { timeout: 5000 });
  db.pragma("busy_timeout = 5000");
  try {
    const current = db.prepare("SELECT MAX(clock_hour) AS clockHour FROM worlds").get();
    const currentClockHour = Number(current && current.clockHour || 0);
    const cutoffClockHour = Math.max(0, currentClockHour - retentionHours);
    const archive = db.transaction(() => {
      const eligible = db.prepare(
        "SELECT COUNT(*) AS count FROM world_events AS event " +
        "WHERE event.clock_hour < ? AND NOT EXISTS (" +
        "SELECT 1 FROM world_memories AS memory WHERE memory.event_id = event.id)"
      ).get(cutoffClockHour);
      const count = Number(eligible.count || 0);
      if (count === 0) return { archived: 0, cutoffClockHour };

      db.prepare(
        "INSERT OR IGNORE INTO world_events_archive " +
        "(id, world_id, location_id, event_type, title, description, clock_hour, payload, created_at, archived_at) " +
        "SELECT event.id, event.world_id, event.location_id, event.event_type, event.title, event.description, " +
        "event.clock_hour, event.payload, event.created_at, ? " +
        "FROM world_events AS event WHERE event.clock_hour < ? AND NOT EXISTS (" +
        "SELECT 1 FROM world_memories AS memory WHERE memory.event_id = event.id)"
      ).run(Date.now(), cutoffClockHour);

      const deleted = db.prepare(
        "DELETE FROM world_events WHERE clock_hour < ? AND id IN " +
        "(SELECT id FROM world_events_archive)"
      ).run(cutoffClockHour);
      return { archived: Number(deleted.changes), cutoffClockHour };
    });
    return archive();
  } finally {
    db.close();
  }
}

function compactDatabase(databasePath) {
  assertDatabaseFile(databasePath);
  const beforeBytes = statSync(databasePath).size;
  const db = new Database(databasePath, { timeout: 10000 });
  db.pragma("busy_timeout = 10000");
  try {
    db.pragma("optimize");
    db.exec("VACUUM");
    db.pragma("optimize");
  } finally {
    db.close();
  }
  const validation = validateDatabase(databasePath);
  return {
    ...validation,
    beforeBytes,
    afterBytes: statSync(databasePath).size,
  };
}

try {
  const { task, databasePath } = workerData;
  let result;
  if (task === "validate") {
    result = validateDatabase(databasePath);
  } else if (task === "backup") {
    result = createBackup(databasePath, workerData.targetPath);
  } else if (task === "archive-world-events") {
    result = archiveWorldEvents(databasePath, workerData.retentionHours);
  } else if (task === "compact") {
    result = compactDatabase(databasePath);
  } else {
    throw new Error("Unsupported SQLite worker task.");
  }
  parentPort.postMessage({ ok: true, result });
} catch (error) {
  parentPort.postMessage({
    ok: false,
    error: error instanceof Error ? error.message : String(error),
  });
} finally {
  parentPort.close();
}
