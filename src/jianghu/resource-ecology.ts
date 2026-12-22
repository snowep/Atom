export type PlantHabitat = "forest" | "wetland" | "mountain" | "grassland" | "cave" | "riverbank" | "hidden-grove" | "hidden-wetland" | "sealed-cave";
export type PlantSeason = "spring" | "summer" | "autumn" | "winter";
export type PlantWeather = "clear" | "rain" | "fog" | "snow" | "drought";

export type PlantEnvironment = {
  habitat: PlantHabitat;
  season: PlantSeason;
  weather: PlantWeather;
  soilFertility: number;
  moisture: number;
  sunlight: number;
};

export type PlantSpeciesDefinition = {
  id: string;
  suitableHabitats: readonly PlantHabitat[];
  seasonalGrowthBasisPoints: Readonly<Record<PlantSeason, number>>;
  weatherGrowthBasisPoints: Readonly<Record<PlantWeather, number>>;
  minimumSoilFertility: number;
  moistureRange: readonly [number, number];
  sunlightRange: readonly [number, number];
  baseGrowthBasisPointsPerTick: number;
};

export type PlantPopulation = {
  stock: number;
  capacity: number;
  growthRemainderBasisPoints: number;
  lastGrowthTick: number;
};

export const HERB_SPECIES: readonly PlantSpeciesDefinition[] = [
  {
    id: "frost-lotus",
    suitableHabitats: ["wetland", "riverbank"],
    seasonalGrowthBasisPoints: { spring: 7000, summer: 2500, autumn: 5000, winter: 10000 },
    weatherGrowthBasisPoints: { clear: 8000, rain: 10000, fog: 9000, snow: 7000, drought: 1500 },
    minimumSoilFertility: 35,
    moistureRange: [70, 100],
    sunlightRange: [10, 55],
    baseGrowthBasisPointsPerTick: 1200,
  },
  {
    id: "moon-herb",
    suitableHabitats: ["mountain", "forest"],
    seasonalGrowthBasisPoints: { spring: 10000, summer: 5000, autumn: 8000, winter: 2500 },
    weatherGrowthBasisPoints: { clear: 9000, rain: 10000, fog: 10000, snow: 5000, drought: 2000 },
    minimumSoilFertility: 50,
    moistureRange: [45, 80],
    sunlightRange: [20, 65],
    baseGrowthBasisPointsPerTick: 900,
  },
  {
    id: "ember-root",
    suitableHabitats: ["mountain", "grassland"],
    seasonalGrowthBasisPoints: { spring: 5000, summer: 10000, autumn: 7000, winter: 1000 },
    weatherGrowthBasisPoints: { clear: 10000, rain: 7000, fog: 6000, snow: 1000, drought: 4000 },
    minimumSoilFertility: 25,
    moistureRange: [20, 55],
    sunlightRange: [65, 100],
    baseGrowthBasisPointsPerTick: 700,
  },
,
  {
    id: "ghost-bamboo-shoot", suitableHabitats: ["forest", "cave"], seasonalGrowthBasisPoints: { spring: 10000, summer: 5000, autumn: 3500, winter: 1500 }, weatherGrowthBasisPoints: { clear: 8500, rain: 10000, fog: 10000, snow: 3500, drought: 1000 }, minimumSoilFertility: 62, moistureRange: [55, 90], sunlightRange: [5, 40], baseGrowthBasisPointsPerTick: 350,
  },
  {
    id: "blood-moss", suitableHabitats: ["cave", "wetland"], seasonalGrowthBasisPoints: { spring: 4500, summer: 3500, autumn: 10000, winter: 8500 }, weatherGrowthBasisPoints: { clear: 6500, rain: 10000, fog: 10000, snow: 7000, drought: 500 }, minimumSoilFertility: 28, moistureRange: [65, 100], sunlightRange: [0, 18], baseGrowthBasisPointsPerTick: 450,
  },
  {
    id: "thunder-reed", suitableHabitats: ["riverbank", "wetland"], seasonalGrowthBasisPoints: { spring: 5000, summer: 10000, autumn: 6500, winter: 1500 }, weatherGrowthBasisPoints: { clear: 6500, rain: 10000, fog: 8500, snow: 1000, drought: 500 }, minimumSoilFertility: 42, moistureRange: [75, 100], sunlightRange: [45, 85], baseGrowthBasisPointsPerTick: 500,
  },
  {
    id: "jade-heart-ginseng", suitableHabitats: ["mountain", "forest"], seasonalGrowthBasisPoints: { spring: 7000, summer: 5000, autumn: 10000, winter: 2500 }, weatherGrowthBasisPoints: { clear: 9000, rain: 8500, fog: 10000, snow: 4000, drought: 1000 }, minimumSoilFertility: 78, moistureRange: [45, 72], sunlightRange: [18, 48], baseGrowthBasisPointsPerTick: 80,
  },
  {
    id: "nine-leaf-soul-lotus", suitableHabitats: ["hidden-wetland", "sealed-cave"], seasonalGrowthBasisPoints: { spring: 500, summer: 1200, autumn: 3500, winter: 10000 }, weatherGrowthBasisPoints: { clear: 5000, rain: 10000, fog: 10000, snow: 7500, drought: 0 }, minimumSoilFertility: 95, moistureRange: [95, 100], sunlightRange: [0, 8], baseGrowthBasisPointsPerTick: 8,
  },
  {
    id: "ashen-silk-fern", suitableHabitats: ["mountain", "cave"], seasonalGrowthBasisPoints: { spring: 10000, summer: 4500, autumn: 6000, winter: 8500 }, weatherGrowthBasisPoints: { clear: 7000, rain: 9500, fog: 10000, snow: 10000, drought: 500 }, minimumSoilFertility: 48, moistureRange: [35, 72], sunlightRange: [5, 38], baseGrowthBasisPointsPerTick: 550,
  },
  {
    id: "laughing-dew", suitableHabitats: ["grassland", "wetland"], seasonalGrowthBasisPoints: { spring: 6000, summer: 10000, autumn: 8500, winter: 1000 }, weatherGrowthBasisPoints: { clear: 10000, rain: 9000, fog: 8000, snow: 500, drought: 4500 }, minimumSoilFertility: 30, moistureRange: [30, 68], sunlightRange: [65, 100], baseGrowthBasisPointsPerTick: 500,
  },
  {
    id: "stone-vein-lichen", suitableHabitats: ["mountain", "cave"], seasonalGrowthBasisPoints: { spring: 6000, summer: 6000, autumn: 6000, winter: 6000 }, weatherGrowthBasisPoints: { clear: 6000, rain: 8500, fog: 10000, snow: 8500, drought: 3000 }, minimumSoilFertility: 5, moistureRange: [20, 78], sunlightRange: [0, 30], baseGrowthBasisPointsPerTick: 120,
  },
  {
    id: "white-fox-orchid", suitableHabitats: ["hidden-grove", "forest"], seasonalGrowthBasisPoints: { spring: 10000, summer: 2500, autumn: 3000, winter: 1000 }, weatherGrowthBasisPoints: { clear: 6500, rain: 10000, fog: 10000, snow: 500, drought: 1000 }, minimumSoilFertility: 88, moistureRange: [65, 92], sunlightRange: [8, 35], baseGrowthBasisPointsPerTick: 45,
  }] as const;

const BASIS_POINT_SCALE = 10_000;

function assertPercentage(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0 || value > 100) {
    throw new Error(`${label} must be an integer between 0 and 100.`);
  }
}

function multiplyBasisPoints(left: number, right: number): number {
  return Math.floor((left * right) / BASIS_POINT_SCALE);
}

function rangeQuality(value: number, range: readonly [number, number]): number {
  const distance = value < range[0] ? range[0] - value : value > range[1] ? value - range[1] : 0;
  return Math.max(0, BASIS_POINT_SCALE - distance * 500);
}

export function plantCanGrow(
  species: PlantSpeciesDefinition,
  environment: PlantEnvironment,
): boolean {
  assertPercentage(environment.soilFertility, "Soil fertility");
  assertPercentage(environment.moisture, "Moisture");
  assertPercentage(environment.sunlight, "Sunlight");
  return species.suitableHabitats.includes(environment.habitat)
    && environment.soilFertility >= species.minimumSoilFertility
    && rangeQuality(environment.moisture, species.moistureRange) > 0
    && rangeQuality(environment.sunlight, species.sunlightRange) > 0
    && species.seasonalGrowthBasisPoints[environment.season] > 0
    && species.weatherGrowthBasisPoints[environment.weather] > 0;
}

export function plantGrowthBasisPointsPerTick(
  species: PlantSpeciesDefinition,
  environment: PlantEnvironment,
): number {
  if (!plantCanGrow(species, environment)) return 0;
  let rate = species.baseGrowthBasisPointsPerTick;
  rate = multiplyBasisPoints(rate, species.seasonalGrowthBasisPoints[environment.season]);
  rate = multiplyBasisPoints(rate, species.weatherGrowthBasisPoints[environment.weather]);
  rate = multiplyBasisPoints(rate, environment.soilFertility * 100);
  rate = multiplyBasisPoints(rate, rangeQuality(environment.moisture, species.moistureRange));
  rate = multiplyBasisPoints(rate, rangeQuality(environment.sunlight, species.sunlightRange));
  return rate;
}

export function advancePlantPopulation(
  population: PlantPopulation,
  species: PlantSpeciesDefinition,
  environment: PlantEnvironment,
  targetTick: number,
): PlantPopulation {
  if (!Number.isSafeInteger(population.stock) || !Number.isSafeInteger(population.capacity)
    || population.stock < 0 || population.capacity < 0 || population.stock > population.capacity) {
    throw new Error("Plant stock and capacity must be valid non-negative integers.");
  }
  if (!Number.isSafeInteger(population.growthRemainderBasisPoints)
    || population.growthRemainderBasisPoints < 0
    || population.growthRemainderBasisPoints >= BASIS_POINT_SCALE) {
    throw new Error("Plant growth remainder must be between 0 and 9999 basis points.");
  }
  if (!Number.isSafeInteger(population.lastGrowthTick) || !Number.isSafeInteger(targetTick)
    || targetTick < population.lastGrowthTick) {
    throw new Error("Plant growth target tick must be a safe integer not earlier than the last growth tick.");
  }
  const elapsedTicks = targetTick - population.lastGrowthTick;
  if (elapsedTicks === 0) return population;
  if (population.stock >= population.capacity) {
    return { ...population, growthRemainderBasisPoints: 0, lastGrowthTick: targetTick };
  }
  const rate = plantGrowthBasisPointsPerTick(species, environment);
  const accumulated = population.growthRemainderBasisPoints + elapsedTicks * rate;
  if (!Number.isSafeInteger(accumulated)) throw new Error("Plant growth calculation exceeded the safe integer range.");
  const grownUnits = Math.floor(accumulated / BASIS_POINT_SCALE);
  const stock = Math.min(population.capacity, population.stock + grownUnits);
  return {
    stock,
    capacity: population.capacity,
    growthRemainderBasisPoints: stock >= population.capacity ? 0 : accumulated % BASIS_POINT_SCALE,
    lastGrowthTick: targetTick,
  };
}

export function harvestPlantPopulation(
  population: PlantPopulation,
  quantity: number,
): PlantPopulation {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new Error("Harvest quantity must be a positive integer.");
  }
  if (quantity > population.stock) throw new Error("Harvest quantity exceeds available plant stock.");
  return { ...population, stock: population.stock - quantity };
}

export type PlantSiteDefinition = {
  id: string;
  speciesId: string;
  rarityBasisPoints: number;
  initialStockRange: readonly [number, number];
  capacity: number;
};


export type RegionalHerbSite = PlantSiteDefinition & { locationId: string; environment: PlantEnvironment; discovery: "open" | "tracked" | "hidden" | "sealed" };

/** Fixed Region 1 sites. Spawn, stock and regrowth are deterministic for a world seed. */
export const REGION_ONE_HERB_SITES: readonly RegionalHerbSite[] = [
  { id: "willowbank-moon-herb-hollow", speciesId: "moon-herb", locationId: "forest", rarityBasisPoints: 10000, initialStockRange: [5, 9], capacity: 18, discovery: "open", environment: { habitat: "forest", season: "spring", weather: "fog", soilFertility: 72, moisture: 66, sunlight: 32 } },
  { id: "misty-valley-moon-herb", speciesId: "moon-herb", locationId: "valley", rarityBasisPoints: 8500, initialStockRange: [2, 5], capacity: 12, discovery: "tracked", environment: { habitat: "mountain", season: "spring", weather: "fog", soilFertility: 68, moisture: 70, sunlight: 28 } },
  { id: "riverbank-frost-lotus", speciesId: "frost-lotus", locationId: "river-town", rarityBasisPoints: 9000, initialStockRange: [2, 4], capacity: 10, discovery: "open", environment: { habitat: "riverbank", season: "winter", weather: "rain", soilFertility: 76, moisture: 94, sunlight: 32 } },
  { id: "cloudbreak-ember-root", speciesId: "ember-root", locationId: "mountain-pass", rarityBasisPoints: 7500, initialStockRange: [2, 4], capacity: 10, discovery: "tracked", environment: { habitat: "mountain", season: "summer", weather: "clear", soilFertility: 44, moisture: 38, sunlight: 82 } },
  { id: "old-shrine-ghost-bamboo", speciesId: "ghost-bamboo-shoot", locationId: "shrine", rarityBasisPoints: 5500, initialStockRange: [1, 3], capacity: 7, discovery: "hidden", environment: { habitat: "forest", season: "spring", weather: "fog", soilFertility: 78, moisture: 76, sunlight: 18 } },
  { id: "hollow-mine-blood-moss", speciesId: "blood-moss", locationId: "abandoned-mine", rarityBasisPoints: 4200, initialStockRange: [1, 3], capacity: 6, discovery: "hidden", environment: { habitat: "cave", season: "autumn", weather: "fog", soilFertility: 40, moisture: 88, sunlight: 3 } },
  { id: "riverbend-thunder-reed", speciesId: "thunder-reed", locationId: "river-town", rarityBasisPoints: 4800, initialStockRange: [1, 3], capacity: 8, discovery: "tracked", environment: { habitat: "riverbank", season: "summer", weather: "rain", soilFertility: 55, moisture: 98, sunlight: 72 } },
  { id: "mist-cliff-jade-ginseng", speciesId: "jade-heart-ginseng", locationId: "valley", rarityBasisPoints: 1200, initialStockRange: [1, 1], capacity: 2, discovery: "hidden", environment: { habitat: "mountain", season: "autumn", weather: "fog", soilFertility: 92, moisture: 62, sunlight: 28 } },
  { id: "sealed-moon-lotus", speciesId: "nine-leaf-soul-lotus", locationId: "shrine", rarityBasisPoints: 100, initialStockRange: [1, 1], capacity: 1, discovery: "sealed", environment: { habitat: "sealed-cave", season: "winter", weather: "fog", soilFertility: 100, moisture: 100, sunlight: 2 } },
  { id: "north-pass-ashen-fern", speciesId: "ashen-silk-fern", locationId: "mountain-pass", rarityBasisPoints: 6200, initialStockRange: [2, 4], capacity: 9, discovery: "tracked", environment: { habitat: "mountain", season: "winter", weather: "snow", soilFertility: 58, moisture: 58, sunlight: 22 } },
  { id: "sunlit-river-grass-laughing-dew", speciesId: "laughing-dew", locationId: "river-town", rarityBasisPoints: 1800, initialStockRange: [1, 2], capacity: 4, discovery: "hidden", environment: { habitat: "grassland", season: "summer", weather: "clear", soilFertility: 40, moisture: 52, sunlight: 88 } },
  { id: "hollow-mine-stone-lichen", speciesId: "stone-vein-lichen", locationId: "abandoned-mine", rarityBasisPoints: 10000, initialStockRange: [4, 8], capacity: 18, discovery: "open", environment: { habitat: "cave", season: "spring", weather: "fog", soilFertility: 14, moisture: 54, sunlight: 4 } },
  { id: "stillwater-white-fox-orchid", speciesId: "white-fox-orchid", locationId: "hidden-grove", rarityBasisPoints: 250, initialStockRange: [1, 1], capacity: 1, discovery: "hidden", environment: { habitat: "hidden-grove", season: "spring", weather: "fog", soilFertility: 96, moisture: 82, sunlight: 18 } }
];

export function validateRegionalHerbSites(): string[] {
  const errors: string[] = [];
  const speciesIds = new Set(HERB_SPECIES.map((entry) => entry.id));
  const seen = new Set<string>();
  for (const site of REGION_ONE_HERB_SITES) {
    if (seen.has(site.id)) errors.push(`Duplicate herb site ID: ${site.id}`);
    seen.add(site.id);
    const species = HERB_SPECIES.find((entry) => entry.id === site.speciesId);
    if (!speciesIds.has(site.speciesId) || !species) errors.push(`Herb site ${site.id} references missing species ${site.speciesId}`);
    else if (!species.suitableHabitats.includes(site.environment.habitat)) errors.push(`Herb site ${site.id} has an unsuitable habitat`);
  }
  for (const species of HERB_SPECIES) if (!REGION_ONE_HERB_SITES.some((site) => site.speciesId === species.id)) errors.push(`Herb species ${species.id} has no Region 1 site`);
  return errors;
}

function stableHash(value: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function generatePlantPopulation(
  worldSeed: string,
  site: PlantSiteDefinition,
  species: PlantSpeciesDefinition,
  environment: PlantEnvironment,
  worldTick: number,
): PlantPopulation | null {
  if (!worldSeed.trim() || !site.id.trim() || site.speciesId !== species.id) {
    throw new Error("Plant generation requires a world seed, site ID and matching species ID.");
  }
  if (!Number.isSafeInteger(site.rarityBasisPoints)
    || site.rarityBasisPoints < 0 || site.rarityBasisPoints > BASIS_POINT_SCALE) {
    throw new Error("Plant site rarity must be between 0 and 10000 basis points.");
  }
  const [minimumStock, maximumStock] = site.initialStockRange;
  if (!Number.isSafeInteger(minimumStock) || !Number.isSafeInteger(maximumStock)
    || minimumStock < 0 || maximumStock < minimumStock
    || maximumStock - minimumStock + 1 > 0x1_0000_0000
    || !Number.isSafeInteger(site.capacity) || site.capacity < maximumStock) {
    throw new Error("Plant site stock range and capacity are invalid.");
  }
  if (!Number.isSafeInteger(worldTick) || worldTick < 0) {
    throw new Error("Plant generation tick must be a non-negative safe integer.");
  }
  if (!plantCanGrow(species, environment)) return null;

  const key = `${worldSeed}:${site.id}:${species.id}`;
  const spawnRoll = stableHash(key) % BASIS_POINT_SCALE;
  if (spawnRoll >= site.rarityBasisPoints) return null;
  const stockRoll = stableHash(`${key}:stock`);
  const stock = minimumStock + (stockRoll % (maximumStock - minimumStock + 1));
  return {
    stock,
    capacity: site.capacity,
    growthRemainderBasisPoints: 0,
    lastGrowthTick: worldTick,
  };
}
