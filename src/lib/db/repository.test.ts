import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { action, fresh } from "../../jianghu/engine";
import { clearLocalSave, loadLocalSave, loadLocalSaveRecord, loadWorldEventsAfter, persistLocalSave } from "./repository";
import { rebuildPersistedWorldState } from "./world-state-repository";
import { getLocalDatabase } from "./database";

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
    assert.equal(discoveredEvents.length, 2);
    assert.equal(discoveredEvents[1]?.type, "location.discovered");
    if (discoveredEvents[1]?.type === "location.discovered") {
      assert.equal(discoveredEvents[1].data.locationId, "forest");
    }

    persistLocalSave(traveled);
    assert.equal(loadWorldEventsAfter(0).length, 2);
    const projection = rebuildPersistedWorldState();
    const discoveries = projection.state.partitions["personal:local-player"]?.discoveries ?? {};
    assert.deepEqual(Object.keys(discoveries).sort(), ["forest", "village"]);
    assert.equal(projection.replayedEventCount, 2);

    sqlite.prepare(
      "UPDATE character_saves SET checksum = ? WHERE id = (SELECT id FROM character_saves WHERE character_id = ? ORDER BY created_at DESC LIMIT 1)",
    ).run("invalid-checksum", "local-player");
    const recovered = loadLocalSaveRecord();
    assert.equal(recovered?.recoveredFromBackup, true);
    assert.equal(recovered?.save.name, save.name);
    assert.equal(recovered?.save.coins, progressed.coins);

    clearLocalSave();
    assert.equal(loadLocalSave(), null);
  } finally {
    sqlite?.close();
    delete process.env.JIANGHU_DB_PATH;
    rmSync(directory, { recursive: true, force: true });
  }
});
