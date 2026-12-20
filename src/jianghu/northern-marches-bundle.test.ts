import assert from "node:assert/strict";
import test from "node:test";
import {
  NORTHERN_MARCHES,
  NORTHERN_MARCHES_BUNDLE,
  chooseNorthernFaction,
  resolveNorthernAntagonist,
} from "./northern-marches-bundle";

test("Northern Marches is a distinct region in the existing Jianghu world", () => {
  assert.equal(NORTHERN_MARCHES_BUNDLE.world, "jianghu");
  assert.equal(NORTHERN_MARCHES_BUNDLE.regionId, NORTHERN_MARCHES.id);
  assert.equal(NORTHERN_MARCHES.locations.length, 5);
  assert.equal(NORTHERN_MARCHES_BUNDLE.chapters.length, 3);
});

test("the campaign offers Justice, Heavenly Demon and Neutral paths", () => {
  assert.equal(chooseNorthernFaction("justice-alliance").name, "Justice Alliance");
  assert.equal(chooseNorthernFaction("heavenly-demon").name, "Heavenly Demon");
  assert.equal(chooseNorthernFaction("neutral").name, "Independent / Neutral");
});

test("rival player parties share a world-level antagonist", () => {
  const result = resolveNorthernAntagonist(["party-a", "party-b", "party-a"]);
  assert.equal(result.mode, "shared-world-boss");
  assert.equal(result.antagonist.id, "the-ninefold-regent");
  assert.deepEqual(result.rivalPartyIds, ["party-a", "party-b"]);
});

test("a campaign without rival parties receives its own antagonist", () => {
  const result = resolveNorthernAntagonist([]);
  assert.equal(result.mode, "solo-campaign-boss");
  assert.equal(result.antagonist.id, "the-frost-veiled-tyrant");
  assert.deepEqual(result.rivalPartyIds, []);
});

test("blank rival party identifiers do not activate shared-world mode", () => {
  const result = resolveNorthernAntagonist([" ", ""]);
  assert.equal(result.mode, "solo-campaign-boss");
});
