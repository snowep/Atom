import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fresh } from "@/jianghu/engine";

test("local SQLite stores checksummed saves and clears them safely", () => {
  const directory = mkdtempSync(join(tmpdir(), "jianghu-local-db-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");

  try {
    const { clearLocalSave, loadLocalSave, persistLocalSave } = require("./repository") as typeof import("./repository");
    const { getLocalDatabase } = require("./database") as typeof import("./database");
    const database = getLocalDatabase();

    assert.equal(database.sqlite.pragma("journal_mode", { simple: true }), "wal");
    assert.equal(database.sqlite.pragma("foreign_keys", { simple: true }), 1);

    const save = fresh("SQLite Wanderer");
    persistLocalSave(save);
    const loaded = loadLocalSave();
    assert.equal(loaded?.name, "SQLite Wanderer");
    assert.equal(loaded?.version, save.version);
    assert.equal(loaded?.journal[0]?.title, "A New Journey");

    clearLocalSave();
    assert.equal(loadLocalSave(), null);
    database.sqlite.close();
  } finally {
    delete process.env.JIANGHU_DB_PATH;
    rmSync(directory, { recursive: true, force: true });
  }
});
