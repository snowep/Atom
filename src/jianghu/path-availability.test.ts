import assert from "node:assert/strict";
import test from "node:test";
import {
  claimClassOrProfession,
  createPathAvailabilityRegistry,
  getPathHolders,
  getPathHolderLimit,
  releaseCharacterPaths,
} from "./path-availability";

test("common classes and professions have no global holder cap", () => {
  assert.equal(getPathHolderLimit("common"), null);
  let registry = createPathAvailabilityRegistry();
  for (const characterId of ["a", "b", "c"]) {
    const result = claimClassOrProfession(registry, "profession", "blacksmith", characterId, "common", 10);
    assert.equal(result.ok, true);
    if (result.ok) registry = result.registry;
  }
  assert.equal(getPathHolders(registry, "profession", "blacksmith").length, 3);
});

test("legendary class and profession paths have exactly one active holder", () => {
  let registry = createPathAvailabilityRegistry();
  const first = claimClassOrProfession(registry, "class", "sword-saint", "holder-1", "legendary", 100);
  assert.equal(first.ok, true);
  if (!first.ok) return;
  registry = first.registry;
  const second = claimClassOrProfession(registry, "class", "sword-saint", "holder-2", "legendary", 101);
  assert.equal(second.ok, false);
  if (!second.ok) assert.equal(second.reason, "capacity-reached");
  assert.equal(getPathHolderLimit("legendary", 500), 1);
});

test("epic and other limited paths fail closed until a world capacity is authored", () => {
  const registry = createPathAvailabilityRegistry();
  const unconfigured = claimClassOrProfession(registry, "class", "grandmaster-blacksmith", "a", "epic", 1);
  assert.equal(unconfigured.ok, false);
  if (!unconfigured.ok) assert.equal(unconfigured.reason, "capacity-not-configured");
  const configured = claimClassOrProfession(registry, "class", "grandmaster-blacksmith", "a", "epic", 1, 4);
  assert.equal(configured.ok, true);
  assert.throws(() => getPathHolderLimit("rare", 0));
});

test("permanent death releases legendary capacity for a future successor", () => {
  const claimed = claimClassOrProfession(createPathAvailabilityRegistry(), "class", "heavenly-doctor", "doctor-1", "legendary", 50);
  assert.equal(claimed.ok, true);
  if (!claimed.ok) return;
  const released = releaseCharacterPaths(claimed.registry, "doctor-1");
  assert.equal(getPathHolders(released, "class", "heavenly-doctor").length, 0);
  const successor = claimClassOrProfession(released, "class", "heavenly-doctor", "doctor-2", "legendary", 500);
  assert.equal(successor.ok, true);
});

test("class and profession IDs use separate capacity namespaces", () => {
  let registry = createPathAvailabilityRegistry();
  const classClaim = claimClassOrProfession(registry, "class", "heavenly-doctor", "same-person", "legendary", 1);
  assert.equal(classClaim.ok, true);
  if (!classClaim.ok) return;
  registry = classClaim.registry;
  const professionClaim = claimClassOrProfession(registry, "profession", "heavenly-doctor", "other-person", "legendary", 1);
  assert.equal(professionClaim.ok, true);
});

test("a character cannot claim the same path twice", () => {
  const first = claimClassOrProfession(createPathAvailabilityRegistry(), "class", "sword-saint", "one", "legendary", 1);
  assert.equal(first.ok, true);
  if (!first.ok) return;
  const duplicate = claimClassOrProfession(first.registry, "class", "sword-saint", "one", "legendary", 2);
  assert.equal(duplicate.ok, false);
  if (!duplicate.ok) assert.equal(duplicate.reason, "already-held");
});
