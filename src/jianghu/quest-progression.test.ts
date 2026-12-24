import assert from "node:assert/strict";
import test from "node:test";
import {
  action,
  acceptQuest,
  begin,
  claimQuest,
  combatTurn,
  craftItem,
  decide,
  fresh,
  questDefinitions,
  startCombat,
  type QuestId,
  type Save,
  type Place,
} from "./engine";

function acceptAtBoard(save: Save, id: QuestId): Save {
  const accepted = acceptQuest({ ...save, place: "market" }, id);
  assert.equal(accepted.ok, true, "Quest should be accepted: " + id);
  return accepted.save;
}

function finishQuest(save: Save, id: QuestId): Save {
  assert.equal(save.quests[id].progress, questDefinitions[id].target, "Quest objective should be complete: " + id);
  const claimed = claimQuest(save, id);
  assert.equal(claimed.ok, true, "Quest reward should be claimable: " + id);
  assert.equal(claimed.save.quests[id].claimed, true);
  return claimed.save;
}

function travel(save: Save, destination: Place): Save {
  const result = action(save, { type: "travel", place: destination });
  assert.equal(result.ok, true, "Travel should work: " + save.place + " -> " + destination);
  return result.save;
}

function winSparring(save: Save): Save {
  for (let encounter = 0; encounter < 2; encounter += 1) {
    const started = startCombat(save, "Outer Disciple");
    assert.equal(started.ok, true, "Outer Disciple sparring encounter should start");
    save = started.save;
    let turns = 0;
    while (save.combat && turns < 12) {
      const result = combatTurn(save, "attack");
      assert.equal(result.ok, true, "Sparring attack should resolve");
      save = result.save;
      turns += 1;
    }
    assert.equal(save.combat, null, "Outer Disciple should be defeated within 12 turns");
    assert.equal(save.quests["sect-duel"].progress, encounter + 1);
  }
  return save;
}

test("all six quest contracts progress through gameplay actions and rewards", () => {
  let save = fresh("Quest Progression Audit");
  save.seed = 13353;
  save = acceptAtBoard(save, "herbalist-supply");
  save.place = "forest";

  // Four deterministic successful foraging actions: three satisfy the contract,
  // and the fourth supplies the two Healing Pills required by the next contract.
  for (let index = 0; index < 4; index += 1) {
    const gathered = action(save, { type: "gather", item: "herb" });
    assert.equal(gathered.ok, true, "Herb gathering should succeed on attempt " + (index + 1));
    save = gathered.save;
  }
  assert.equal(save.inventory.herb, 4);
  assert.equal(save.quests["herbalist-supply"].progress, questDefinitions["herbalist-supply"].target);
  save = finishQuest(save, "herbalist-supply");

  save.place = "market";
  save = acceptAtBoard(save, "herbalist-brew");
  for (let index = 0; index < 2; index += 1) {
    const crafted = craftItem(save, "healingPill");
    assert.equal(crafted.ok, true, "Healing Pill crafting should succeed");
    save = crafted.save;
  }
  assert.equal(save.inventory.healingPill, 2);
  save = finishQuest(save, "herbalist-brew");

  save.place = "market";
  save = acceptAtBoard(save, "disciple-training");
  for (let index = 0; index < 3; index += 1) {
    const trained = action(save, { type: "train" });
    assert.equal(trained.ok, true, "Martial training should succeed");
    save = trained.save;
  }
  assert.equal(save.trainingSessions, 3);
  save = finishQuest(save, "disciple-training");

  save.place = "market";
  save = acceptAtBoard(save, "sect-duel");
  save = travel(save, "village");
  save = travel(save, "forest");
  save = travel(save, "valley");
  save = travel(save, "sect");
  save.strength = 200;
  save.health = 1_000;
  save.stamina = 1_000;
  save = winSparring(save);
  save = finishQuest(save, "sect-duel");

  save.place = "market";
  save = acceptAtBoard(save, "shrine-survey");
  save = travel(save, "village");
  save = travel(save, "forest");
  save = travel(save, "shrine");
  assert.equal(save.quests["shrine-survey"].progress, 1);
  save = finishQuest(save, "shrine-survey");

  save = travel(save, "forest");
  save = travel(save, "village");
  save = travel(save, "market");
  save = acceptAtBoard(save, "shrine-inscription");
  const started = begin(save, "moon");
  assert.equal(started.ok, true, "Moon Shrine story should begin at the market");
  save = started.save;
  const memorized = decide(save, "moon", "memorize");
  assert.equal(memorized.ok, true);
  save = travel(memorized.save, "village");
  save = travel(save, "forest");
  save = travel(save, "shrine");
  const studied = decide(save, "moon", "study");
  assert.equal(studied.ok, true, "Studying the Longmen inscription should resolve");
  save = studied.save;
  assert.ok(save.flags.includes("studied-inscription"));
  assert.equal(save.quests["shrine-inscription"].progress, 1);
  save = finishQuest(save, "shrine-inscription");

  for (const id of Object.keys(questDefinitions) as QuestId[]) {
    assert.equal(save.quests[id].claimed, true, "Every contract should be claimed: " + id);
  }
});

test("both Longmen inscription choices advance and reward the inscription contract", () => {
  for (const choice of ["study", "copy"] as const) {
    const save = fresh("Inscription " + choice);
    save.place = "market";
    save.quests["shrine-survey"] = { accepted: true, progress: 1, claimed: true };
    const accepted = acceptQuest(save, "shrine-inscription");
    assert.equal(accepted.ok, true);
    const started = begin(accepted.save, "moon");
    assert.equal(started.ok, true);
    const rumor = decide(started.save, "moon", "memorize");
    assert.equal(rumor.ok, true);
    const atShrine = travel(travel(rumor.save, "village"), "forest");
    const atLongmen = travel(atShrine, "shrine");
    const outcome = decide(atLongmen, "moon", choice);
    assert.equal(outcome.ok, true);
    assert.equal(outcome.save.quests["shrine-inscription"].progress, 1);
    assert.ok(outcome.save.flags.includes(choice === "study" ? "studied-inscription" : "copied-inscription"));
    const claimed = finishQuest(outcome.save, "shrine-inscription");
    assert.equal(claimed.quests["shrine-inscription"].claimed, true);
    assert.ok(claimed.coins > save.coins);
  }
});
