import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { action, fresh, places } from "../../jianghu/engine";
import { readWorldProjection, type WorldEvent } from "../../jianghu/world-simulation";
import {
  appendWorldEvents,
  clearLocalSave,
  getLastWorldEventSequence,
  loadLocalSaveRecord,
  loadWorldEventsAfter,
  persistLocalSave,
} from "./repository";
import { rebuildPersistedWorldState } from "./world-state-repository";
import { getLocalDatabase } from "./database";

function closeDatabase(sqlite: ReturnType<typeof getLocalDatabase>["sqlite"] | undefined): void {
  sqlite?.close();
  Reflect.deleteProperty(globalThis, "__jianghuLocalDatabase");
}

test("foraging, territory changes and regional world state survive restart and replay", () => {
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
    const gatheredAgain = action(gathered, { type: "gather", item: "herb" }).save;
    const gatheredThenConsumed = {
      ...gatheredAgain,
      inventory: { ...gatheredAgain.inventory, herb: gathered.inventory.herb },
    };
    persistLocalSave(gatheredThenConsumed);
    persistLocalSave(gatheredThenConsumed);

    const harvestEvents = loadWorldEventsAfter(0);
    const playerActions = harvestEvents.filter((event) => event.type === "player.action");
    assert.ok(playerActions.length >= 3);
    assert.equal(new Set(playerActions.map((event) => event.id)).size, playerActions.length);
    const travelAction = playerActions.find((event) => event.type === "player.action" && event.data.actionType === "travel");
    assert.ok(travelAction);
    if (travelAction?.type === "player.action") {
      assert.equal(travelAction.data.placeId, "forest");
      assert.equal(travelAction.actorId, "local-player");
      assert.ok(travelAction.data.journalEntryId);
    }
    const harvest = harvestEvents.find((event) => event.type === "resource.harvested");
    assert.ok(harvest);
    if (!harvest || harvest.type !== "resource.harvested") throw new Error("Expected a persisted resource harvest event.");
    assert.equal(harvest.data.nodeId, "forest:herb");
    assert.equal(harvest.data.quantity, 1);
    const allHarvests = harvestEvents.filter((event) => event.type === "resource.harvested");
    assert.equal(allHarvests.length, 2);
    const lastHarvest = allHarvests[allHarvests.length - 1]!;

    const persistedSave = loadLocalSaveRecord();
    assert.equal(persistedSave?.save.inventory.herb, gatheredThenConsumed.inventory.herb);

    closeDatabase(sqlite);
    sqlite = getLocalDatabase().sqlite;
    const restartedSave = loadLocalSaveRecord();
    assert.equal(restartedSave?.save.inventory.herb, gatheredThenConsumed.inventory.herb);
    assert.equal(restartedSave?.save.name, gathered.name);

    const resourceProjection = rebuildPersistedWorldState();
    const regionalAudience = readWorldProjection(resourceProjection.state, {
      playerId: "visitor",
      regionId: places.forest.region,
    });
    const otherRegionAudience = readWorldProjection(resourceProjection.state, {
      playerId: "visitor",
      regionId: places.valley.region,
    });
    const ownerAudience = readWorldProjection(resourceProjection.state, {
      playerId: "local-player",
      regionId: places.forest.region,
    });
    const otherPlayerAudience = readWorldProjection(resourceProjection.state, {
      playerId: "visitor",
      regionId: places.forest.region,
    });

    assert.equal(regionalAudience.resources["forest:herb"]?.stock, 98);
    assert.equal(otherRegionAudience.resources["forest:herb"]?.stock, 100);
    assert.ok(ownerAudience.discoveries.village);
    assert.ok(ownerAudience.discoveries.forest);
    assert.ok(ownerAudience.actions[travelAction && travelAction.type === "player.action" ? travelAction.data.journalEntryId : "missing"]);
    assert.equal(otherPlayerAudience.discoveries.village, undefined);
    assert.equal(Object.keys(otherPlayerAudience.actions).length, 0);
    assert.equal(resourceProjection.replayedEventCount, harvestEvents.length);

    const regrowthEvent: WorldEvent = {
      id: "test-regrowth-harvest",
      sequence: getLastWorldEventSequence() + 1,
      scope: "regional",
      scopeId: places.forest.region,
      actorId: "second-player",
      tick: lastHarvest.tick + 240,
      type: "resource.harvested",
      data: { nodeId: "forest:herb", quantity: 1 },
    };
    appendWorldEvents([regrowthEvent]);
    appendWorldEvents([regrowthEvent]);
    const replayedOnce = rebuildPersistedWorldState();
    const replayedTwice = rebuildPersistedWorldState();
    assert.equal(
      readWorldProjection(replayedOnce.state, { playerId: "visitor", regionId: places.forest.region }).resources["forest:herb"]?.stock,
      98,
    );
    assert.equal(
      readWorldProjection(replayedTwice.state, { playerId: "visitor", regionId: places.forest.region }).resources["forest:herb"]?.stock,
      98,
    );
    assert.equal(loadWorldEventsAfter(0).filter((event) => event.id === regrowthEvent.id).length, 1);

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
    assert.equal(projection.state.partitions[`regional:${places.forest.region}`]?.territories.forest.controllerFactionId, "bamboo-bandits");
    assert.equal(projection.lastSequence, events[events.length - 1]?.sequence ?? 0);

    const invalidRecord = {
      id: "invalid-foraging-record",
      title: "Foraging",
      place: "missing" as typeof shifted.place,
      text: "Gathered 1 herb.",
      day: shifted.day,
      hour: shifted.hour,
      minute: shifted.minute,
    };
    const invalidSave = { ...shifted, worldEvents: [...shifted.worldEvents, invalidRecord] };
    const sequenceBeforeRejectedWrite = getLastWorldEventSequence();
    assert.throws(() => persistLocalSave(invalidSave), /unknown place: missing/);
    assert.equal(loadLocalSaveRecord()?.save.name, shifted.name);
    assert.equal(getLastWorldEventSequence(), sequenceBeforeRejectedWrite);

    clearLocalSave();
  } finally {
    closeDatabase(sqlite);
    delete process.env.JIANGHU_DB_PATH;
    rmSync(directory, { recursive: true, force: true });
  }
});
