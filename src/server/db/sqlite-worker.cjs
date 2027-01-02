"use strict";

const { parentPort, workerData, threadId } = require("node:worker_threads");
const { existsSync, mkdirSync, readFileSync, statSync } = require("node:fs");
const { dirname, join } = require("node:path");
const Database = require("better-sqlite3");

function assertDatabaseFile(filePath) {
  if (typeof filePath !== "string" || filePath.length === 0 || !existsSync(filePath)) throw new Error("SQLite database file does not exist.");
}

function normalizeSchemaSql(value) {
  return String(value || "").replace(/["`]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
}

function assertSchemaMatchesMigrations(database, expectedMigrationHistory) {
  if (!Array.isArray(expectedMigrationHistory) || expectedMigrationHistory.length === 0) {
    throw new Error("Expected Atom migration history was not provided.");
  }
  const migrationDirectory = process.env.ATOM_MIGRATIONS_DIR ?? join(process.cwd(), "drizzle");
  const expectedDb = new Database(":memory:");
  try {
    for (const migration of [...expectedMigrationHistory].sort((a, b) => a.when - b.when)) {
      const sql = readFileSync(join(migrationDirectory, migration.tag + ".sql"), "utf8");
      for (const statement of sql.split("--> statement-breakpoint").map((part) => part.trim()).filter(Boolean)) {
        expectedDb.exec(statement);
      }
    }

    const selectObjects = (db) => db.prepare(
      "SELECT type, name, sql FROM sqlite_master WHERE type IN ('table', 'index', 'trigger') " +
      "AND name NOT LIKE 'sqlite_%' AND name != '__drizzle_migrations' ORDER BY type, name"
    ).all().map((row) => ({ type: row.type, name: row.name, sql: normalizeSchemaSql(row.sql) }));
    const expected = selectObjects(expectedDb);
    const actual = selectObjects(database);
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error("Save file schema does not match the complete schema defined by this Atom version.");
    }
  } finally {
    expectedDb.close();
  }
}

function validateDatabase(filePath, requireAtomSchema = true, expectedMigrationHistory = null) {
  assertDatabaseFile(filePath);
  const db = new Database(filePath, { readonly: true, fileMustExist: true, timeout: 5000 });
  try {
    const quickCheck = db.pragma("quick_check");
    if (!Array.isArray(quickCheck) || quickCheck.length !== 1 || quickCheck[0].quick_check !== "ok") throw new Error("SQLite quick_check failed.");
    const foreignKeyViolations = db.pragma("foreign_key_check");
    if (Array.isArray(foreignKeyViolations) && foreignKeyViolations.length > 0) {
      throw new Error("SQLite foreign_key_check found " + foreignKeyViolations.length + " violation(s).");
    }

    const tables = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((row) => row.name));
    if (requireAtomSchema) {
      const requiredColumns = {
        "__drizzle_migrations": ["id", "hash", "created_at"],
        "characters": ["id", "name", "martial_path", "payload", "created_at", "updated_at"],
        "dice_rolls": ["id", "expression", "total", "rules_version", "context", "payload", "created_at"],
        "worlds": ["id", "name", "seed", "clock_hour", "last_simulated_at", "payload", "created_at", "updated_at"],
        "world_events": ["id", "world_id", "location_id", "event_type", "title", "description", "clock_hour", "payload", "created_at"]
      };
      for (const [table, columns] of Object.entries(requiredColumns)) {
        if (!tables.has(table)) throw new Error("Save file is missing required Atom table: " + table + ".");
        const actual = new Set(db.pragma("table_info('" + table + "')").map((column) => column.name));
        for (const column of columns) {
          if (!actual.has(column)) throw new Error("Save file has an incompatible Atom schema: " + table + "." + column + " is missing.");
        }
      }
      const applied = db.prepare('SELECT "hash", "created_at" AS createdAt FROM "__drizzle_migrations" ORDER BY "created_at"').all()
        .map((row) => ({ when: Number(row.createdAt), hash: String(row.hash) }));
      const expected = [...expectedMigrationHistory].sort((a, b) => a.when - b.when);
      if (applied.length !== expected.length || applied.some((entry, index) =>
        entry.when !== expected[index].when || entry.hash !== expected[index].hash
      )) throw new Error("Save file migration history does not match this Atom version.");
      assertSchemaMatchesMigrations(db, expectedMigrationHistory);
    }
    return { valid: true, sizeInBytes: statSync(filePath).size, tables: tables.size, workerThreadId: threadId };
  } finally {
    db.close();
  }
}

function migrateDatabase(filePath, expectedMigrationHistory) {
  assertDatabaseFile(filePath);
  if (!Array.isArray(expectedMigrationHistory) || expectedMigrationHistory.length === 0) {
    throw new Error("Expected Atom migration history was not provided.");
  }
  const db = new Database(filePath, { timeout: 10000 });
  db.pragma("busy_timeout = 10000");
  db.pragma("foreign_keys = ON");
  try {
    const quickCheck = db.pragma("quick_check");
    if (!Array.isArray(quickCheck) || quickCheck.length !== 1 || quickCheck[0].quick_check !== "ok") {
      throw new Error("Imported save failed SQLite integrity validation.");
    }
    const hasJournal = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = '__drizzle_migrations'").get();
    if (!hasJournal) throw new Error("This save does not contain a supported Atom migration history.");
    const applied = db.prepare('SELECT "hash", "created_at" AS createdAt FROM "__drizzle_migrations" ORDER BY "created_at"').all()
      .map((row) => ({ when: Number(row.createdAt), hash: String(row.hash) }));
    const expected = [...expectedMigrationHistory].sort((a, b) => a.when - b.when);
    if (applied.length > expected.length || applied.some((entry, index) =>
      entry.when !== expected[index].when || entry.hash !== expected[index].hash
    )) throw new Error("Save migration history is not a compatible earlier Atom version.");
    const migrationDirectory = process.env.ATOM_MIGRATIONS_DIR ?? join(process.cwd(), "drizzle");
    for (const migration of expected.slice(applied.length)) {
      const sql = readFileSync(join(migrationDirectory, migration.tag + ".sql"), "utf8");
      const statements = sql.split("--> statement-breakpoint").map((part) => part.trim()).filter(Boolean);
      const applyMigration = db.transaction(() => {
        for (const statement of statements) db.exec(statement);
        db.prepare('INSERT INTO "__drizzle_migrations" ("hash", "created_at") VALUES (?, ?)').run(migration.hash, migration.when);
      });
      applyMigration();
    }
    const foreignKeyViolations = db.pragma("foreign_key_check");
    if (Array.isArray(foreignKeyViolations) && foreignKeyViolations.length > 0) {
      throw new Error("Migrated save contains foreign-key violations.");
    }
  } finally {
    db.close();
  }
  return validateDatabase(filePath, true, expectedMigrationHistory);
}

function createBackup(databasePath, targetPath, expectedMigrationHistory) {
  assertDatabaseFile(databasePath);
  if (typeof targetPath !== "string" || targetPath.length === 0 || existsSync(targetPath)) throw new Error("Backup target must be a new file path.");
  mkdirSync(dirname(targetPath), { recursive: true });
  const source = new Database(databasePath, { timeout: 5000 });
  try {
    source.pragma("busy_timeout = 5000");
    source.exec("VACUUM INTO '" + targetPath.replace(/'/g, "''") + "'");
  } finally { source.close(); }
  return { ...validateDatabase(targetPath, true, expectedMigrationHistory), path: targetPath };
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
    if (cutoffClockHour === 0) return { archived: 0, cutoffClockHour };

    const archive = db.transaction(() => {
      const oldEvents = db.prepare(
        "SELECT * FROM world_events WHERE clock_hour < ? ORDER BY clock_hour, id LIMIT 500"
      ).all(cutoffClockHour);
      const loadMemories = db.prepare(
        "SELECT * FROM world_memories WHERE event_id = ? ORDER BY clock_hour, created_at, id"
      );
      const insertArchive = db.prepare(
        "INSERT OR IGNORE INTO world_events_archive " +
        "(id, world_id, location_id, event_type, title, description, clock_hour, payload, created_at, archived_at) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      );
      const deleteMemories = db.prepare("DELETE FROM world_memories WHERE event_id = ?");
      const deleteEvent = db.prepare("DELETE FROM world_events WHERE id = ?");

      for (const event of oldEvents) {
        const memories = loadMemories.all(event.id);
        const payload = JSON.stringify({
          schemaVersion: 1,
          eventPayload: event.payload,
          npcMemories: memories,
        });
        insertArchive.run(
          event.id,
          event.world_id,
          event.location_id,
          event.event_type,
          event.title,
          event.description,
          event.clock_hour,
          payload,
          event.created_at,
          Date.now(),
        );
        if (memories.length > 0) deleteMemories.run(event.id);
        deleteEvent.run(event.id);
      }
      return { archived: oldEvents.length, cutoffClockHour };
    });
    return archive();
  } finally { db.close(); }
}

function compactDatabase(databasePath, expectedMigrationHistory) {
  assertDatabaseFile(databasePath);
  const beforeBytes = statSync(databasePath).size;
  const db = new Database(databasePath, { timeout: 10000 });
  db.pragma("busy_timeout = 10000");
  try { db.pragma("optimize"); db.exec("VACUUM"); db.pragma("optimize"); }
  finally { db.close(); }
  return { ...validateDatabase(databasePath, true, expectedMigrationHistory), beforeBytes, afterBytes: statSync(databasePath).size };
}

try {
  const { task, databasePath, expectedMigrationHistory } = workerData;
  let result;
  if (task === "validate") result = validateDatabase(databasePath, true, expectedMigrationHistory);
  else if (task === "migrate") result = migrateDatabase(databasePath, expectedMigrationHistory);
  else if (task === "backup") result = createBackup(databasePath, workerData.targetPath, expectedMigrationHistory);
  else if (task === "archive-world-events") result = archiveWorldEvents(databasePath, workerData.retentionHours);
  else if (task === "compact") result = compactDatabase(databasePath, expectedMigrationHistory);
  else throw new Error("Unsupported SQLite worker task.");
  parentPort.postMessage({ ok: true, result });
} catch (error) {
  parentPort.postMessage({ ok: false, error: error instanceof Error ? error.message : String(error) });
} finally { parentPort.close(); }
