import assert from "node:assert/strict";
import test from "node:test";
import { fresh } from "./engine";
import { resolveFreeActivity } from "./free-activities";

test("roadside reading advances time, records an event and leaves quests optional", () => {
  const save = fresh("Reader");
  const result = resolveFreeActivity(save, { type: "read", subject: "poem" });
  assert.equal(result.ok, true);
  assert.equal(result.save.completed.length, 0);
  assert.equal(result.save.journal.length, save.journal.length + 1);
  assert.equal(result.save.worldEvents.length, save.worldEvents.length + 1);
  assert.equal(result.timeSpentMinutes, 45);
});

test("location-specific inscription reading rejects invalid context without mutation", () => {
  const save = fresh("Reader");
  const result = resolveFreeActivity(save, { type: "read", subject: "inscription" });
  assert.equal(result.ok, false);
  assert.deepEqual(result.save, save);
});

test("free activity outcomes are deterministic for identical input state", () => {
  const save = fresh("Wanderer");
  save.place = "forest";
  const a = resolveFreeActivity(save, { type: "pick-up" });
  const b = resolveFreeActivity(save, { type: "pick-up" });
  assert.equal(a.message, b.message);
  assert.deepEqual(a.save.inventory, b.save.inventory);
  assert.equal(a.save.seed, b.save.seed);
});

test("camping restores resources and advances the game clock", () => {
  const save = fresh("Camper");
  save.health = 40;
  save.stamina = 20;
  save.qi = 10;
  const result = resolveFreeActivity(save, { type: "camp" });
  assert.equal(result.save.health, 60);
  assert.equal(result.save.stamina, 55);
  assert.equal(result.save.qi, 20);
  assert.equal(result.save.hour, 12);
});

test("wildlife interactions require locally available approachable animals", () => {
  const save = fresh("Wanderer");
  save.place = "forest";
  const result = resolveFreeActivity(save, { type: "play-animal" });
  assert.equal(result.ok, true);
  assert.ok(Object.keys(result.save.relations).some((key) => key.startsWith("animal:")));
  const sect = fresh("Visitor");
  sect.place = "sect";
  const rejected = resolveFreeActivity(sect, { type: "play-animal" });
  assert.equal(rejected.ok, false);
  assert.deepEqual(rejected.save, sect);
});

test("hunting spends stamina and records a deterministic attempt", () => {
  const save = fresh("Hunter");
  save.place = "forest";
  const result = resolveFreeActivity(save, { type: "hunt" });
  assert.equal(result.ok, true);
  assert.equal(result.save.stamina, save.stamina - 8);
  assert.equal(Number(result.save.progress["hunting-attempts:bamboo-hare"]), 1);
});

test("following an NPC requires their current authored schedule location", () => {
  const save = fresh("Observer");
  save.place = "village";
  save.hour = 8;
  const result = resolveFreeActivity(save, { type: "follow-npc", npc: "caravan-scout" });
  assert.equal(result.ok, false);
  const market = { ...save, place: "market" as const, hour: 18 };
  const followed = resolveFreeActivity(market, { type: "follow-npc", npc: "herbalist" });
  assert.equal(followed.ok, true);
});
