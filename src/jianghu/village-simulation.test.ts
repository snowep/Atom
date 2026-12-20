import { regionOnePeople } from "./npc-society";
import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceVillageMonth,
  KINGDOM_AUTHORITY_HIERARCHIES,
  validateMartialPowerProfile,
  instantiateVillage,
  harvestVillageResource,
  validateAuthorityHierarchy,
  validateVillageHouseholds,
  WILLOWBANK_VILLAGE_TEMPLATE,
} from "./village-simulation";

test("Willowbank template creates isolated village instances with stable unique IDs", () => {
  const first = instantiateVillage(WILLOWBANK_VILLAGE_TEMPLATE, "willowbank-a", "seed");
  const second = instantiateVillage(WILLOWBANK_VILLAGE_TEMPLATE, "willowbank-b", "seed");
  assert.notEqual(first.id, second.id);
  assert.notEqual(first.households[0].id, second.households[0].id);
  assert.notEqual(first.resources[0].id, second.resources[0].id);
  first.households[0] = { ...first.households[0], residentPersonIds: [...first.households[0].residentPersonIds, "new-person"] };
  assert.equal(second.households[0].residentPersonIds.includes("new-person"), false);
  assert.notEqual(first.population, second.population);
});

test("village authority chains keep civil, sect and military jurisdictions separate", () => {
  const errors = validateAuthorityHierarchy(WILLOWBANK_VILLAGE_TEMPLATE.authorities);
  assert.deepEqual(errors, []);
  const invalid = [
    { id: "civil", title: "Head", domain: "civil" as const, jurisdiction: "village", responsibilities: [] },
    { id: "sect", title: "Elder", domain: "sect" as const, parentId: "civil", jurisdiction: "sect", responsibilities: [] },
  ];
  assert.ok(validateAuthorityHierarchy(invalid).some((error) => error.includes("across authority domains")));
});

test("corruption, famine, sect attacks and bandits degrade village conditions", () => {
  const village = instantiateVillage(WILLOWBANK_VILLAGE_TEMPLATE, "willowbank", "crisis-seed");
  const result = advanceVillageMonth(village, {
    "corrupt-officials": 70,
    "excessive-taxation": 65,
    famine: 80,
    "sect-attack": 60,
    banditry: 55,
    "unsafe-roads": 70,
  });
  assert.ok(result.state.prosperity < village.prosperity);
  assert.ok(result.state.publicTrust < village.publicTrust);
  assert.ok(result.state.safety < village.safety);
  assert.ok(result.state.foodSecurity < village.foodSecurity);
  assert.ok(result.report.activeThreats.includes("sect-attack"));
});

test("fair leadership, harvests, trade and relief improve a struggling village", () => {
  const village = {
    ...instantiateVillage(WILLOWBANK_VILLAGE_TEMPLATE, "willowbank", "recovery-seed"),
    prosperity: 20,
    publicTrust: 25,
    safety: 30,
    foodSecurity: 15,
  };
  const result = advanceVillageMonth(village, {
    harvestQuality: 90,
    tradeAccess: 85,
    leadershipQuality: 95,
    reliefAid: 80,
    securitySupport: 90,
  });
  assert.ok(result.state.prosperity > village.prosperity);
  assert.ok(result.state.publicTrust > village.publicTrust);
  assert.ok(result.state.safety > village.safety);
  assert.ok(result.state.foodSecurity > village.foodSecurity);
});

test("monthly simulation is deterministic and rejects invalid pressure", () => {
  const village = instantiateVillage(WILLOWBANK_VILLAGE_TEMPLATE, "willowbank", "determinism");
  const input = { banditry: 23, "unsafe-roads": 12, tradeAccess: 45, harvestQuality: 70 };
  assert.deepEqual(advanceVillageMonth(village, input), advanceVillageMonth(village, input));
  assert.throws(() => advanceVillageMonth(village, { famine: 101 }), /integers from 0 to 100/);
});


test("kingdom civil, sect and military ladders are complete and remain independent", () => {
  for (const hierarchy of Object.values(KINGDOM_AUTHORITY_HIERARCHIES)) {
    assert.deepEqual(validateAuthorityHierarchy(hierarchy), []);
  }
  assert.equal(KINGDOM_AUTHORITY_HIERARCHIES.civil[0].title, "Monarch / Sovereign");
  assert.equal(KINGDOM_AUTHORITY_HIERARCHIES.sect[0].title, "Sect Master");
  assert.equal(KINGDOM_AUTHORITY_HIERARCHIES.military[0].title, "Sovereign Command Authority");
  assert.ok(validateMartialPowerProfile({
    cultivationRealmId: "third-tier-warrior",
    realmTier: 3,
    combatMastery: 45,
    techniqueMastery: 32,
    equipmentQuality: 20,
    injured: false,
  }).length === 0);
  assert.ok(validateMartialPowerProfile({
    cultivationRealmId: "third-tier-warrior",
    realmTier: 101,
    combatMastery: 45,
    techniqueMastery: 32,
    equipmentQuality: 20,
    injured: false,
  }).length > 0);
});


test("Willowbank herb populations use seasonal ecology and clone independently", () => {
  const first = instantiateVillage(WILLOWBANK_VILLAGE_TEMPLATE, "herb-village-a", "herb-seed");
  const second = instantiateVillage(WILLOWBANK_VILLAGE_TEMPLATE, "herb-village-b", "herb-seed");
  const before = first.resources.find((resource) => resource.speciesId === "moon-herb")!;
  const after = advanceVillageMonth(first).state.resources.find((resource) => resource.speciesId === "moon-herb")!;
  assert.equal(after.plantPopulation?.lastGrowthTick, 1);
  assert.equal(second.resources.find((resource) => resource.speciesId === "moon-herb")?.plantPopulation?.lastGrowthTick, 0);
  assert.ok(after.stock >= before.stock);
});


test("Willowbank deer and river fish populations react to habitat and hunting pressure", () => {
  const village = instantiateVillage(WILLOWBANK_VILLAGE_TEMPLATE, "wildlife-village", "wildlife-seed");
  const deer = village.resources.find((resource) => resource.speciesId === "mountain-deer")!;
  const hunted = advanceVillageMonth(village, { huntingPressure: 100 }).state.resources.find((resource) => resource.speciesId === "mountain-deer")!;
  assert.ok(hunted.stock < deer.stock);
  assert.equal(hunted.faunaPopulation?.lastGrowthMonth, 1);
  const fish = village.resources.find((resource) => resource.speciesId === "river-carp")!;
  const next = advanceVillageMonth(village).state.resources.find((resource) => resource.speciesId === "river-carp")!;
  assert.equal(next.faunaEnvironment?.habitat, "river");
  assert.ok(next.stock >= fish.stock);
});


test("Willowbank households resolve to canonical stable NPC person IDs", () => {
  assert.deepEqual(validateVillageHouseholds(WILLOWBANK_VILLAGE_TEMPLATE.households, regionOnePeople), []);
  const invalid = [
    { id: "a", residentPersonIds: ["lin-hao"], wealth: 1, foodStores: 1, occupation: "farm" },
    { id: "b", residentPersonIds: ["lin-hao", "missing-person"], wealth: 1, foodStores: 1, occupation: "trade" },
  ];
  const errors = validateVillageHouseholds(invalid, regionOnePeople);
  assert.ok(errors.some((error) => error.includes("more than one household")));
  assert.ok(errors.some((error) => error.includes("unknown person")));
});


test("village herb and wildlife harvesting deplete the same populations used by ecology", () => {
  const village = instantiateVillage(WILLOWBANK_VILLAGE_TEMPLATE, "harvest-village", "harvest-seed");
  const herb = village.resources.find((resource) => resource.speciesId === "moon-herb")!;
  const deer = village.resources.find((resource) => resource.speciesId === "mountain-deer")!;
  const afterHerb = harvestVillageResource(village, herb.id, 2);
  const afterDeer = harvestVillageResource(afterHerb, deer.id, 1);
  assert.equal(afterHerb.resources.find((resource) => resource.id === herb.id)?.stock, herb.stock - 2);
  assert.equal(afterDeer.resources.find((resource) => resource.id === deer.id)?.stock, deer.stock - 1);
  assert.equal(village.resources.find((resource) => resource.id === herb.id)?.stock, herb.stock);
  assert.throws(() => harvestVillageResource(village, herb.id, herb.stock + 1), /Insufficient/);
});

test("village households reject travelling NPCs and mismatched canonical household IDs", () => {
  const errors = validateVillageHouseholds([
    { id: "lin-household", residentPersonIds: ["duan-kai"], wealth: 1, foodStores: 1, occupation: "trade" },
  ], regionOnePeople);
  assert.ok(errors.some((error) => error.includes("not an active resident")));
  assert.ok(errors.some((error) => error.includes("belongs to household")));
});
