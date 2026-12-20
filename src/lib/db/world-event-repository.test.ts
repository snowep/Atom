import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getLastWorldEventSequence, loadWorldEventsAfter, appendWorldEvents } from "./repository";
import { getLocalDatabase } from "./database";
import type { WorldEvent } from "@/jianghu/world-simulation";

test("SQLite persists ordered world events, supports replay cursors and idempotent retries", () => {
  const directory = mkdtempSync(join(tmpdir(), "jianghu-world-events-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;
  try {
    sqlite = getLocalDatabase().sqlite;
    const first: WorldEvent = {
      id: "event-1", sequence: 1, tick: 10, scope: "global", actorId: "player-1",
      type: "location.discovered", data: { locationId: "jade-cave" },
    };
    const second: WorldEvent = {
      id: "event-2", sequence: 2, tick: 20, scope: "regional", scopeId: "north", actorId: "player-2",
      type: "territory.captured", data: { regionId: "white-ash-pass", factionId: "heavenly-demon" },
    };
    appendWorldEvents([second, first]);
    appendWorldEvents([first, second]);
    assert.deepEqual(loadWorldEventsAfter(0), [first, second]);
    assert.deepEqual(loadWorldEventsAfter(1), [second]);
    assert.equal(getLastWorldEventSequence(), 2);
  } finally {
    sqlite?.close();
    delete process.env.JIANGHU_DB_PATH;
    rmSync(directory, { recursive: true, force: true });
  }
});

test("world event persistence rejects changed duplicate IDs and sequence collisions", () => {
  const directory = mkdtempSync(join(tmpdir(), "jianghu-world-events-invalid-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;
  try {
    sqlite = getLocalDatabase().sqlite;
    const first: WorldEvent = {
      id: "event-1", sequence: 1, tick: 10, scope: "global", actorId: "player-1",
      type: "location.discovered", data: { locationId: "jade-cave" },
    };
    appendWorldEvents([first]);
    assert.throws(() => appendWorldEvents([{ ...first, data: { locationId: "different-cave" } }]), /different payload/);
    assert.throws(() => appendWorldEvents([{
      id: "event-other", sequence: 1, tick: 11, scope: "global", actorId: "player-2",
      type: "location.discovered", data: { locationId: "other-cave" },
    }]), /increase beyond/);
    assert.deepEqual(loadWorldEventsAfter(0), [first]);
  } finally {
    sqlite?.close();
    delete process.env.JIANGHU_DB_PATH;
    rmSync(directory, { recursive: true, force: true });
  }
});
