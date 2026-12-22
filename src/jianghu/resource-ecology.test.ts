import assert from "node:assert/strict";
import test from "node:test";
import { HERB_CODEX } from "./player-content";
import {
  HERB_SPECIES, REGION_ONE_HERB_SITES, validateRegionalHerbSites,
  advancePlantPopulation,
  harvestPlantPopulation,
  generatePlantPopulation,
  plantCanGrow,
  plantGrowthBasisPointsPerTick,
  type PlantEnvironment,
  type PlantPopulation,
} from "./resource-ecology";

const frostLotus = HERB_SPECIES.find((species) => species.id === "frost-lotus")!;
const moonHerb = HERB_SPECIES.find((species) => species.id === "moon-herb")!;
const emberRoot = HERB_SPECIES.find((species) => species.id === "ember-root")!;

const coldWetland: PlantEnvironment = {
  habitat: "wetland",
  season: "winter",
  weather: "fog",
  soilFertility: 80,
  moisture: 90,
  sunlight: 30,
};

const population: PlantPopulation = {
  stock: 2,
  capacity: 5,
  growthRemainderBasisPoints: 0,
  lastGrowthTick: 0,
};

test("herb species have distinct habitat and seasonal requirements", () => {
  assert.equal(plantCanGrow(frostLotus, coldWetland), true);
  assert.equal(plantCanGrow(moonHerb, coldWetland), false);
  assert.equal(plantCanGrow(emberRoot, coldWetland), false);
});

test("growth rate responds deterministically to seasonal and weather conditions", () => {
  const winterFog = plantGrowthBasisPointsPerTick(frostLotus, coldWetland);
  const summerDrought = plantGrowthBasisPointsPerTick(frostLotus, {
    ...coldWetland,
    season: "summer",
    weather: "drought",
  });
  assert.ok(winterFog > summerDrought);
  assert.equal(winterFog, plantGrowthBasisPointsPerTick(frostLotus, coldWetland));
});

test("population growth uses fixed-point arithmetic and advances directly to a world tick", () => {
  const oneTick = advancePlantPopulation(population, frostLotus, coldWetland, 1);
  const tenTicks = advancePlantPopulation(population, frostLotus, coldWetland, 10);
  const chained = advancePlantPopulation(oneTick, frostLotus, coldWetland, 10);
  assert.deepEqual(tenTicks, chained);
  assert.ok(tenTicks.stock >= population.stock);
  assert.equal(tenTicks.lastGrowthTick, 10);
});

test("growth cannot exceed carrying capacity and does not bank excess growth", () => {
  const full = advancePlantPopulation(
    { stock: 4, capacity: 5, growthRemainderBasisPoints: 9999, lastGrowthTick: 0 },
    frostLotus,
    coldWetland,
    1000,
  );
  assert.equal(full.stock, 5);
  assert.equal(full.growthRemainderBasisPoints, 0);
  assert.equal(advancePlantPopulation(full, frostLotus, coldWetland, 2000).stock, 5);
});

test("unsuitable habitat or environment stops growth without killing the population", () => {
  const unsuitable = advancePlantPopulation(population, frostLotus, {
    ...coldWetland,
    habitat: "cave",
    moisture: 0,
  }, 100);
  assert.equal(unsuitable.stock, population.stock);
  assert.equal(unsuitable.lastGrowthTick, 100);
});

test("harvesting depletes a population without changing its growth clock", () => {
  const harvested = harvestPlantPopulation(population, 1);
  assert.deepEqual(harvested, { ...population, stock: 1 });
  assert.throws(() => harvestPlantPopulation(population, 3), /exceeds available/);
  assert.throws(() => harvestPlantPopulation(population, 0), /positive integer/);
});

test("invalid environmental percentages and backwards ticks are rejected", () => {
  assert.throws(() => plantCanGrow(frostLotus, { ...coldWetland, moisture: 101 }), /between 0 and 100/);
  assert.throws(() => advancePlantPopulation(population, frostLotus, coldWetland, -1), /not earlier/);
});

test("seeded plant sites generate stable populations without runtime randomness", () => {
  const site = {
    id: "hidden-cave-frost-lotus",
    speciesId: "frost-lotus",
    rarityBasisPoints: 10000,
    initialStockRange: [1, 3] as const,
    capacity: 5,
  };
  const first = generatePlantPopulation("jianghu-world-seed", site, frostLotus, coldWetland, 42);
  const second = generatePlantPopulation("jianghu-world-seed", site, frostLotus, coldWetland, 42);
  assert.deepEqual(first, second);
  assert.ok(first);
  assert.ok(first.stock >= 1 && first.stock <= 3);
  assert.equal(first.lastGrowthTick, 42);
});

test("rare plant sites can be absent and unsuitable habitats cannot spawn herbs", () => {
  const site = {
    id: "rare-cave-herb",
    speciesId: "frost-lotus",
    rarityBasisPoints: 0,
    initialStockRange: [1, 2] as const,
    capacity: 3,
  };
  assert.equal(generatePlantPopulation("jianghu-world-seed", site, frostLotus, coldWetland, 0), null);
  assert.equal(generatePlantPopulation("jianghu-world-seed", { ...site, rarityBasisPoints: 10000 }, frostLotus, {
    ...coldWetland,
    habitat: "cave",
  }, 0), null);
});


test("all twelve Codex herbs have deterministic ecology definitions and mapped Region 1 sites", () => {
  const codexIds = HERB_CODEX.map((herb) => herb.id).sort();
  const speciesIds = HERB_SPECIES.map((species) => species.id).sort();
  assert.deepEqual(speciesIds, codexIds);
  assert.equal(REGION_ONE_HERB_SITES.length, HERB_CODEX.length + 1);
  assert.deepEqual(validateRegionalHerbSites(), []);
  for (const site of REGION_ONE_HERB_SITES) {
    assert.ok(site.locationId.trim());
    assert.ok(site.rarityBasisPoints >= 0 && site.rarityBasisPoints <= 10000);
    assert.ok(site.capacity >= site.initialStockRange[1]);
  }
});
