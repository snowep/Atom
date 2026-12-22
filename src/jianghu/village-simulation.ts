import { advanceFaunaPopulation, FAUNA_SPECIES, harvestFaunaPopulation, type FaunaEnvironment, type FaunaPopulation } from "./fauna-ecology";
import { advancePlantPopulation, harvestPlantPopulation, HERB_SPECIES, type PlantEnvironment, type PlantPopulation } from "./resource-ecology";

export type VillageThreat =
  | "banditry"
  | "sect-coercion"
  | "sect-attack"
  | "corrupt-officials"
  | "excessive-taxation"
  | "famine"
  | "disease"
  | "natural-disaster"
  | "unsafe-roads";

export type AuthorityDomain = "civil" | "sect" | "military";

export type AuthorityOffice = {
  id: string;
  title: string;
  domain: AuthorityDomain;
  parentId?: string;
  jurisdiction: string;
  responsibilities: readonly string[];
};

export type VillageHousehold = {
  id: string;
  residentPersonIds: readonly string[];
  /** Includes named people and unnamed household members. */
  population?: number;
  /** Working adults who contribute paid or subsistence labour. */
  workers?: number;
  wealth: number;
  foodStores: number;
  /** Outstanding household credit in whole coin units. */
  debt?: number;
  occupation: string;
};

export type VillageResource = {
  id: string;
  kind: "herb" | "animal" | "crop" | "timber" | "ore" | "fish";
  speciesId: string;
  stock: number;
  capacity: number;
  regenerationPerMonth: number;
  plantPopulation?: PlantPopulation;
  plantEnvironment?: PlantEnvironment;
  faunaPopulation?: FaunaPopulation;
  faunaEnvironment?: FaunaEnvironment;
};

export type VillageTemplate = {
  id: string;
  name: string;
  regionId: string;
  basePopulation: number;
  baseProsperity: number;
  baseTrust: number;
  baseSafety: number;
  baseTreasury?: number;
  basePublicFoodStores?: number;
  households: readonly VillageHousehold[];
  resources: readonly VillageResource[];
  authorities: readonly AuthorityOffice[];
};

export type VillagePressure = Partial<Record<VillageThreat, number>> & {
  harvestQuality?: number;
  tradeAccess?: number;
  leadershipQuality?: number;
  reliefAid?: number;
  securitySupport?: number;
  huntingPressure?: number;
};

export type VillageState = {
  id: string;
  templateId: string;
  name: string;
  regionId: string;
  month: number;
  population: number;
  prosperity: number;
  publicTrust: number;
  safety: number;
  foodSecurity: number;
  stability: number;
  /** Public treasury, measured in whole coin units. */
  treasury?: number;
  /** Public grain reserve, measured in food units. */
  publicFoodStores?: number;
  households: VillageHousehold[];
  resources: VillageResource[];
  authorities: AuthorityOffice[];
  activeThreats: VillageThreat[];
};

export type VillageMonthlyReport = {
  month: number;
  populationDelta: number;
  prosperityDelta: number;
  trustDelta: number;
  safetyDelta: number;
  foodSecurityDelta: number;
  stabilityDelta: number;
  activeThreats: VillageThreat[];
};


/** Separate authority ladders. Martial capability is deliberately not an office. */
export const KINGDOM_AUTHORITY_HIERARCHIES: Readonly<Record<AuthorityDomain, readonly AuthorityOffice[]>> = {
  civil: [
    { id: "civil-sovereign", title: "Monarch / Sovereign", domain: "civil", jurisdiction: "Kingdom", responsibilities: ["law", "sovereignty", "appointments"] },
    { id: "civil-royal-court", title: "Royal Court and Ministries", domain: "civil", parentId: "civil-sovereign", jurisdiction: "Kingdom", responsibilities: ["national administration", "finance", "justice"] },
    { id: "civil-governor", title: "Provincial Governor", domain: "civil", parentId: "civil-royal-court", jurisdiction: "Province", responsibilities: ["provincial policy", "taxation", "public works"] },
    { id: "civil-magistrate", title: "District Magistrate", domain: "civil", parentId: "civil-governor", jurisdiction: "District", responsibilities: ["district courts", "administration"] },
    { id: "civil-subdistrict", title: "Sub-district Administrator", domain: "civil", parentId: "civil-magistrate", jurisdiction: "Sub-district", responsibilities: ["village coordination", "local services"] },
    { id: "civil-village-head", title: "Village Head", domain: "civil", parentId: "civil-subdistrict", jurisdiction: "Village", responsibilities: ["local records", "dispute mediation"] },
    { id: "civil-village-elders", title: "Village Elders / Council", domain: "civil", parentId: "civil-village-head", jurisdiction: "Village", responsibilities: ["household representation", "customary law"] },
  ],
  sect: [
    { id: "sect-master", title: "Sect Master", domain: "sect", jurisdiction: "Sect", responsibilities: ["sect governance", "succession"] },
    { id: "sect-grand-elder", title: "Grand Elder", domain: "sect", parentId: "sect-master", jurisdiction: "Sect", responsibilities: ["elder council", "discipline"] },
    { id: "sect-elder", title: "Elder", domain: "sect", parentId: "sect-grand-elder", jurisdiction: "Branch", responsibilities: ["branch oversight", "admissions"] },
    { id: "sect-hall-master", title: "Hall / Branch Master", domain: "sect", parentId: "sect-elder", jurisdiction: "Hall", responsibilities: ["hall operations", "training"] },
    { id: "sect-instructor", title: "Instructor", domain: "sect", parentId: "sect-hall-master", jurisdiction: "Training group", responsibilities: ["instruction", "assessment"] },
    { id: "sect-inner-disciple", title: "Inner Disciple", domain: "sect", parentId: "sect-instructor", jurisdiction: "Sect", responsibilities: ["advanced training", "missions"] },
    { id: "sect-outer-disciple", title: "Outer Disciple", domain: "sect", parentId: "sect-instructor", jurisdiction: "Sect", responsibilities: ["foundational training", "service"] },
    { id: "sect-probationer", title: "Probationer", domain: "sect", parentId: "sect-outer-disciple", jurisdiction: "Sect", responsibilities: ["trial duties", "basic study"] },
  ],
  military: [
    { id: "military-sovereign-command", title: "Sovereign Command Authority", domain: "military", jurisdiction: "Kingdom", responsibilities: ["war authorization", "supreme command"] },
    { id: "military-kingdom-marshal", title: "Kingdom Marshal", domain: "military", parentId: "military-sovereign-command", jurisdiction: "Kingdom", responsibilities: ["strategic command", "force readiness"] },
    { id: "military-provincial", title: "Provincial Commander", domain: "military", parentId: "military-kingdom-marshal", jurisdiction: "Province", responsibilities: ["provincial defence", "garrisons"] },
    { id: "military-regional", title: "Regional Garrison Commander", domain: "military", parentId: "military-provincial", jurisdiction: "Region", responsibilities: ["regional patrols", "logistics"] },
    { id: "military-district", title: "District Commander", domain: "military", parentId: "military-regional", jurisdiction: "District", responsibilities: ["district security", "road protection"] },
    { id: "military-unit", title: "Unit Commander / Officer", domain: "military", parentId: "military-district", jurisdiction: "Unit", responsibilities: ["unit command", "discipline"] },
    { id: "military-soldier", title: "Soldier", domain: "military", parentId: "military-unit", jurisdiction: "Unit", responsibilities: ["assigned military duties"] },
  ],
};

export type MartialPowerProfile = {
  cultivationRealmId: string;
  realmTier: number;
  combatMastery: number;
  techniqueMastery: number;
  equipmentQuality: number;
  injured: boolean;
};

/** No automatic conversion from martial strength to civil, sect or military office. */
export function validateMartialPowerProfile(profile: MartialPowerProfile): string[] {
  const errors: string[] = [];
  if (!profile.cultivationRealmId.trim()) errors.push("A cultivation realm ID is required.");
  for (const [label, value] of [
    ["Realm tier", profile.realmTier],
    ["Combat mastery", profile.combatMastery],
    ["Technique mastery", profile.techniqueMastery],
    ["Equipment quality", profile.equipmentQuality],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0 || value > 100) errors.push(`${label} must be an integer from 0 to 100.`);
  }
  return errors;
}

const clamp = (value: number, min = 0, max = 100): number => Math.max(min, Math.min(max, Math.round(value)));
const DEFAULT_PRESSURE = 0;
const THREATS: readonly VillageThreat[] = [
  "banditry", "sect-coercion", "sect-attack", "corrupt-officials", "excessive-taxation",
  "famine", "disease", "natural-disaster", "unsafe-roads",
];

function stableHash(value: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function pressure(value: number | undefined): number {
  if (value === undefined) return DEFAULT_PRESSURE;
  if (!Number.isSafeInteger(value) || value < 0 || value > 100) {
    throw new Error("Village pressure values must be integers from 0 to 100.");
  }
  return value;
}

export function validateAuthorityHierarchy(offices: readonly AuthorityOffice[]): string[] {
  const errors: string[] = [];
  const byId = new Map<string, AuthorityOffice>();
  for (const office of offices) {
    if (!office.id.trim() || byId.has(office.id)) errors.push(`Authority office ID is empty or duplicated: ${office.id}`);
    byId.set(office.id, office);
    if (!office.title.trim() || !office.jurisdiction.trim()) errors.push(`Authority office ${office.id} needs a title and jurisdiction.`);
  }
  for (const office of offices) {
    if (office.parentId && !byId.has(office.parentId)) errors.push(`Authority office ${office.id} references missing parent ${office.parentId}.`);
    if (office.parentId && byId.get(office.parentId)?.domain !== office.domain) {
      errors.push(`Authority office ${office.id} cannot report across authority domains.`);
    }
    if (office.parentId === office.id) errors.push(`Authority office ${office.id} cannot report to itself.`);
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (id: string): boolean => {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    const parentId = byId.get(id)?.parentId;
    if (parentId && byId.has(parentId) && visit(parentId)) return true;
    visiting.delete(id);
    visited.add(id);
    return false;
  };
  for (const id of byId.keys()) {
    if (visit(id)) {
      errors.push("Authority reporting chains must not contain cycles.");
      break;
    }
  }
  return errors;
}

export function validateVillageHouseholds(
  households: readonly VillageHousehold[],
  people: readonly { personId: string; householdId?: string; status?: string }[],
): string[] {
  const errors: string[] = [];
  const householdIds = new Set<string>();
  const peopleById = new Map(people.map((person) => [person.personId, person]));
  const assignedPeople = new Set<string>();
  for (const household of households) {
    if (!household.id.trim() || householdIds.has(household.id)) errors.push(`Household ID is empty or duplicated: ${household.id}`);
    householdIds.add(household.id);
    if (!Number.isSafeInteger(household.wealth) || household.wealth < 0
      || !Number.isSafeInteger(household.foodStores) || household.foodStores < 0
      || (household.population !== undefined && (!Number.isSafeInteger(household.population) || household.population < household.residentPersonIds.length))
      || (household.workers !== undefined && (!Number.isSafeInteger(household.workers) || household.workers < 0 || household.workers > (household.population ?? household.residentPersonIds.length)))
      || (household.debt !== undefined && (!Number.isSafeInteger(household.debt) || household.debt < 0))) {
      errors.push(`Household ${household.id} has invalid wealth, food, population, workforce or debt.`);
    }
    for (const personId of household.residentPersonIds) {
      const person = peopleById.get(personId);
      if (!person) errors.push(`Household ${household.id} references unknown person ${personId}.`);
      else {
        if (person.householdId && person.householdId !== household.id) errors.push(`Person ${personId} belongs to household ${person.householdId}, not ${household.id}.`);
        if (person.status && person.status !== "resident") errors.push(`Person ${personId} is not an active resident of the village.`);
      }
      if (assignedPeople.has(personId)) errors.push(`Person ${personId} is assigned to more than one household.`);
      assignedPeople.add(personId);
    }
  }
  return errors;
}

export function instantiateVillage(
  template: VillageTemplate,
  villageId: string,
  worldSeed: string,
  name = template.name,
): VillageState {
  if (!villageId.trim() || !worldSeed.trim()) throw new Error("Village instance ID and world seed are required.");
  if (!Number.isSafeInteger(template.basePopulation) || template.basePopulation < 0) {
    throw new Error("Village template population must be a non-negative integer.");
  }
  if (validateAuthorityHierarchy(template.authorities).length) {
    throw new Error(`Village template ${template.id} has an invalid authority hierarchy.`);
  }
  const variation = (stableHash(`${worldSeed}:${villageId}`) % 7) - 3;
  const households = template.households.map((household) => ({
    ...household,
    id: `${villageId}:${household.id}`,
    residentPersonIds: [...household.residentPersonIds],
  }));
  const targetPopulation = Math.max(0, template.basePopulation + variation);
  const namedOrHouseholdPopulation = households.reduce((sum, household) => sum + (household.population ?? household.residentPersonIds.length), 0);
  const adjustment = targetPopulation - namedOrHouseholdPopulation;
  const flexibleHousehold = households.find((household) => household.id.endsWith(":farmer-household-a")) ?? households[0];
  if (flexibleHousehold && adjustment !== 0) flexibleHousehold.population = (flexibleHousehold.population ?? flexibleHousehold.residentPersonIds.length) + adjustment;
  const resources = template.resources.map((resource) => {
    const stock = clamp(resource.stock + variation, 0, resource.capacity);
    return {
      ...resource,
      id: `${villageId}:${resource.id}`,
      stock,
      ...(resource.plantPopulation ? { plantPopulation: { ...resource.plantPopulation, stock } } : {}),
      ...(resource.plantEnvironment ? { plantEnvironment: { ...resource.plantEnvironment } } : {}),
      ...(resource.faunaPopulation ? { faunaPopulation: { ...resource.faunaPopulation, stock } } : {}),
      ...(resource.faunaEnvironment ? { faunaEnvironment: { ...resource.faunaEnvironment } } : {}),
    };
  });
  return {
    id: villageId,
    templateId: template.id,
    name,
    regionId: template.regionId,
    month: 0,
    population: targetPopulation,
    prosperity: clamp(template.baseProsperity + variation),
    publicTrust: clamp(template.baseTrust + variation),
    safety: clamp(template.baseSafety + variation),
    foodSecurity: clamp(70 + variation),
    stability: clamp((template.baseProsperity + template.baseTrust + template.baseSafety) / 3 + variation),
    treasury: Math.max(0, (template.baseTreasury ?? 0) + variation * 4),
    publicFoodStores: Math.max(0, (template.basePublicFoodStores ?? 0) + variation),
    households,
    resources,
    authorities: template.authorities.map((office) => ({
      ...office,
      id: `${villageId}:${office.id}`,
      ...(office.parentId ? { parentId: `${villageId}:${office.parentId}` } : {}),
      responsibilities: [...office.responsibilities],
    })),
    activeThreats: [],
  };
}

export function harvestVillageResource(
  state: VillageState,
  resourceId: string,
  quantity: number,
): VillageState {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) throw new Error("Harvest quantity must be a positive integer.");
  const resource = state.resources.find((entry) => entry.id === resourceId);
  if (!resource) throw new Error(`Unknown village resource: ${resourceId}`);
  if (quantity > resource.stock) throw new Error(`Insufficient village resource stock: ${resourceId}`);
  const resources = state.resources.map((entry) => {
    if (entry.id !== resourceId) return entry;
    if (entry.kind === "herb" && entry.plantPopulation) {
      const population = harvestPlantPopulation(entry.plantPopulation, quantity);
      return { ...entry, stock: population.stock, plantPopulation: population };
    }
    if ((entry.kind === "animal" || entry.kind === "fish") && entry.faunaPopulation) {
      const population = harvestFaunaPopulation(entry.faunaPopulation, quantity);
      return { ...entry, stock: population.stock, faunaPopulation: population };
    }
    return { ...entry, stock: entry.stock - quantity };
  });
  return { ...state, resources };
}

export function advanceVillageMonth(
  state: VillageState,
  input: VillagePressure = {},
): { state: VillageState; report: VillageMonthlyReport } {
  if (!Number.isSafeInteger(state.month) || state.month < 0) throw new Error("Village month must be a non-negative integer.");
  const values = Object.fromEntries([
    ...THREATS.map((key) => [key, pressure(input[key])]),
    ...(["harvestQuality", "tradeAccess", "leadershipQuality", "reliefAid", "securitySupport", "huntingPressure"] as const)
      .map((key) => [key, pressure(input[key])]),
  ]) as Record<string, number>;
  const threatLoad = THREATS.reduce((sum, key) => sum + values[key], 0);
  const banditry = values.banditry + values["unsafe-roads"] * 0.5;
  const coercion = values["sect-coercion"] + values["sect-attack"] * 1.5;
  const governanceFailure = values["corrupt-officials"] + values["excessive-taxation"] * 0.75;
  const foodDelta = values.harvestQuality * 0.25 + values.reliefAid * 0.2 - values.famine * 0.65 - values.disease * 0.1;
  const safetyDelta = values.securitySupport * 0.35 + values.leadershipQuality * 0.1 - banditry * 0.45 - coercion * 0.55 - values["natural-disaster"] * 0.2;
  const trustDelta = values.leadershipQuality * 0.25 + values.reliefAid * 0.15 - governanceFailure * 0.5 - coercion * 0.35;
  const prosperityDelta = values.harvestQuality * 0.15 + values.tradeAccess * 0.25 + values.reliefAid * 0.1
    - governanceFailure * 0.35 - values.famine * 0.25 - values["natural-disaster"] * 0.3 - banditry * 0.15;
  const foodSecurity = clamp(state.foodSecurity + foodDelta);
  const safety = clamp(state.safety + safetyDelta);
  const publicTrust = clamp(state.publicTrust + trustDelta);
  const prosperity = clamp(state.prosperity + prosperityDelta);
  const stability = clamp((foodSecurity + safety + publicTrust + prosperity) / 4 - threatLoad * 0.025);
  const populationDelta = stability < 25 ? -Math.max(1, Math.ceil(state.population * 0.02))
    : stability > 75 && foodSecurity > 55 && safety > 55 ? Math.max(0, Math.floor(state.population * 0.005)) : 0;
  const seasons = ["spring", "summer", "autumn", "winter"] as const;
  const resources = state.resources.map((resource) => {
    if ((resource.kind === "animal" || resource.kind === "fish") && resource.faunaPopulation && resource.faunaEnvironment) {
      const species = FAUNA_SPECIES.find((entry) => entry.id === resource.speciesId);
      if (!species) throw new Error(`Unknown fauna species in village resource: ${resource.speciesId}`);
      const population = advanceFaunaPopulation(
        resource.faunaPopulation,
        species,
        {
          ...resource.faunaEnvironment,
          season: seasons[state.month % seasons.length],
          disturbance: clamp(resource.faunaEnvironment.disturbance + values["natural-disaster"] * 0.2 + banditry * 0.1),
        },
        state.month + 1,
        values.huntingPressure,
      );
      return { ...resource, stock: population.stock, faunaPopulation: population };
    }
    if (resource.kind === "herb" && resource.plantPopulation && resource.plantEnvironment) {
      const species = HERB_SPECIES.find((entry) => entry.id === resource.speciesId);
      if (!species) throw new Error(`Unknown herb species in village resource: ${resource.speciesId}`);
      const population = advancePlantPopulation(
        resource.plantPopulation,
        species,
        { ...resource.plantEnvironment, season: seasons[state.month % seasons.length] },
        state.month + 1,
      );
      return { ...resource, stock: population.stock, plantPopulation: population };
    }
    return {
      ...resource,
      stock: Math.min(resource.capacity, Math.max(0, resource.stock + resource.regenerationPerMonth
        - (resource.kind === "crop" ? Math.ceil(values.famine / 25) : 0)
        - (resource.kind === "animal" ? Math.ceil(banditry / 40) : 0))),
    };
  });
  const activeThreats = THREATS.filter((key) => values[key] > 0);
  const nextState: VillageState = {
    ...state,
    month: state.month + 1,
    population: Math.max(0, state.population + populationDelta),
    prosperity,
    publicTrust,
    safety,
    foodSecurity,
    stability,
    households: state.households.map((household) => ({
      ...household,
      wealth: clamp(household.wealth + Math.round(prosperityDelta / 4), 0, 1000),
      foodStores: clamp(household.foodStores + Math.round(foodDelta / 4) - Math.ceil(values.famine / 20), 0, 1000),
    })),
    resources,
    activeThreats,
  };
  return {
    state: nextState,
    report: {
      month: nextState.month,
      populationDelta,
      prosperityDelta: prosperity - state.prosperity,
      trustDelta: publicTrust - state.publicTrust,
      safetyDelta: safety - state.safety,
      foodSecurityDelta: foodSecurity - state.foodSecurity,
      stabilityDelta: stability - state.stability,
      activeThreats,
    },
  };
}

export const WILLOWBANK_VILLAGE_TEMPLATE: VillageTemplate = {
  id: "region-one-willowbank-template",
  name: "Willowbank",
  regionId: "region-one",
  basePopulation: 86,
  baseProsperity: 58,
  baseTrust: 62,
  baseSafety: 68,
  baseTreasury: 240,
  basePublicFoodStores: 20,
  households: [
    { id: "lin-household", residentPersonIds: ["lin-zhen", "lin-hao"], population: 5, workers: 2, wealth: 42, foodStores: 48, debt: 0, occupation: "weaving, herbal apprenticeship and household care" },
    { id: "rulan-household", residentPersonIds: ["mei-rulan"], population: 4, workers: 2, wealth: 56, foodStores: 52, debt: 0, occupation: "herbal medicine, treatment and preservation" },
    { id: "farmer-household-a", residentPersonIds: [], population: 46, workers: 24, wealth: 38, foodStores: 61, debt: 0, occupation: "rice farming, seed keeping and field maintenance" },
    { id: "smith-household", residentPersonIds: [], population: 31, workers: 16, wealth: 51, foodStores: 44, debt: 0, occupation: "smithing, tool repair and agricultural implements" },
  ],
  resources: [
    { id: "willowbank-moon-herb", kind: "herb", speciesId: "moon-herb", stock: 12, capacity: 24, regenerationPerMonth: 0, plantPopulation: { stock: 12, capacity: 24, growthRemainderBasisPoints: 0, lastGrowthTick: 0 }, plantEnvironment: { habitat: "mountain", season: "spring", weather: "fog", soilFertility: 70, moisture: 60, sunlight: 45 } },
    { id: "willowbank-frost-lotus", kind: "herb", speciesId: "frost-lotus", stock: 7, capacity: 16, regenerationPerMonth: 0, plantPopulation: { stock: 7, capacity: 16, growthRemainderBasisPoints: 0, lastGrowthTick: 0 }, plantEnvironment: { habitat: "riverbank", season: "spring", weather: "rain", soilFertility: 75, moisture: 90, sunlight: 25 } },
    { id: "willowbank-rice-fields", kind: "crop", speciesId: "rice", stock: 65, capacity: 100, regenerationPerMonth: 8 },
    { id: "willowbank-deer-range", kind: "animal", speciesId: "mountain-deer", stock: 18, capacity: 30, regenerationPerMonth: 0, faunaPopulation: { stock: 18, capacity: 30, growthRemainderBasisPoints: 0, lastGrowthMonth: 0 }, faunaEnvironment: { habitat: "mountain", season: "spring", foodAvailability: 78, waterQuality: 82, disturbance: 18 } },
    { id: "willowbank-river-fish", kind: "fish", speciesId: "river-carp", stock: 24, capacity: 40, regenerationPerMonth: 0, faunaPopulation: { stock: 24, capacity: 40, growthRemainderBasisPoints: 0, lastGrowthMonth: 0 }, faunaEnvironment: { habitat: "river", season: "spring", foodAvailability: 70, waterQuality: 88, disturbance: 12 } },
  ],
  authorities: [
    { id: "village-head", title: "Village Head", domain: "civil", jurisdiction: "Willowbank", responsibilities: ["local records", "dispute mediation", "public works"] },
    { id: "village-elders", title: "Village Elders", domain: "civil", parentId: "village-head", jurisdiction: "Willowbank", responsibilities: ["household representation", "customary law"] },
    { id: "village-guard-captain", title: "Village Guard Captain", domain: "military", jurisdiction: "Willowbank", responsibilities: ["night watch", "road patrol"] },
    { id: "azure-sect-master", title: "Sect Master", domain: "sect", jurisdiction: "Azure Mountain Sect", responsibilities: ["sect governance", "succession"] },
    { id: "azure-grand-elder", title: "Grand Elder", domain: "sect", parentId: "azure-sect-master", jurisdiction: "Azure Mountain Sect", responsibilities: ["elder council", "discipline"] },
    { id: "azure-elder", title: "Outer Court Elder", domain: "sect", parentId: "azure-grand-elder", jurisdiction: "Azure Mountain Sect", responsibilities: ["outer court"] },
    { id: "azure-hall-master", title: "Training Hall Master", domain: "sect", parentId: "azure-elder", jurisdiction: "Azure Mountain Sect", responsibilities: ["training hall"] },
  ],
};
