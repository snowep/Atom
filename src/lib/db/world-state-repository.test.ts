import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { appendWorldEvents } from "./repository";
import { getLocalDatabase } from "./database";
import { rebuildPersistedWorldState } from "./world-state-repository";
import type { WorldEvent } from "@/jianghu/world-simulation";

test("persisted world event log deterministically rebuilds global and regional projections", () => {
  const directory = mkdtempSync(join(tmpdir(), "jianghu-world-replay-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;
  try {
    sqlite = getLocalDatabase().sqlite;
    const events: WorldEvent[] = [
      {
        id: "discover-1", sequence: 1, tick: 10, scope: "global", actorId: "player-1",
        type: "location.discovered", data: { locationId: "jade-cave" },
      },
      {
        id: "claim-2", sequence: 2, tick: 20, scope: "global", actorId: "player-2",
        type: "path.claimed", data: { pathKind: "class", pathId: "sword-saint", characterId: "player-2", rarity: "legendary" },
      },
      {
        id: "territory-3", sequence: 3, tick: 30, scope: "regional", scopeId: "north", actorId: "player-3",
        type: "territory.captured", data: { regionId: "white-ash-pass", factionId: "heavenly-demon" },
      },
    ];
    appendWorldEvents(events);
    const rebuilt = rebuildPersistedWorldState();
    assert.equal(rebuilt.replayedEventCount, 3);
    assert.equal(rebuilt.lastSequence, 3);
    assert.equal(rebuilt.state.partitions.global.discoveries["jade-cave"]?.discoveredBy, "player-1");
    assert.equal(rebuilt.state.partitions.global.pathHolders["class:sword-saint"]?.[0]?.characterId, "player-2");
    assert.equal(rebuilt.state.partitions["regional:north"]?.territories["white-ash-pass"]?.controllerFactionId, "heavenly-demon");

    const customResourceSeed = {
      "custom:jade-lotus": {
        speciesId: "jade-lotus",
        stock: 7,
        capacity: 9,
        regrowthIntervalTicks: 360,
        lastRegrowthTick: 12,
      },
    };
    const customSeeded = rebuildPersistedWorldState({ resources: customResourceSeed });
    assert.deepEqual(customSeeded.state.partitions.global.resources, customResourceSeed);
    assert.equal(customSeeded.lastSequence, 3);

    appendWorldEvents([{
      id: "discover-4", sequence: 4, tick: 40, scope: "global", actorId: "player-4",
      type: "location.discovered", data: { locationId: "jade-lake" },
    }]);
    const incremental = rebuildPersistedWorldState();
    assert.equal(incremental.replayedEventCount, 1);
    assert.equal(incremental.lastSequence, 4);
    assert.equal(incremental.state.partitions.global.discoveries["jade-lake"]?.discoveredBy, "player-4");

    incremental.state.partitions.global.discoveries["jade-lake"]!.discoveredBy = "tampered";
    const unchanged = rebuildPersistedWorldState();
    assert.equal(unchanged.replayedEventCount, 0);
    assert.equal(unchanged.state.partitions.global.discoveries["jade-lake"]?.discoveredBy, "player-4");

  } finally {
    sqlite?.close();
    delete process.env.JIANGHU_DB_PATH;
    rmSync(directory, { recursive: true, force: true });
  }
});
