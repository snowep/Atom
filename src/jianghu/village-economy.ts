import {
  advanceVillageMonth,
  type VillagePressure,
  type VillageState,
} from "./village-simulation";

export type VillageEconomyPolicy = {
  monthlyWagePerWorker: number;
  taxRateBasisPoints: number;
  foodUnitsPerPerson: number;
  ricePrice: number;
  reliefFoodUnits: number;
  creditLimitPerHousehold?: number;
  monthlyDebtInterestBasisPoints?: number;
  minimumPriceFactorBasisPoints?: number;
  maximumPriceFactorBasisPoints?: number;
};

export type VillageShop = {
  id: string;
  ownerHouseholdId: string;
  inventory: Record<string, number>;
  cash: number;
  prices?: Record<string, number>;
};

export type VillageEconomyLedger = {
  month: number;
  population: number;
  workers: number;
  foodDemand: number;
  riceSupplyAtOpen: number;
  riceTransferredToShops: number;
  wagesRequested: number;
  wagesPaid: number;
  wagesUnpaid: number;
  taxesCollected: number;
  treasuryBefore: number;
  treasuryAfter: number;
  foodConsumed: number;
  foodPurchased: number;
  foodShortage: number;
  reliefDistributed: number;
  publicFoodStoresBefore: number;
  publicFoodStoresAfter: number;
  debtIssued: number;
  debtInterestCharged: number;
  householdsInDefault: number;
  householdWealthDelta: number;
  marketPrice: number;
  foodSecurityDelta: number;
};

export type VillageEconomyResult = {
  state: VillageState;
  shops: VillageShop[];
  ledger: VillageEconomyLedger;
};

export type VillageEconomicMonthResult = VillageEconomyResult & {
  monthlyReport: ReturnType<typeof advanceVillageMonth>["report"];
};

const assertInteger = (value: number, label: string, min = 0): void => {
  if (!Number.isSafeInteger(value) || value < min) throw new Error(`${label} must be a safe integer greater than or equal to ${min}.`);
};

function householdPopulation(household: VillageState["households"][number]): number {
  return household.population ?? household.residentPersonIds.length;
}

function householdWorkers(household: VillageState["households"][number]): number {
  return household.workers ?? Math.max(0, householdPopulation(household) - (householdPopulation(household) > 0 ? 1 : 0));
}

/** Deterministic whole-coin rice market price, bounded by the policy's scarcity bands. */
function riceMarketPrice(
  basePrice: number,
  demand: number,
  supply: number,
  minimumFactor: number,
  maximumFactor: number,
): number {
  let factor = 10_000;
  if (demand > supply) {
    factor += Math.min(maximumFactor - 10_000, Math.ceil((demand - supply) * 5_000 / Math.max(1, demand)));
  } else if (supply > demand) {
    factor -= Math.min(10_000 - minimumFactor, Math.floor((supply - demand) * 3_000 / Math.max(1, supply)));
  }
  return Math.max(1, Math.ceil(basePrice * factor / 10_000));
}

function validateShop(shop: VillageShop, householdIds: ReadonlySet<string>): void {
  if (!shop.id.trim()) throw new Error("Shop ID cannot be empty.");
  if (!householdIds.has(shop.ownerHouseholdId)) throw new Error(`Shop ${shop.id} has an unknown owner household.`);
  assertInteger(shop.cash, `Shop ${shop.id} cash`);
  for (const [item, quantity] of Object.entries(shop.inventory)) assertInteger(quantity, `Shop ${shop.id} ${item} inventory`);
  for (const [item, price] of Object.entries(shop.prices ?? {})) assertInteger(price, `Shop ${shop.id} ${item} price`, 1);
}

/**
 * Deterministic monthly household economy.
 *
 * The treasury funds public payroll and relief. Tax revenue returns to the treasury.
 * Shops own their saleable inventory and cash. Rice is first transferred from village
 * field reserves into a shop, then sold once; the same unit is never counted twice.
 * Households may borrow only up to the configured credit limit.
 */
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
  const creditLimit = policy.creditLimitPerHousehold ?? 0;
  const interestRate = policy.monthlyDebtInterestBasisPoints ?? 0;
  const minPriceFactor = policy.minimumPriceFactorBasisPoints ?? 7_000;
  const maxPriceFactor = policy.maximumPriceFactorBasisPoints ?? 15_000;
  assertInteger(creditLimit, "Household credit limit");
  assertInteger(interestRate, "Monthly debt interest");
  assertInteger(minPriceFactor, "Minimum rice price factor", 1);
  assertInteger(maxPriceFactor, "Maximum rice price factor", 10_000);
  if (policy.taxRateBasisPoints > 10_000) throw new Error("Tax rate cannot exceed 10000 basis points.");
  if (interestRate > 10_000) throw new Error("Monthly debt interest cannot exceed 10000 basis points.");
  if (minPriceFactor > 10_000 || maxPriceFactor < 10_000 || minPriceFactor > maxPriceFactor) {
    throw new Error("Rice price factors must bracket 10000 basis points.");
  }
  const rice = state.resources.find((resource) => resource.kind === "crop" && resource.speciesId === "rice");
  if (!rice) throw new Error("Village economy requires a rice resource.");
  const householdIds = new Set(state.households.map((household) => household.id));
  const shopIds = new Set<string>();
  for (const shop of shops) {
    if (shopIds.has(shop.id)) throw new Error(`Shop ID is duplicated: ${shop.id}`);
    shopIds.add(shop.id);
    validateShop(shop, householdIds);
  }

  const population = state.households.reduce((total, household) => total + householdPopulation(household), 0);
  const workers = state.households.reduce((total, household) => total + householdWorkers(household), 0);
  const foodDemand = population * policy.foodUnitsPerPerson;
  const riceShopSupply = shops.reduce((total, shop) => total + (shop.inventory.rice ?? 0), 0);
  const riceSupplyAtOpen = rice.stock + riceShopSupply;
  const marketPrice = riceMarketPrice(policy.ricePrice, foodDemand, riceSupplyAtOpen, minPriceFactor, maxPriceFactor);

  const treasuryBefore = state.treasury ?? 0;
  const publicFoodStoresBefore = state.publicFoodStores ?? policy.reliefFoodUnits;
  assertInteger(treasuryBefore, "Village treasury");
  assertInteger(publicFoodStoresBefore, "Public food stores");
  let treasury = treasuryBefore;
  let riceStock = rice.stock;
  let riceTransferredToShops = 0;
  let wagesPaid = 0;
  let wagesRequested = 0;
  let taxesCollected = 0;
  let foodConsumed = 0;
  let foodPurchased = 0;
  let foodShortage = 0;
  let debtIssued = 0;
  let debtInterestCharged = 0;
  let householdsInDefault = 0;
  let householdWealthDelta = 0;
  let reliefRemaining = Math.min(policy.reliefFoodUnits, publicFoodStoresBefore);
  const nextShops = shops.map((shop) => ({ ...shop, inventory: { ...shop.inventory }, prices: { ...(shop.prices ?? {}) } }));

  // Allocate public relief to the least wealthy households first.
  const reliefByHousehold = new Map<string, number>();
  const reliefOrder = state.households.slice().sort((a, b) => a.wealth - b.wealth || a.id.localeCompare(b.id));
  for (const household of reliefOrder) {
    const need = householdPopulation(household) * policy.foodUnitsPerPerson;
    const relief = Math.min(need, reliefRemaining);
    reliefByHousehold.set(household.id, relief);
    reliefRemaining -= relief;
    if (reliefRemaining <= 0) break;
  }
  const reliefDistributed = [...reliefByHousehold.values()].reduce((sum, value) => sum + value, 0);

  let payrollRemaining = treasury;
  const nextHouseholds = state.households.map((household) => {
    const residents = householdPopulation(household);
    const householdWorkersCount = householdWorkers(household);
    const requestedWages = householdWorkersCount * policy.monthlyWagePerWorker;
    wagesRequested += requestedWages;
    const paidWages = Math.min(requestedWages, payrollRemaining);
    payrollRemaining -= paidWages;
    wagesPaid += paidWages;
    let wealth = household.wealth + paidWages;
    let debt = household.debt ?? 0;
    const debtInterest = Math.ceil(debt * interestRate / 10_000);
    debt += debtInterest;
    debtInterestCharged += debtInterest;
    const tax = Math.min(wealth, Math.floor(wealth * policy.taxRateBasisPoints / 10_000));
    wealth -= tax;
    taxesCollected += tax;

    const need = residents * policy.foodUnitsPerPerson;
    const relief = reliefByHousehold.get(household.id) ?? 0;
    let available = household.foodStores + relief;
    let consumed = Math.min(need, available);
    let shortage = need - consumed;

    // Shops are processed in stable ID order so identical saves always resolve identically.
    for (const shop of nextShops.slice().sort((a, b) => a.id.localeCompare(b.id))) {
      if (shortage <= 0) break;
      if (!Object.hasOwn(shop.inventory, "rice") && riceStock <= 0) continue;
      if ((shop.inventory.rice ?? 0) < shortage && riceStock > 0) {
        const transfer = Math.min(shortage - (shop.inventory.rice ?? 0), riceStock);
        if (transfer > 0) {
          riceStock -= transfer;
          shop.inventory.rice = (shop.inventory.rice ?? 0) + transfer;
          riceTransferredToShops += transfer;
        }
      }
      const shopRice = shop.inventory.rice ?? 0;
      const ricePrice = shop.prices.rice ?? marketPrice;
      if (shopRice <= 0) continue;
      const creditAvailable = Math.max(0, creditLimit - debt);
      const affordable = Math.floor((wealth + creditAvailable) / ricePrice);
      const bought = Math.min(shortage, shopRice, affordable);
      if (bought <= 0) continue;
      const cost = bought * ricePrice;
      const cashPaid = Math.min(wealth, cost);
      const borrowed = cost - cashPaid;
      wealth -= cashPaid;
      debt += borrowed;
      debtIssued += borrowed;
      shop.inventory.rice -= bought;
      shop.cash += cost;
      consumed += bought;
      shortage -= bought;
      foodPurchased += bought;
    }
    const interestAfterPurchase = debt > (household.debt ?? 0) + debtInterest;
    if (debt > creditLimit) householdsInDefault += 1;
    if (interestAfterPurchase) debtInterestCharged += 0;

    foodConsumed += consumed;
    foodShortage += shortage;
    householdWealthDelta += wealth - household.wealth;
    return {
      ...household,
      wealth: Math.max(0, wealth),
      foodStores: Math.max(0, available - (consumed - relief - foodPurchased)),
      debt,
    };
  });

  const taxesAfterPayroll = Math.max(0, treasury - wagesPaid) + taxesCollected;
  treasury = taxesAfterPayroll;
  const resources = state.resources.map((resource) => resource.id === rice.id ? { ...resource, stock: riceStock } : resource);
  const foodSecurityDelta = foodDemand === 0 ? 0 : -Math.ceil(foodShortage * 20 / foodDemand);
  const foodSecurity = Math.max(0, Math.min(100, state.foodSecurity + foodSecurityDelta));
  const stability = Math.max(0, Math.min(100, Math.round((foodSecurity + state.safety + state.publicTrust + state.prosperity) / 4)));
  const nextState: VillageState = {
    ...state,
    treasury,
    publicFoodStores: publicFoodStoresBefore - reliefDistributed,
    households: nextHouseholds,
    resources,
    foodSecurity,
    stability,
  };
  return {
    state: nextState,
    shops: nextShops,
    ledger: {
      month: state.month,
      population,
      workers,
      foodDemand,
      riceSupplyAtOpen,
      riceTransferredToShops,
      wagesRequested,
      wagesPaid,
      wagesUnpaid: wagesRequested - wagesPaid,
      taxesCollected,
      treasuryBefore,
      treasuryAfter: treasury,
      foodConsumed,
      foodPurchased,
      foodShortage,
      reliefDistributed,
      publicFoodStoresBefore,
      publicFoodStoresAfter: nextState.publicFoodStores ?? 0,
      debtIssued,
      debtInterestCharged,
      householdsInDefault,
      householdWealthDelta,
      marketPrice,
      foodSecurityDelta: foodSecurity - state.foodSecurity,
    },
  };
}

/** One authoritative settlement month: ecology/governance first, then commerce and food accounting. */
export function simulateVillageEconomicMonth(
  state: VillageState,
  shops: readonly VillageShop[],
  policy: VillageEconomyPolicy,
  pressure: VillagePressure = {},
): VillageEconomicMonthResult {
  const physicalMonth = advanceVillageMonth(state, pressure);
  const economy = simulateVillageEconomy(physicalMonth.state, shops, policy);
  return { ...economy, monthlyReport: physicalMonth.report };
}

export const WILLOWBANK_ECONOMY_POLICY: VillageEconomyPolicy = {
  monthlyWagePerWorker: 4,
  taxRateBasisPoints: 500,
  foodUnitsPerPerson: 2,
  ricePrice: 3,
  reliefFoodUnits: 8,
  creditLimitPerHousehold: 16,
  monthlyDebtInterestBasisPoints: 200,
  minimumPriceFactorBasisPoints: 7_000,
  maximumPriceFactorBasisPoints: 15_000,
};

export const WILLOWBANK_SHOPS: readonly VillageShop[] = [
  {
    id: "willowbank-rice-cooperative",
    ownerHouseholdId: "farmer-household-a",
    inventory: { rice: 36 },
    cash: 120,
    prices: { rice: 3 },
  },
  {
    id: "willowbank-herbalist-stall",
    ownerHouseholdId: "rulan-household",
    inventory: { "field-poultice": 8, "moon-herb-tea": 12, "dried-medicinal-leaves": 20 },
    cash: 96,
    prices: { "field-poultice": 4, "moon-herb-tea": 2, "dried-medicinal-leaves": 1 },
  },
  {
    id: "willowbank-smithy",
    ownerHouseholdId: "smith-household",
    inventory: { "repair-kit": 4, "iron-nails": 30, "bamboo-spear": 2 },
    cash: 150,
    prices: { "repair-kit": 12, "iron-nails": 1, "bamboo-spear": 24 },
  },
];

export function instantiateWillowbankShops(villageId: string): VillageShop[] {
  if (!villageId.trim()) throw new Error("Willowbank shop instances require a village ID.");
  return WILLOWBANK_SHOPS.map((shop) => ({
    ...shop,
    ownerHouseholdId: villageId + ":" + shop.ownerHouseholdId,
    inventory: { ...shop.inventory },
    prices: { ...(shop.prices ?? {}) },
  }));
}
