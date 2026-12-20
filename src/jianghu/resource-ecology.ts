export type PlantHabitat = "forest" | "wetland" | "mountain" | "grassland" | "cave" | "riverbank";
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
] as const;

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
