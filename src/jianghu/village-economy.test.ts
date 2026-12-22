import assert from "node:assert/strict";
import testCase from "node:test";
import { instantiateVillage, WILLOWBANK_VILLAGE_TEMPLATE } from "./village-simulation";
import { simulateVillageEconomy, simulateVillageEconomicMonth, instantiateWillowbankShops, WILLOWBANK_ECONOMY_POLICY } from "./village-economy";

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
  assert.equal(result.ledger.workers, 44);
  assert.equal(result.ledger.population, village.population);
  assert.equal(result.ledger.treasuryAfter, result.ledger.treasuryBefore - result.ledger.wagesPaid + result.ledger.taxesCollected);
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
    households: village.households.map((household, index) => index === 0
      ? { ...household, population: 5, workers: 0, foodStores: 0, wealth: 100 }
      : { ...household, residentPersonIds: [], population: 0, workers: 0, foodStores: 0, wealth: 0 }),
    resources: village.resources.map((resource) => resource.speciesId === "rice" ? { ...resource, stock: 0 } : resource),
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
  assert.equal(result.ledger.foodPurchased, 10);
  assert.equal(result.state.resources.find((resource) => resource.speciesId === "rice")?.stock, strained.resources.find((resource) => resource.speciesId === "rice")!.stock);
  assert.equal(result.shops[0].inventory.rice, 0);
  assert.equal(result.shops[0].cash, result.ledger.foodPurchased * result.ledger.marketPrice);
});

testCase("unmet household food demand lowers village food security", () => {
  const village = instantiateVillage(WILLOWBANK_VILLAGE_TEMPLATE, "willowbank-shortage-test", "economy-seed");
  const starving = {
    ...village,
    households: village.households.map((household) => ({ ...household, foodStores: 0, wealth: 0 })),
    resources: village.resources.map((resource) => resource.speciesId === "rice" ? { ...resource, stock: 0 } : resource),
  };
  const result = simulateVillageEconomy(starving, [], {
    monthlyWagePerWorker: 0,
    taxRateBasisPoints: 0,
    foodUnitsPerPerson: 2,
    ricePrice: 3,
    reliefFoodUnits: 0,
  });
  assert.ok(result.ledger.foodShortage > 0);
  assert.ok(result.state.foodSecurity < starving.foodSecurity);
  assert.ok(result.state.stability < starving.stability);
});


testCase("Willowbank's canonical monthly economy advances ecology, public finance, shops and households together", () => {
  const village = instantiateVillage(WILLOWBANK_VILLAGE_TEMPLATE, "willowbank-canonical", "world-seed");
  const shops = instantiateWillowbankShops(village.id);
  const result = simulateVillageEconomicMonth(village, shops, WILLOWBANK_ECONOMY_POLICY);
  assert.equal(result.state.month, village.month + 1);
  assert.equal(result.state.population, village.population);
  assert.equal(result.ledger.population, 86 + (village.population - 86));
  assert.equal(result.ledger.workers, 44);
  assert.equal(result.state.households.reduce((sum, household) => sum + (household.population ?? household.residentPersonIds.length), 0), village.population);
  assert.equal(result.shops.length, 3);
  assert.ok(result.ledger.treasuryAfter >= 0);
  assert.equal(result.state.publicFoodStores, (village.publicFoodStores ?? 0) - result.ledger.reliefDistributed);
  assert.equal(result.monthlyReport.month, village.month + 1);
});

testCase("household credit is bounded and interest is recorded rather than creating unlimited money", () => {
  const village = instantiateVillage(WILLOWBANK_VILLAGE_TEMPLATE, "willowbank-credit", "credit-seed");
  const household = { ...village.households[0], population: 2, workers: 0, foodStores: 0, wealth: 0, debt: 0 };
  const constrained = {
    ...village,
    population: 2,
    households: [household],
    resources: village.resources.map((resource) => resource.speciesId === "rice" ? { ...resource, stock: 0 } : resource),
    treasury: 0,
    publicFoodStores: 0,
  };
  const result = simulateVillageEconomy(constrained, [
    { id: "rice-market", ownerHouseholdId: household.id, inventory: { rice: 10 }, cash: 0, prices: { rice: 3 } },
  ], {
    monthlyWagePerWorker: 0,
    taxRateBasisPoints: 0,
    foodUnitsPerPerson: 2,
    ricePrice: 3,
    reliefFoodUnits: 0,
    creditLimitPerHousehold: 6,
    monthlyDebtInterestBasisPoints: 200,
  });
  assert.equal(result.ledger.debtIssued, 6);
  assert.equal(result.state.households[0].debt, 6);
  assert.equal(result.ledger.foodPurchased, 2);
  assert.equal(result.ledger.foodShortage, 2);
  assert.equal(result.ledger.householdsInDefault, 0);
});
