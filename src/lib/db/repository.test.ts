import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fresh } from "../../jianghu/engine";
import { clearLocalSave, loadLocalSave, loadLocalSaveRecord, persistLocalSave } from "./repository";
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

    const progressed = { ...save, coins: save.coins + 7 };
    persistLocalSave(progressed);
    const latest = loadLocalSaveRecord();
    assert.ok((latest?.updatedAt ?? 0) > firstUpdatedAt);
    assert.equal(latest?.save.coins, progressed.coins);

    sqlite.prepare(
      "UPDATE character_saves SET checksum = ? WHERE id = (SELECT id FROM character_saves WHERE character_id = ? ORDER BY created_at DESC LIMIT 1)",
    ).run("invalid-checksum", "local-player");
    const recovered = loadLocalSaveRecord();
    assert.equal(recovered?.recoveredFromBackup, true);
    assert.equal(recovered?.save.name, save.name);
    assert.equal(recovered?.save.coins, save.coins);

    clearLocalSave();
    assert.equal(loadLocalSave(), null);
  } finally {
    sqlite?.close();
    delete process.env.JIANGHU_DB_PATH;
    rmSync(directory, { recursive: true, force: true });
  }
});
