import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { action, fresh } from "../../jianghu/engine";
import { clearLocalSave, loadWorldEventsAfter, persistLocalSave } from "./repository";
import { rebuildPersistedWorldState } from "./world-state-repository";
import { getLocalDatabase } from "./database";

test("foraging and territory changes persist as ordered world events", () => {
  const directory = mkdtempSync(join(tmpdir(), "jianghu-world-events-"));
  process.env.JIANGHU_DB_PATH = join(directory, "jianghu.db");
  let sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined;

  try {
    sqlite = getLocalDatabase().sqlite;
    const initial = fresh("World Event Tester");
    persistLocalSave(initial);

    const traveled = action(initial, { type: "travel", place: "forest" }).save;
    persistLocalSave(traveled);

    const gatherBase = { ...traveled, seed: 10_000 };
    const gathered = action(gatherBase, { type: "gather", item: "herb" }).save;
    assert.equal(gathered.inventory.herb, gatherBase.inventory.herb + 1);
    persistLocalSave(gathered);
    persistLocalSave(gathered);

    const harvestEvents = loadWorldEventsAfter(0);
    const harvest = harvestEvents.find((event) => event.type === "resource.harvested");
    assert.ok(harvest);
    if (harvest?.type === "resource.harvested") {
      assert.equal(harvest.data.nodeId, "forest:herb");
      assert.equal(harvest.data.quantity, 1);
    }
    assert.equal(harvestEvents.filter((event) => event.type === "resource.harvested").length, 1);

    const resourceProjection = rebuildPersistedWorldState();
    const resource = resourceProjection.state.partitions["regional:Eastern Wilds"]?.resources["forest:herb"];
    assert.equal(resource?.stock, 99);

    const territoryFresh = fresh("Territory Event Tester");
    const territoryBase = {
      ...territoryFresh,
      place: "forest" as const,
      hour: 20,
      minute: 0,
      territories: {
        ...territoryFresh.territories,
        forest: { ...territoryFresh.territories.forest, pressure: 79 },
      },
    };
    persistLocalSave(territoryBase);
    const shifted = action(territoryBase, { type: "rest" }).save;
    assert.equal(shifted.territories.forest.controller, "bamboo-bandits");
    persistLocalSave(shifted);

    const events = loadWorldEventsAfter(0);
    const territoryEvent = events.find((event) => event.type === "territory.captured");
    assert.ok(territoryEvent);
    if (territoryEvent?.type === "territory.captured") {
      assert.equal(territoryEvent.data.regionId, "forest");
      assert.equal(territoryEvent.data.factionId, "bamboo-bandits");
    }
    assert.ok(events.every((event, index) => index === 0 || event.sequence > events[index - 1]!.sequence));

    const projection = rebuildPersistedWorldState();
    assert.equal(projection.state.partitions["regional:Eastern Wilds"]?.territories.forest.controllerFactionId, "bamboo-bandits");
    assert.equal(projection.replayedEventCount, events.length);

    clearLocalSave();
  } finally {
    sqlite?.close();
    delete process.env.JIANGHU_DB_PATH;
    rmSync(directory, { recursive: true, force: true });
  }
});
