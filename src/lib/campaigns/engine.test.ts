import assert from "node:assert/strict";
import test from "node:test";
import { fresh } from "../../jianghu/engine";
import { isMemberOnline, mergeCampaignSave, nextTurnUserId, parseCampaignAction, pickCampaignWorld, runCampaignAction } from "./engine";

test("campaign world synchronization updates shared fields but preserves character identity and inventory", () => {
  const character = { ...fresh("Party Member"), place: "village" as const, strength: 17, inventory: { ...fresh().inventory, herb: 9 } };
  const world = { ...fresh("Campaign Host"), place: "river-town" as const, day: 8, flags: ["river-crossing-restored"] };
  const merged = mergeCampaignSave(character, world);
  assert.equal(merged.name, "Party Member");
  assert.equal(merged.strength, 17);
  assert.equal(merged.inventory.herb, 9);
  assert.equal(merged.place, "river-town");
  assert.equal(merged.day, 8);
  assert.deepEqual(merged.flags, ["river-crossing-restored"]);
  assert.equal(pickCampaignWorld(world).place, "river-town");
});

test("campaign actions use the deterministic game engine and reject illegal travel", () => {
  const save = fresh("Party Member");
  const rejected = runCampaignAction(save, { type: "travel", place: "abandoned-mine" });
  assert.equal(rejected.ok, false);
  assert.equal(rejected.save, save);
  const accepted = runCampaignAction(save, { type: "travel", place: "forest" });
  assert.equal(accepted.ok, true);
  assert.equal(accepted.save.place, "forest");
});

test("turn rotation skips spectators and wraps to the first player", () => {
  const members = [
    { userId: "owner", role: "owner" as const, turnOrder: 0 },
    { userId: "spectator", role: "spectator" as const, turnOrder: 1 },
    { userId: "player-a", role: "player" as const, turnOrder: 2 },
    { userId: "player-b", role: "player" as const, turnOrder: 3 },
  ];
  assert.equal(nextTurnUserId(members, "owner"), "player-a");
  assert.equal(nextTurnUserId(members, "player-b"), "owner");
  assert.equal(nextTurnUserId([], "owner"), null);
});

test("presence is online only within the thirty-second heartbeat window", () => {
  const now = Date.now();
  assert.equal(isMemberOnline(new Date(now - 29_000), now), true);
  assert.equal(isMemberOnline(new Date(now - 31_000), now), false);
});

test("campaign action parsing rejects arbitrary client instructions", () => {
  assert.deepEqual(parseCampaignAction({ type: "travel", place: "river-town" }), { type: "travel", place: "river-town" });
  assert.deepEqual(parseCampaignAction({ type: "story-choice", storyId: "river-toll", choiceId: "fight" }), { type: "story-choice", storyId: "river-toll", choiceId: "fight" });
  assert.equal(parseCampaignAction({ type: "delete-database" }), null);
  assert.equal(parseCampaignAction({ type: "travel", place: "not-a-place" }), null);
  assert.equal(parseCampaignAction({ type: "gather", item: "gold-bar" }), null);
});
