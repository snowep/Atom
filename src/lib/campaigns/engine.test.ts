import assert from "node:assert/strict";
import test from "node:test";
import { fresh } from "../../jianghu/engine";
import { campaignEncounterByPlace } from "./encounters";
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

test("campaign world merge deep-clones nested world fields before exposing the merged save", () => {
  const character = fresh("Party Member");
  const world = fresh("Campaign Host");
  const originalTitle = world.journal[0]?.title;

  const merged = mergeCampaignSave(character, world);

  assert.notEqual(merged.worldEvents, world.worldEvents);
  assert.notEqual(merged.journal, world.journal);
  assert.notEqual(merged.journal[0], world.journal[0]);
  assert.notEqual(merged.territories, world.territories);

  if (merged.journal[0]) merged.journal[0].title = "Mutated merged journal";
  assert.equal(world.journal[0]?.title, originalTitle);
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
  assert.deepEqual(parseCampaignAction({ type: "start-combat", enemy: "River Thug" }), { type: "start-combat", enemy: "River Thug" });
  assert.deepEqual(parseCampaignAction({ type: "combat-turn", move: "guard" }), { type: "combat-turn", move: "guard" });
  assert.equal(parseCampaignAction({ type: "start-combat", enemy: "Unknown Enemy" }), null);
  assert.deepEqual(parseCampaignAction({ type: "interact-npc", npc: "caravan-scout", interaction: "rumor" }), { type: "interact-npc", npc: "caravan-scout", interaction: "rumor" });
  assert.deepEqual(parseCampaignAction({ type: "accept-quest", questId: "disciple-training" }), { type: "accept-quest", questId: "disciple-training" });
  assert.equal(parseCampaignAction({ type: "interact-npc", npc: "unknown", interaction: "talk" }), null);
});

test("shared combat is deterministic and can be resolved through validated campaign actions", () => {
  const save = { ...fresh("Party Fighter"), place: "river-town" as const, strength: 100, constitution: 100, health: 480, stamina: 100 };
  const started = runCampaignAction(save, { type: "start-combat", enemy: "River Thug" });
  assert.equal(started.ok, true);
  assert.equal(started.save.combat?.enemy, "River Thug");
  const attacked = runCampaignAction(started.save, { type: "combat-turn", move: "attack" });
  assert.equal(attacked.ok, true);
  assert.ok(attacked.save.combat === null || attacked.save.combat.enemy === "River Thug");
});

test("campaign parser exposes free activities and contextual NPC dialogue with strict validation", () => {
  assert.deepEqual(parseCampaignAction({ type: "read", subject: "poem" }), { type: "read", subject: "poem" });
  assert.deepEqual(parseCampaignAction({ type: "play-animal" }), { type: "play-animal" });
  assert.deepEqual(parseCampaignAction({ type: "hunt" }), { type: "hunt" });
  assert.deepEqual(parseCampaignAction({ type: "follow-npc", npc: "caravan-scout" }), { type: "follow-npc", npc: "caravan-scout" });
  assert.deepEqual(parseCampaignAction({ type: "dialogue", npc: "herbalist", context: { topic: "personal", intent: "ask" } }), { type: "dialogue", npc: "herbalist", context: { topic: "personal", intent: "ask" } });
  assert.equal(parseCampaignAction({ type: "dialogue", npc: "unknown", context: { topic: "personal", intent: "ask" } }), null);
  assert.equal(parseCampaignAction({ type: "dialogue", npc: "herbalist", context: { topic: "system", intent: "ask" } }), null);
  assert.equal(parseCampaignAction({ type: "practice", skill: "invented-skill" }), null);
});

test("free activities execute through the campaign action boundary without quest acceptance", () => {
  const save = fresh("Roadside Reader");
  const result = runCampaignAction(save, { type: "read", subject: "poem" });
  assert.equal(result.ok, true);
  assert.equal(result.save.completed.length, 0);
  assert.ok(result.save.flags.includes("free-reading:village:poem"));
});

test("contextual dialogue is resolved through the campaign action boundary", () => {
  const save = fresh("Polite Visitor");
  const result = runCampaignAction(save, { type: "dialogue", npc: "herbalist", context: { topic: "greeting", intent: "ask" } });
  assert.equal(result.ok, true);
  assert.match(result.message, /Mei/);
});

test("campaign encounter data maps supported locations to canonical enemies", () => {
  assert.equal(campaignEncounterByPlace.forest, "Bamboo Bandit");
  assert.equal(campaignEncounterByPlace["river-town"], "River Thug");
  assert.equal(campaignEncounterByPlace.village, undefined);
});
