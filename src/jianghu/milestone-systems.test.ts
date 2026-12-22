import assert from "node:assert/strict";
import test from "node:test";
import { action, combatTurn, fresh, npcCatalog, npcsAtLocation, restore, startCombat } from "./engine";
import {
  acceptDynamicQuest,
  claimDynamicQuest,
  getDynamicQuestOffers,
  getFactionRankSnapshot,
  getNpcConversationChoices,
  getTerritoryGovernance,
  getUnlockableContent,
  performCombatFeint,
  presentNpcDialogueResult,
  resolveNpcConversationChoice,
  unlockPlayerPath,
} from "./milestone-systems";

test("faction rank thresholds derive from persisted faction reputation", () => {
  const save = fresh();
  assert.equal(getFactionRankSnapshot(save)?.rank, "Wanderer");
  save.factionReputation.independent = 30;
  const rank = getFactionRankSnapshot(save);
  assert.equal(rank?.rank, "Known Wanderer");
  assert.equal(rank?.nextRank, "Renowned Independent");
  assert.equal(rank?.progressToNext, 40);
  assert.equal(rank?.progressPercent, 0);
  save.factionReputation.independent = 50;
  assert.equal(getFactionRankSnapshot(save)?.progressPercent, 50);
});

test("territorial governance view is derived from current territory controllers and pressure", () => {
  const save = fresh();
  save.territories.forest.pressure = 75;
  save.territories.forest.contested = true;
  const forest = getTerritoryGovernance(save).find((entry) => entry.id === "forest");
  assert.equal(forest?.pressure, 75);
  assert.equal(forest?.contested, true);
  assert.equal(forest?.controller, "Willowbank Village");
});

test("NPC conversations expose responses and persist rumour consequences", () => {
  const save = fresh();
  const options = getNpcConversationChoices(save, "herbalist");
  assert.ok(options.some((option) => option.id === "rumour" && option.label === "Ask for a rumour"));
  assert.ok(!options.some((option) => option.id === "personal"));
  const result = resolveNpcConversationChoice(save, "herbalist", "rumour");
  assert.ok(result.result.text.length > 0);
  assert.ok(result.save.flags.includes("heard-rumor:herbalist"));
  assert.ok(result.save.npcStates.herbalist.memories.some((memory) => memory.startsWith("dialogue:")));
});

test("successful Insight reveals only the NPC registry's authored motivation", () => {
  const save = fresh();
  let successfulSeed = 1;
  for (; successfulSeed < 1000; successfulSeed += 1) {
    const candidate = { ...save, seed: successfulSeed };
    const result = resolveNpcConversationChoice(candidate, "herbalist", "insight");
    if (result.check?.success) {
      assert.match(result.result.text, /Keep Willowbank's people alive/);
      assert.ok(result.save.flags.includes("heard-rumor:herbalist") === false);
      return;
    }
  }
  assert.fail("Could not find a deterministic successful Insight seed.");
});


test("NPC conversation choices do not reveal a concealed name or occupation", () => {
  const base = fresh();
  let save: typeof base | null = null;
  for (let hour = 0; hour < 24; hour += 1) {
    const candidate = {
      ...base,
      place: "mountain-pass" as const,
      hour,
      flags: [...base.flags, "heavenly-demon-recognition-40"],
    };
    if (npcsAtLocation(candidate).some((person) => person.id === "black-veil-envoy")) {
      save = candidate;
      break;
    }
  }
  assert.ok(save);
  const npc = npcCatalog["black-veil-envoy"];
  const choices = getNpcConversationChoices(save, "black-veil-envoy");
  assert.ok(choices.length > 0);
  for (const choice of choices) {
    const resolution = resolveNpcConversationChoice(save, "black-veil-envoy", choice.id);
    const visible = presentNpcDialogueResult(save, "black-veil-envoy", resolution.result);
    assert.equal(visible.text.includes(npc.name), false);
    assert.equal(visible.text.includes(npc.role), false);
  }
  assert.equal(save.flags.includes("npc-name-known:black-veil-envoy"), false);
  assert.equal(save.flags.includes("npc-occupation-known:black-veil-envoy"), false);
});

test("dynamic NPC trust requests persist through save restoration and require the objective", () => {
  const save = fresh("Request Tester");
  const id = "npc-trust:herbalist" as const;
  assert.ok(getDynamicQuestOffers(save).some((offer) => offer.id === id && offer.status === "available"));
  const accepted = acceptDynamicQuest(save, id);
  assert.equal(accepted.ok, true);
  assert.equal(claimDynamicQuest(accepted.save, id).ok, false);
  const traveled = action(accepted.save, { type: "travel", place: "forest" });
  assert.ok(getDynamicQuestOffers(traveled.save).some((offer) => offer.id === id && offer.status === "accepted"));
  const restored = restore(JSON.stringify(traveled.save));
  assert.ok(restored);
  restored.npcStates.herbalist.trust = 10;
  const claimed = claimDynamicQuest(restored, id);
  assert.equal(claimed.ok, true);
  assert.equal(claimed.save.coins, restored.coins + 20);
  assert.ok(!getDynamicQuestOffers(claimed.save).some((offer) => offer.id === id));
});

test("dynamic territory requests complete only after measurable stability improves", () => {
  const save = fresh();
  save.territories.forest.pressure = 65;
  const id = "territory-stability:forest" as const;
  const available = getDynamicQuestOffers(save).find((offer) => offer.id === id);
  assert.equal(available?.progress, 0);
  assert.equal(available?.target, 5);
  const accepted = acceptDynamicQuest(save, id);
  assert.equal(accepted.ok, true);
  assert.equal(claimDynamicQuest(accepted.save, id).ok, false);
  const inProgress = getDynamicQuestOffers(accepted.save).find((offer) => offer.id === id);
  assert.equal(inProgress?.progress, 0);
  assert.equal(inProgress?.target, 5);
  accepted.save.territories.forest.pressure = 60;
  const ready = getDynamicQuestOffers(accepted.save).find((offer) => offer.id === id);
  assert.equal(ready?.progress, 5);
  assert.equal(ready?.target, 5);
  assert.equal(ready?.status, "ready");
  const claimed = claimDynamicQuest(accepted.save, id);
  assert.equal(claimed.ok, true);
  assert.equal(claimed.save.coins, accepted.save.coins + 30);
});

test("content unlocks use the persisted profile and change the active path", () => {
  const save = fresh();
  const content = getUnlockableContent(save);
  assert.equal(content.classes.find((entry) => entry.id === "sword-disciple")?.unlocked, true);
  assert.equal(content.classes.find((entry) => entry.id === "heavenly-doctor")?.unlocked, false);
  const adopted = unlockPlayerPath(save, "class", "iron-body");
  assert.equal(adopted.ok, true);
  assert.equal(adopted.save.classId, "iron-body");
  assert.ok(adopted.save.techniques.includes("Iron Palm"));
  const profession = unlockPlayerPath(save, "profession", "blacksmith");
  assert.equal(profession.ok, true);
  assert.ok(profession.save.professionIds.includes("blacksmith"));
});

test("Feint is a once-per-round bonus action and a successful check grants attack advantage", () => {
  const started = startCombat({ ...fresh(), health: 1000 }, "Bamboo Bandit").save;
  let successful: ReturnType<typeof performCombatFeint> | null = null;
  for (let seed = 1; seed < 1000; seed += 1) {
    const candidate = { ...started, seed };
    const result = performCombatFeint(candidate);
    if (result.check?.success) {
      successful = result;
      break;
    }
  }
  assert.ok(successful);
  assert.equal(successful.ok, true);
  const encounterId = successful.save.progress["combat-encounter-id"];
  assert.ok(encounterId);
  assert.ok(successful.save.flags.includes(`combat-advantage-next-attack:${encounterId}:1`));
  const second = performCombatFeint(successful.save);
  assert.equal(second.ok, false);
  assert.match(second.message, /already been used/);
  const attack = combatTurn(successful.save, "attack");
  assert.equal(attack.ok, true);
  assert.equal("attack" in attack ? attack.attack?.mode : undefined, "advantage");
});

test("a failed Feint still spends the bonus action without granting advantage", () => {
  const started = startCombat({ ...fresh(), health: 1000, charisma: 0 }, "Bamboo Bandit").save;
  let failed: ReturnType<typeof performCombatFeint> | null = null;
  for (let seed = 1; seed < 1000; seed += 1) {
    const candidate = { ...started, seed };
    const result = performCombatFeint(candidate);
    if (result.check && !result.check.success) {
      failed = result;
      break;
    }
  }
  assert.ok(failed);
  assert.equal(failed.ok, true);
  const encounterId = failed.save.progress["combat-encounter-id"];
  assert.ok(encounterId);
  assert.equal(failed.save.flags.includes(`combat-advantage-next-attack:${encounterId}:1`), false);
  assert.equal(performCombatFeint(failed.save).ok, false);
});

test("cultivation advances persistent realm stages and survives save restoration", () => {
  let save = fresh("Cultivator");
  for (let index = 0; index < 9; index += 1) {
    const result = action({ ...save, stamina: 100, qi: 20 }, { type: "cultivate" });
    assert.equal(result.ok, true);
    save = result.save;
  }
  assert.equal(save.cultivationRealmId, "third-rate-warrior");
  assert.equal(save.cultivationStage, 2);
  assert.equal(save.progress["cultivation-profile-xp"], "8");
  const restored = restore(JSON.stringify(save));
  assert.ok(restored);
  assert.equal(restored.cultivationStage, 2);
  assert.equal(getUnlockableContent(restored).cultivationProgress, 8);
  assert.equal(getUnlockableContent(restored).cultivationXpToNextStage, 92);
});

test("a new encounter receives a fresh bonus action after an earlier encounter", () => {
  const first = startCombat({ ...fresh(), health: 1000 }, "Bamboo Bandit");
  const firstFeint = performCombatFeint(first.save);
  assert.equal(firstFeint.ok, true);
  const firstId = firstFeint.save.progress["combat-encounter-id"];
  assert.ok(firstId);
  assert.equal(performCombatFeint(firstFeint.save).ok, false);

  const retreated = combatTurn(firstFeint.save, "flee");
  assert.equal(retreated.ok, true);
  const second = startCombat(retreated.save, "Bamboo Bandit");
  assert.equal(second.ok, true);
  const secondId = second.save.progress["combat-encounter-id"];
  assert.ok(secondId);
  assert.notEqual(secondId, firstId);
  const secondFeint = performCombatFeint(second.save);
  assert.equal(secondFeint.ok, true);
  assert.equal(secondFeint.save.progress[`combat-bonus-used:${secondId}:1`], "1");
});
