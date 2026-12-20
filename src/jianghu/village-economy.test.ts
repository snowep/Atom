import assert from "node:assert/strict";
import testCase from "node:test";
import { instantiateVillage, WILLOWBANK_VILLAGE_TEMPLATE } from "./village-simulation";
import { simulateVillageEconomy } from "./village-economy";

testCase("village economy pays wages, collects bounded taxes and consumes household food", () => {
  const village = instantiateVillage(WILLOWBANK_VILLAGE_TEMPLATE, "willowbank-economy-test", "economy-seed");
  const result = simulateVillageEconomy(village, [
    { id: "village-rice-shop", ownerHouseholdId: village.households[0].id, inventory: { rice: 20 }, cash: 100 },
  ], {
    monthlyWagePerWorker: 4,
    taxRateBasisPoints: 500,
    foodUnitsPerPerson: 2,
    ricePrice: 3,
    reliefFoodUnits: 2,
  });
  assert.ok(result.ledger.wagesPaid >= 0);
  assert.ok(result.ledger.taxesCollected >= 0);
  assert.ok(result.ledger.foodConsumed > 0);
  assert.equal(result.ledger.reliefDistributed, 2);
  assert.equal(result.state.month, village.month);
  assert.notEqual(result.state.households, village.households);
  assert.equal(village.households[0].wealth, 42);
});

testCase("village economy rejects invalid tax and missing rice supply", () => {
  const village = instantiateVillage(WILLOWBANK_VILLAGE_TEMPLATE, "willowbank-economy-invalid", "economy-seed");
  assert.throws(() => simulateVillageEconomy(village, [], {
    monthlyWagePerWorker: 1, taxRateBasisPoints: 10_001, foodUnitsPerPerson: 1, ricePrice: 1, reliefFoodUnits: 0,
  }), /cannot exceed/);
  const withoutRice = { ...village, resources: village.resources.filter((resource) => resource.speciesId !== "rice") };
  assert.throws(() => simulateVillageEconomy(withoutRice, [], {
    monthlyWagePerWorker: 1, taxRateBasisPoints: 0, foodUnitsPerPerson: 1, ricePrice: 1, reliefFoodUnits: 0,
  }), /requires a rice resource/);
});

testCase("households buy rice when stored food and relief cannot meet monthly needs", () => {
  const village = instantiateVillage(WILLOWBANK_VILLAGE_TEMPLATE, "willowbank-rice-test", "economy-seed");
  const strained = {
    ...village,
    households: village.households.map((household, index) => index === 0 ? { ...household, foodStores: 0, wealth: 100 } : household),
  };
  const result = simulateVillageEconomy(strained, [
    { id: "rice-shop", ownerHouseholdId: strained.households[0].id, inventory: { rice: 10 }, cash: 0 },
  ], {
    monthlyWagePerWorker: 4,
    taxRateBasisPoints: 500,
    foodUnitsPerPerson: 2,
    ricePrice: 3,
    reliefFoodUnits: 0,
  });
  assert.equal(result.ledger.foodPurchased, 4);
  assert.equal(result.state.resources.find((resource) => resource.speciesId === "rice")?.stock, village.resources.find((resource) => resource.speciesId === "rice")!.stock - 4);
  assert.equal(result.shops[0].inventory.rice, 6);
  assert.equal(result.shops[0].cash, 12);
});

testCase("unmet household food demand lowers village food security", () => {
  const village = instantiateVillage(WILLOWBANK_VILLAGE_TEMPLATE, "willowbank-shortage-test", "economy-seed");
  const starving = {
    ...village,
    households: village.households.map((household, index) => index === 0 ? { ...household, foodStores: 0, wealth: 0 } : household),
    resources: village.resources.map((resource) => resource.speciesId === "rice" ? { ...resource, stock: 0 } : resource),
  };
  const result = simulateVillageEconomy(starving, [], {
    monthlyWagePerWorker: 0,
    taxRateBasisPoints: 0,
    foodUnitsPerPerson: 2,
    ricePrice: 3,
    reliefFoodUnits: 0,
  });
  assert.equal(result.ledger.foodShortage, 4);
  assert.ok(result.state.foodSecurity < starving.foodSecurity);
  assert.ok(result.state.stability < starving.stability);
});
