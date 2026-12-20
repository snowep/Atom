export type FaunaHabitat = "forest" | "wetland" | "mountain" | "grassland" | "river";
export type FaunaSeason = "spring" | "summer" | "autumn" | "winter";

export type FaunaEnvironment = {
  habitat: FaunaHabitat;
  season: FaunaSeason;
  foodAvailability: number;
  waterQuality: number;
  disturbance: number;
};

export type FaunaSpeciesDefinition = {
  id: string;
  suitableHabitats: readonly FaunaHabitat[];
  seasonalGrowthBasisPoints: Readonly<Record<FaunaSeason, number>>;
  baseGrowthBasisPointsPerMonth: number;
  minimumFood: number;
  minimumWaterQuality: number;
  disturbanceTolerance: number;
};

export type FaunaPopulation = {
  stock: number;
  capacity: number;
  growthRemainderBasisPoints: number;
  lastGrowthMonth: number;
};

const SCALE = 10_000;

export const FAUNA_SPECIES: readonly FaunaSpeciesDefinition[] = [
  { id: "mountain-deer", suitableHabitats: ["mountain", "forest"], seasonalGrowthBasisPoints: { spring: 10000, summer: 8000, autumn: 6500, winter: 2500 }, baseGrowthBasisPointsPerMonth: 900, minimumFood: 30, minimumWaterQuality: 20, disturbanceTolerance: 65 },
  { id: "wild-hare", suitableHabitats: ["grassland", "forest"], seasonalGrowthBasisPoints: { spring: 10000, summer: 9000, autumn: 7500, winter: 5000 }, baseGrowthBasisPointsPerMonth: 1500, minimumFood: 20, minimumWaterQuality: 10, disturbanceTolerance: 75 },
  { id: "wild-boar", suitableHabitats: ["forest"], seasonalGrowthBasisPoints: { spring: 8000, summer: 10000, autumn: 9000, winter: 3500 }, baseGrowthBasisPointsPerMonth: 1100, minimumFood: 45, minimumWaterQuality: 20, disturbanceTolerance: 80 },
  { id: "mountain-pheasant", suitableHabitats: ["forest", "grassland"], seasonalGrowthBasisPoints: { spring: 10000, summer: 9000, autumn: 7000, winter: 3000 }, baseGrowthBasisPointsPerMonth: 1200, minimumFood: 25, minimumWaterQuality: 15, disturbanceTolerance: 45 },
  { id: "river-carp", suitableHabitats: ["river", "wetland"], seasonalGrowthBasisPoints: { spring: 8500, summer: 10000, autumn: 9000, winter: 5000 }, baseGrowthBasisPointsPerMonth: 1300, minimumFood: 25, minimumWaterQuality: 55, disturbanceTolerance: 55 },
] as const;

function validatePopulation(population: FaunaPopulation): void {
  if (!Number.isSafeInteger(population.stock) || !Number.isSafeInteger(population.capacity)
    || population.stock < 0 || population.capacity < 0 || population.stock > population.capacity) {
    throw new Error("Fauna stock and capacity must be valid non-negative integers.");
  }
  if (!Number.isSafeInteger(population.growthRemainderBasisPoints)
    || population.growthRemainderBasisPoints < 0 || population.growthRemainderBasisPoints >= SCALE) {
    throw new Error("Fauna growth remainder must be between 0 and 9999 basis points.");
  }
  if (!Number.isSafeInteger(population.lastGrowthMonth) || population.lastGrowthMonth < 0) {
    throw new Error("Fauna last growth month must be a non-negative integer.");
  }
}

function percentage(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0 || value > 100) {
    throw new Error(`${label} must be an integer between 0 and 100.`);
  }
}

export function advanceFaunaPopulation(
  population: FaunaPopulation,
  species: FaunaSpeciesDefinition,
  environment: FaunaEnvironment,
  targetMonth: number,
  huntingPressure = 0,
): FaunaPopulation {
  validatePopulation(population);
  for (const [label, value] of [
    ["Food availability", environment.foodAvailability],
    ["Water quality", environment.waterQuality],
    ["Disturbance", environment.disturbance],
    ["Hunting pressure", huntingPressure],
  ] as const) percentage(value, label);
  if (!Number.isSafeInteger(targetMonth) || targetMonth < population.lastGrowthMonth) {
    throw new Error("Fauna target month must be a safe integer not earlier than the last growth month.");
  }
  const elapsed = targetMonth - population.lastGrowthMonth;
  if (elapsed === 0) return population;
  if (!species.suitableHabitats.includes(environment.habitat)) {
    return { ...population, stock: Math.max(0, population.stock - elapsed), growthRemainderBasisPoints: 0, lastGrowthMonth: targetMonth };
  }
  const foodFactor = environment.foodAvailability < species.minimumFood ? 0 : Math.min(SCALE, environment.foodAvailability * 100);
  const waterFactor = environment.waterQuality < species.minimumWaterQuality ? 0 : Math.min(SCALE, environment.waterQuality * 100);
  const disturbanceFactor = environment.disturbance > species.disturbanceTolerance
    ? Math.max(0, SCALE - (environment.disturbance - species.disturbanceTolerance) * 200)
    : SCALE;
  const huntingFactor = Math.max(0, SCALE - huntingPressure * 75);
  const seasonalFactor = species.seasonalGrowthBasisPoints[environment.season];
  let rate = species.baseGrowthBasisPointsPerMonth;
  rate = Math.floor(rate * seasonalFactor / SCALE);
  rate = Math.floor(rate * foodFactor / SCALE);
  rate = Math.floor(rate * waterFactor / SCALE);
  rate = Math.floor(rate * disturbanceFactor / SCALE);
  rate = Math.floor(rate * huntingFactor / SCALE);
  const accumulated = population.growthRemainderBasisPoints + elapsed * rate;
  if (!Number.isSafeInteger(accumulated)) throw new Error("Fauna growth calculation exceeded the safe integer range.");
  const grown = Math.floor(accumulated / SCALE);
  const stock = Math.max(0, Math.min(population.capacity, population.stock + grown - Math.floor(elapsed * huntingPressure / 35)));
  return {
    stock,
    capacity: population.capacity,
    growthRemainderBasisPoints: stock >= population.capacity ? 0 : accumulated % SCALE,
    lastGrowthMonth: targetMonth,
  };
}

export function harvestFaunaPopulation(population: FaunaPopulation, quantity: number): FaunaPopulation {
  validatePopulation(population);
  if (!Number.isSafeInteger(quantity) || quantity <= 0) throw new Error("Hunting quantity must be a positive integer.");
  if (quantity > population.stock) throw new Error("Hunting quantity exceeds available fauna stock.");
  return { ...population, stock: population.stock - quantity };
}
