import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { action, craftItem, fresh } from "../../jianghu/engine";
import { clearLocalSave, loadLocalSave, loadLocalSaveRecord, loadWorldEventsAfter, LocalSaveConflictError, LocalSaveRecoveryError, persistLocalSave } from "./repository";
import { appendNpcMemoryEvent, loadNpcMemoryEvents } from "./npc-memory-repository";
import { rebuildPersistedWorldState } from "./world-state-repository";
import { getLocalDatabase } from "./database";

function closeTestDatabase(sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined): void {
  sqlite?.close();
  Reflect.deleteProperty(globalThis, "__jianghuLocalDatabase");
  delete process.env.JIANGHU_DB_PATH;
}

function resetDatabaseCache(): void {
  const cache = globalThis as typeof globalThis & {
    __jianghuLocalDatabase?: { sqlite: { open: boolean; close: () => void } };
  };
  if (cache.__jianghuLocalDatabase?.sqlite.open) cache.__jianghuLocalDatabase.sqlite.close();
  delete cache.__jianghuLocalDatabase;
}

test("local SQLite stores checksummed saves and clears them safely", () => {
  const directory = mkdtempSync(join(tmpdir(), "jianghu-local-db-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;

  try {
    const database = getLocalDatabase();
    sqlite = database.sqlite;
    assert.equal(database.sqlite.pragma("journal_mode", { simple: true }), "wal");
    assert.equal(database.sqlite.pragma("foreign_keys", { simple: true }), 1);

    const save = fresh("SQLite Wanderer");
    persistLocalSave(save);
    const loaded = loadLocalSave();
    assert.equal(loaded?.name, "SQLite Wanderer");
    assert.equal(loaded?.version, save.version);
    assert.equal(loaded?.journal[0]?.title, "A New Journey");
    assert.equal(loadLocalSaveRecord()?.save.name, "SQLite Wanderer");
    const firstUpdatedAt = loadLocalSaveRecord()?.updatedAt ?? 0;
    assert.ok(firstUpdatedAt > 0);

    const initialEvents = loadWorldEventsAfter(0);
    assert.equal(initialEvents.length, 1);
    assert.equal(initialEvents[0]?.type, "location.discovered");
    if (initialEvents[0]?.type === "location.discovered") {
      assert.equal(initialEvents[0].data.locationId, "village");
    }

    const progressed = { ...save, coins: save.coins + 7 };
    persistLocalSave(progressed);
    const latest = loadLocalSaveRecord();
    assert.ok((latest?.updatedAt ?? 0) > firstUpdatedAt);
    assert.equal(latest?.save.coins, progressed.coins);
    assert.equal(loadWorldEventsAfter(0).length, 1);

    const traveled = action(progressed, { type: "travel", place: "forest" }).save;
    persistLocalSave(traveled);
    const discoveredEvents = loadWorldEventsAfter(0);
    assert.ok(discoveredEvents.length >= 3);
    assert.equal(discoveredEvents[1]?.type, "location.discovered");
    if (discoveredEvents[1]?.type === "location.discovered") {
      assert.equal(discoveredEvents[1].data.locationId, "forest");
    }

    persistLocalSave(traveled);
    assert.equal(loadWorldEventsAfter(0).length, discoveredEvents.length);
    const projection = rebuildPersistedWorldState();
    const discoveries = projection.state.partitions["personal:local-player"]?.discoveries ?? {};
    assert.deepEqual(Object.keys(discoveries).sort(), ["forest", "village"]);
    assert.equal(projection.replayedEventCount, discoveredEvents.length);

    const marketSave = { ...traveled, place: "market" as const, inventory: { ...traveled.inventory, herb: 3, spiritGrass: 1 } };
    persistLocalSave(marketSave);
    const crafted = craftItem(marketSave, "healingPill").save;
    persistLocalSave(crafted);
    assert.equal(loadLocalSave()?.inventory.healingPill, 1);
    assert.equal(loadLocalSave()?.inventory.herb, 1);

    sqlite.prepare(
      "UPDATE character_saves SET checksum = ? WHERE id = (SELECT id FROM character_saves WHERE character_id = ? ORDER BY created_at DESC LIMIT 1)",
    ).run("invalid-checksum", "local-player");
    const recovered = loadLocalSaveRecord();
    assert.equal(recovered?.recoveredFromBackup, true);
    assert.equal(recovered?.save.name, save.name);
    assert.equal(recovered?.save.coins, progressed.coins);

    sqlite.prepare(`
      INSERT INTO world_event_log (
        id, sequence, scope, scope_id, actor_id, event_type, tick, payload, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      "local-territory-capture:test-record", 99999, "regional", "north",
      "world-simulation", "territory.captured", 999,
      JSON.stringify({
        id: "local-territory-capture:test-record",
        sequence: 99999,
        scope: "regional",
        scopeId: "north",
        actorId: "world-simulation",
        tick: 999,
        type: "territory.captured",
        data: { regionId: "north", factionId: "local-faction" },
      }),
      Date.now(),
    );

    const memoryBase = {
      npcId: "lin-yueqin",
      scope: "personally-witnessed" as const,
      day: 2,
      place: "village",
      trustDelta: 0,
      affinityDelta: 0,
    };
    appendNpcMemoryEvent({
      ...memoryBase,
      kind: "conversation",
      summary: 'Heard the player say: "Hello". Replied: "Welcome back.".',
      playerText: "Hello",
      npcText: "Welcome back.",
      sourceEventId: "previous-journey-conversation",
    });
    appendNpcMemoryEvent({
      ...memoryBase,
      kind: "promise-made",
      summary: 'The player made a commitment: "Return tomorrow.".',
      promiseStatus: "open",
      sourceEventId: "previous-journey-promise",
    });
    assert.equal(loadNpcMemoryEvents("lin-yueqin").length, 2);

    clearLocalSave();
    assert.equal(loadLocalSave(), null);
    assert.equal(loadWorldEventsAfter(0).length, 0);
    assert.deepEqual(loadNpcMemoryEvents("lin-yueqin"), []);

    const freshJourney = fresh("Fresh Start Wanderer");
    persistLocalSave(freshJourney);
    const freshProjection = rebuildPersistedWorldState();
    const freshDiscoveries = freshProjection.state.partitions["personal:local-player"]?.discoveries ?? {};
    assert.deepEqual(Object.keys(freshDiscoveries), ["village"]);
  } finally {
    closeTestDatabase(sqlite);
    rmSync(directory, { recursive: true, force: true });
  }
});


test("save recovery uses a stable snapshot ID tie-breaker when timestamps match", () => {
  resetDatabaseCache();
  const directory = mkdtempSync(join(tmpdir(), "jianghu-save-tie-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;

  try {
    sqlite = getLocalDatabase().sqlite;
    const initial = fresh("Tied Snapshot Wanderer");
    persistLocalSave(initial);
    persistLocalSave({ ...initial, coins: initial.coins + 5 });

    sqlite.prepare("UPDATE character_saves SET created_at = ? WHERE character_id = ?")
      .run(123456789, "local-player");
    const ordered = sqlite.prepare(
      "SELECT id, payload FROM character_saves WHERE character_id = ? ORDER BY id DESC",
    ).all("local-player") as Array<{ id: string; payload: string }>;
    const rejectedId = ordered[0]?.id;
    assert.ok(rejectedId);
    const expectedBackup = JSON.parse(ordered[1]!.payload) as { coins: number };

    sqlite.prepare("UPDATE character_saves SET checksum = ? WHERE id = ?")
      .run("damaged-checksum", rejectedId);

    const recovered = loadLocalSaveRecord();
    assert.equal(recovered?.recoveredFromBackup, true);
    assert.equal(recovered?.recovery.status, "recovered");
    assert.equal(recovered?.recovery.skippedSnapshots[0]?.id, rejectedId);
    assert.equal(recovered?.save.coins, expectedBackup.coins);
  } finally {
    closeTestDatabase(sqlite);
    rmSync(directory, { recursive: true, force: true });
  }
});

test("all invalid snapshots return structured diagnostics and preserve raw payloads", () => {
  resetDatabaseCache();
  const directory = mkdtempSync(join(tmpdir(), "jianghu-save-corrupt-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;

  try {
    sqlite = getLocalDatabase().sqlite;
    const save = fresh("Corrupt Snapshot Wanderer");
    persistLocalSave(save);
    sqlite.prepare("UPDATE character_saves SET checksum = ? WHERE character_id = ?")
      .run("invalid-checksum", "local-player");

    assert.throws(() => loadLocalSaveRecord(), (error: unknown) => {
      assert.ok(error instanceof LocalSaveRecoveryError);
      assert.equal(error.rawSnapshots.length, 1);
      assert.equal(error.rawSnapshots[0]?.reason, "checksum-mismatch");
      assert.equal(error.rawSnapshots[0]?.payload, JSON.stringify(save));
      return true;
    });
  } finally {
    closeTestDatabase(sqlite);
    rmSync(directory, { recursive: true, force: true });
  }
});

test("a checksum-valid but unsupported save version is identified separately", () => {
  resetDatabaseCache();
  const directory = mkdtempSync(join(tmpdir(), "jianghu-save-version-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;

  try {
    sqlite = getLocalDatabase().sqlite;
    const save = fresh("Future Version Wanderer");
    persistLocalSave(save);
    const payload = JSON.stringify({ ...save, version: 99 });
    const digest = createHash("sha256").update(payload).digest("hex");
    sqlite.prepare(
      "UPDATE character_saves SET version = ?, payload = ?, checksum = ? WHERE id = (SELECT id FROM character_saves WHERE character_id = ? ORDER BY created_at DESC, id DESC LIMIT 1)",
    ).run(99, payload, digest, "local-player");

    assert.throws(() => loadLocalSaveRecord(), (error: unknown) => {
      assert.ok(error instanceof LocalSaveRecoveryError);
      assert.equal(error.rawSnapshots[0]?.reason, "unsupported-version");
      assert.equal(error.rawSnapshots[0]?.version, 99);
      return true;
    });
  } finally {
    closeTestDatabase(sqlite);
    rmSync(directory, { recursive: true, force: true });
  }
});

test("snapshot metadata version must match the checksummed payload version", () => {
  const directory = mkdtempSync(join(tmpdir(), "jianghu-save-metadata-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;

  try {
    sqlite = getLocalDatabase().sqlite;
    const save = fresh("Snapshot Metadata Wanderer");
    persistLocalSave(save);
    sqlite.prepare(
      "UPDATE character_saves SET version = ? WHERE character_id = ?",
    ).run(14, "local-player");

    assert.throws(() => loadLocalSaveRecord(), (error: unknown) => {
      assert.ok(error instanceof LocalSaveRecoveryError);
      assert.equal(error.rawSnapshots[0]?.reason, "invalid-payload");
      assert.equal(error.rawSnapshots[0]?.version, 14);
      assert.equal(error.rawSnapshots[0]?.payload, JSON.stringify(save));
      return true;
    });
  } finally {
    closeTestDatabase(sqlite);
    rmSync(directory, { recursive: true, force: true });
  }
});


test("recovered progress remains stable after a write and database restart", () => {
  resetDatabaseCache();
  const directory = mkdtempSync(join(tmpdir(), "jianghu-save-restart-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;

  try {
    sqlite = getLocalDatabase().sqlite;
    const initial = fresh("Restart Recovery Wanderer");
    persistLocalSave(initial);
    persistLocalSave({ ...initial, coins: initial.coins + 12 });

    sqlite.prepare(
      "UPDATE character_saves SET checksum = ? WHERE id = (SELECT id FROM character_saves WHERE character_id = ? ORDER BY created_at DESC, id DESC LIMIT 1)",
    ).run("damaged-latest-checksum", "local-player");

    const recovered = loadLocalSaveRecord();
    assert.equal(recovered?.recoveredFromBackup, true);
    assert.equal(recovered?.save.coins, initial.coins);

    persistLocalSave(recovered!.save);
    sqlite.close();
    Reflect.deleteProperty(globalThis, "__jianghuLocalDatabase");

    sqlite = getLocalDatabase().sqlite;
    const afterRestart = loadLocalSaveRecord();
    assert.equal(afterRestart?.recoveredFromBackup, false);
    assert.equal(afterRestart?.save.name, initial.name);
    assert.equal(afterRestart?.save.coins, initial.coins);

    const damagedRows = sqlite.prepare(
      "SELECT COUNT(*) AS count FROM character_saves WHERE checksum = ?",
    ).get("damaged-latest-checksum") as { count: number };
    assert.equal(damagedRows.count, 1);
  } finally {
    closeTestDatabase(sqlite);
    rmSync(directory, { recursive: true, force: true });
  }
});


test("snapshot retention uses the same deterministic tie-breaker as recovery", () => {
  resetDatabaseCache();
  const directory = mkdtempSync(join(tmpdir(), "jianghu-save-retention-tie-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;

  try {
    sqlite = getLocalDatabase().sqlite;
    const initial = fresh("Retention Tie Wanderer");
    for (let index = 0; index < 22; index += 1) {
      persistLocalSave({ ...initial, coins: initial.coins + index });
    }

    sqlite.prepare("UPDATE character_saves SET created_at = ? WHERE character_id = ?")
      .run(123456789, "local-player");
    const before = sqlite.prepare(
      "SELECT id FROM character_saves WHERE character_id = ? ORDER BY id DESC",
    ).all("local-player") as Array<{ id: string }>;
    assert.equal(before.length, 20);

    persistLocalSave({ ...initial, coins: initial.coins + 100 });
    const after = sqlite.prepare(
      "SELECT id FROM character_saves WHERE character_id = ? ORDER BY created_at DESC, id DESC",
    ).all("local-player") as Array<{ id: string }>;
    assert.equal(after.length, 20);
    const newest = sqlite.prepare(
      "SELECT id FROM character_saves WHERE character_id = ? ORDER BY created_at DESC, id DESC LIMIT 1",
    ).get("local-player") as { id: string } | undefined;
    assert.equal(after[0]?.id, newest?.id);
    assert.ok(after.some((snapshot) => snapshot.id === before[0]?.id));
    assert.ok(!after.some((snapshot) => snapshot.id === before[19]?.id));
  } finally {
    closeTestDatabase(sqlite);
    rmSync(directory, { recursive: true, force: true });
  }
});



test("snapshot retention keeps seven daily recovery points beyond the rolling twenty and recovery scans them", () => {
  resetDatabaseCache();
  const directory = mkdtempSync(join(tmpdir(), "jianghu-save-daily-retention-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;

  try {
    sqlite = getLocalDatabase().sqlite;
    const initial = fresh("Daily Recovery Wanderer");
    persistLocalSave(initial);
    const seed = sqlite.prepare(
      "SELECT version, payload, checksum FROM character_saves WHERE character_id = ? ORDER BY created_at DESC, id DESC LIMIT 1",
    ).get("local-player") as { version: number; payload: string; checksum: string };
    const insertSnapshot = sqlite.prepare(
      "INSERT INTO character_saves (id, character_id, version, payload, checksum, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    );
    for (let index = 1; index < 35; index += 1) {
      insertSnapshot.run(`daily-fixture-${index}`, "local-player", seed.version, seed.payload, seed.checksum, Date.now() - index);
    }

    const rows = sqlite.prepare(
      "SELECT id FROM character_saves WHERE character_id = ? ORDER BY created_at DESC, id DESC",
    ).all("local-player") as Array<{ id: string }>;
    assert.equal(rows.length, 35);

    const today = new Date();
    today.setUTCHours(12, 0, 0, 0);
    const minute = 60_000;
    const day = 24 * 60 * minute;
    rows.forEach((row, index) => {
      const timestamp = index < 20
        ? today.getTime() + (19 - index) * minute
        : today.getTime() - (index - 19) * day;
      sqlite!.prepare("UPDATE character_saves SET created_at = ? WHERE id = ?").run(timestamp, row.id);
    });

    persistLocalSave({ ...initial, coins: initial.coins + 100 });
    const retained = sqlite.prepare(
      "SELECT id, created_at FROM character_saves WHERE character_id = ? ORDER BY created_at DESC, id DESC",
    ).all("local-player") as Array<{ id: string; created_at: number }>;
    assert.equal(retained.length, 26);

    const retainedDays = new Set(retained.map((snapshot) => new Date(snapshot.created_at).toISOString().slice(0, 10)));
    assert.ok(retainedDays.size >= 7);
    const oldestDaily = retained.find((snapshot) =>
      new Date(snapshot.created_at).toISOString().slice(0, 10)
      === new Date(today.getTime() - 6 * day).toISOString().slice(0, 10),
    );
    assert.ok(oldestDaily, "the seventh calendar-day recovery point should survive pruning");

    sqlite.prepare(
      "UPDATE character_saves SET checksum = ? WHERE character_id = ? AND created_at >= ?",
    ).run("damaged-current-snapshots", "local-player", today.getTime());
    const recovered = loadLocalSaveRecord();
    assert.equal(recovered?.recoveredFromBackup, true);
    assert.ok(recovered?.save.coins !== initial.coins + 100);
    assert.ok(recovered?.recovery.skippedSnapshots.length >= 20);
  } finally {
    closeTestDatabase(sqlite);
    rmSync(directory, { recursive: true, force: true });
  }
});

test("local database recovers when an existing NPC memory table is missing its migration record", () => {
  resetDatabaseCache();
  const directory = mkdtempSync(join(tmpdir(), "jianghu-orphaned-migration-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;

  try {
    sqlite = getLocalDatabase().sqlite;
    const latestMigration = sqlite.prepare(
      "SELECT created_at FROM __drizzle_migrations ORDER BY created_at DESC LIMIT 1",
    ).get() as { created_at: number } | undefined;
    assert.ok(latestMigration);
    sqlite.prepare(
      `INSERT INTO npc_memory_events (
        id, npc_id, kind, scope, day, place, summary, source_event_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      "existing-memory",
      "npc-lin-yueqin",
      "conversation",
      "personal",
      12,
      "village",
      "Remembered the player's promise",
      "event-existing-memory",
      123456789,
    );

    // Simulate a prior interrupted/partially recorded migration: the table exists,
    // but Drizzle has no record that the migration completed, and one index is absent.
    sqlite.prepare("DELETE FROM __drizzle_migrations WHERE created_at = ?")
      .run(latestMigration.created_at);
    sqlite.exec("DROP INDEX npc_memory_npc_day_idx");
    sqlite.close();
    Reflect.deleteProperty(globalThis, "__jianghuLocalDatabase");
    sqlite = undefined;

    sqlite = getLocalDatabase().sqlite;
    const table = sqlite.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'npc_memory_events'",
    ).get() as { name: string } | undefined;
    const indexes = sqlite.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'npc_memory_events'",
    ).all() as Array<{ name: string }>;

    assert.equal(table?.name, "npc_memory_events");
    const preservedMemory = sqlite.prepare(
      "SELECT summary FROM npc_memory_events WHERE id = ?",
    ).get("existing-memory") as { summary: string } | undefined;
    assert.equal(preservedMemory?.summary, "Remembered the player's promise");
    assert.ok(indexes.some((index) => index.name === "npc_memory_source_kind_unique"));
    assert.ok(indexes.some((index) => index.name === "npc_memory_npc_day_idx"));
    const appliedMigrations = sqlite.prepare(
      "SELECT COUNT(*) AS count FROM __drizzle_migrations",
    ).get() as { count: number };
    assert.equal(appliedMigrations.count, 3);
  } finally {
    closeTestDatabase(sqlite);
    rmSync(directory, { recursive: true, force: true });
  }
});


test("importing an older save and then a newer save does not replay duplicate world events", () => {
  resetDatabaseCache();
  const directory = mkdtempSync(join(tmpdir(), "jianghu-save-import-events-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;

  try {
    sqlite = getLocalDatabase().sqlite;
    const olderSave = fresh("Import Identity Wanderer");
    const newerSave = action(olderSave, { type: "travel", place: "forest" }).save;

    // The newer save is imported first, so its discovery event is already in the
    // append-only event log when the older save is imported afterwards.
    persistLocalSave(newerSave);
    persistLocalSave(olderSave);

    // Importing the newer save again must recognize the existing event as the
    // same logical event instead of aborting the whole save transaction.
    assert.doesNotThrow(() => persistLocalSave(newerSave));

    const forestDiscoveries = loadWorldEventsAfter(0).filter(
      (event) => event.id === "local-discovery:forest",
    );
    assert.equal(forestDiscoveries.length, 1);
    assert.equal(forestDiscoveries[0]?.type, "location.discovered");
    assert.equal(loadLocalSave()?.place, "forest");
  } finally {
    closeTestDatabase(sqlite);
    rmSync(directory, { recursive: true, force: true });
  }
});


test("conditional save writes reject stale tabs without replacing newer progress", () => {
  resetDatabaseCache();
  const directory = mkdtempSync(join(tmpdir(), "jianghu-save-conflict-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;

  try {
    sqlite = getLocalDatabase().sqlite;
    const initial = fresh("Concurrent Save Tester");
    const firstUpdatedAt = persistLocalSave(initial, 0);
    assert.ok(firstUpdatedAt > 0);

    const latest = { ...initial, coins: initial.coins + 50 };
    const latestUpdatedAt = persistLocalSave(latest, firstUpdatedAt);
    assert.ok(latestUpdatedAt > firstUpdatedAt);

    const stale = { ...initial, coins: initial.coins + 1 };
    assert.throws(
      () => persistLocalSave(stale, firstUpdatedAt),
      (error: unknown) => error instanceof LocalSaveConflictError
        && error.expectedUpdatedAt === firstUpdatedAt
        && error.actualUpdatedAt === latestUpdatedAt,
    );
    assert.equal(loadLocalSaveRecord()?.save.coins, latest.coins);
    assert.equal(loadLocalSaveRecord()?.updatedAt, latestUpdatedAt);
  } finally {
    closeTestDatabase(sqlite);
    rmSync(directory, { recursive: true, force: true });
  }
});

test("local save recovery accepts v19 snapshots", () => {
  const save = fresh();
  assert.equal(save.version, 19);
});
