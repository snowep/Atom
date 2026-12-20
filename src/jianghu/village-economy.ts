import type { VillageState } from "./village-simulation";

export type VillageEconomyPolicy = {
  monthlyWagePerWorker: number;
  taxRateBasisPoints: number;
  foodUnitsPerPerson: number;
  ricePrice: number;
  reliefFoodUnits: number;
};

export type VillageShop = {
  id: string;
  ownerHouseholdId: string;
  inventory: Record<string, number>;
  cash: number;
};

export type VillageEconomyLedger = {
  month: number;
  wagesPaid: number;
  taxesCollected: number;
  foodConsumed: number;
  foodPurchased: number;
  foodShortage: number;
  reliefDistributed: number;
  householdWealthDelta: number;
  marketPrice: number;
  foodSecurityDelta: number;
};

export type VillageEconomyResult = {
  state: VillageState;
  shops: VillageShop[];
  ledger: VillageEconomyLedger;
};

const assertInteger = (value: number, label: string, min = 0): void => {
  if (!Number.isSafeInteger(value) || value < min) throw new Error(`${label} must be a safe integer greater than or equal to ${min}.`);
};

/** Deterministic household economy step. Values are integer units; no floating-point currency is used. */
export function simulateVillageEconomy(
  state: VillageState,
  shops: readonly VillageShop[],
  policy: VillageEconomyPolicy,
): VillageEconomyResult {
  assertInteger(policy.monthlyWagePerWorker, "Monthly wage");
  assertInteger(policy.taxRateBasisPoints, "Tax rate");
  assertInteger(policy.foodUnitsPerPerson, "Food need");
  assertInteger(policy.ricePrice, "Rice price", 1);
  assertInteger(policy.reliefFoodUnits, "Relief food");
  if (policy.taxRateBasisPoints > 10_000) throw new Error("Tax rate cannot exceed 10000 basis points.");
  const rice = state.resources.find((resource) => resource.kind === "crop" && resource.speciesId === "rice");
  if (!rice) throw new Error("Village economy requires a rice resource.");
  const shopIds = new Set<string>();
  for (const shop of shops) {
    if (!shop.id.trim() || shopIds.has(shop.id)) throw new Error(`Shop ID is empty or duplicated: ${shop.id}`);
    shopIds.add(shop.id);
    if (!state.households.some((household) => household.id === shop.ownerHouseholdId)) throw new Error(`Shop ${shop.id} has an unknown owner household.`);
    assertInteger(shop.cash, `Shop ${shop.id} cash`);
    for (const quantity of Object.values(shop.inventory)) assertInteger(quantity, `Shop ${shop.id} inventory`);
  }

  let wagesPaid = 0;
  let taxesCollected = 0;
  let foodConsumed = 0;
  let foodPurchased = 0;
  let foodShortage = 0;
  let totalFoodNeed = 0;
  let householdWealthDelta = 0;
  let reliefRemaining = policy.reliefFoodUnits;
  let riceStock = rice.stock;
  const nextShops = shops.map((shop) => ({ ...shop, inventory: { ...shop.inventory } }));
  const nextHouseholds = state.households.map((household) => {
    const residents = household.residentPersonIds.length;
    const workers = Math.max(0, residents - (residents > 0 ? 1 : 0));
    const wages = workers * policy.monthlyWagePerWorker;
    const tax = Math.floor((household.wealth + wages) * policy.taxRateBasisPoints / 10_000);
    wagesPaid += wages;
    taxesCollected += tax;
    let wealth = household.wealth + wages - tax;
    const need = residents * policy.foodUnitsPerPerson;
    totalFoodNeed += need;
    const relief = Math.min(need, reliefRemaining);
    reliefRemaining -= relief;
    let available = household.foodStores + relief;
    let consumed = Math.min(need, available);
    let shortage = need - consumed;
    if (shortage > 0 && riceStock > 0) {
      const affordable = Math.floor(wealth / policy.ricePrice);
      const shopStock = nextShops.reduce((total, shop) => total + (shop.inventory.rice ?? 0), 0);
      const bought = Math.min(shortage, riceStock, affordable, shopStock);
      const cost = bought * policy.ricePrice;
      riceStock -= bought;
      wealth -= cost;
      available += bought;
      consumed += bought;
      shortage -= bought;
      foodPurchased += bought;
      let remainingToAllocate = bought;
      for (const shop of nextShops) {
        if (remainingToAllocate <= 0) break;
        const sold = Math.min(remainingToAllocate, shop.inventory.rice ?? 0);
        if (sold <= 0) continue;
        shop.inventory.rice -= sold;
        shop.cash += sold * policy.ricePrice;
        remainingToAllocate -= sold;
      }
    }
    foodConsumed += consumed;
    foodShortage += shortage;
    householdWealthDelta += wealth - household.wealth;
    return {
      ...household,
      wealth: Math.max(0, wealth),
      foodStores: Math.max(0, available - consumed),
    };
  });
  const resources = state.resources.map((resource) => resource.id === rice.id ? { ...resource, stock: riceStock } : resource);
  const foodSecurityDelta = totalFoodNeed === 0 ? 0 : -Math.ceil(foodShortage * 20 / totalFoodNeed);
  const foodSecurity = Math.max(0, Math.min(100, state.foodSecurity + foodSecurityDelta));
  const stability = Math.max(0, Math.min(100, Math.round((foodSecurity + state.safety + state.publicTrust + state.prosperity) / 4)));
  const nextState: VillageState = { ...state, households: nextHouseholds, resources, foodSecurity, stability };
  return {
    state: nextState,
    shops: nextShops,
    ledger: {
      month: state.month,
      wagesPaid,
      taxesCollected,
      foodConsumed,
      foodPurchased,
      foodShortage,
      reliefDistributed: policy.reliefFoodUnits - reliefRemaining,
      householdWealthDelta,
      marketPrice: policy.ricePrice,
      foodSecurityDelta: foodSecurity - state.foodSecurity,
    },
  };
}
