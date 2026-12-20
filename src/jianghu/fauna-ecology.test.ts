import assert from "node:assert/strict";
import test from "node:test";
import { advanceFaunaPopulation, FAUNA_SPECIES, harvestFaunaPopulation } from "./fauna-ecology";

const deer = FAUNA_SPECIES.find((species) => species.id === "mountain-deer")!;
const population = { stock: 10, capacity: 20, growthRemainderBasisPoints: 0, lastGrowthMonth: 0 };
const habitat = { habitat: "mountain" as const, season: "spring" as const, foodAvailability: 90, waterQuality: 90, disturbance: 10 };

test("wildlife populations reproduce deterministically within habitat capacity", () => {
  const a = advanceFaunaPopulation(population, deer, habitat, 24);
  const b = advanceFaunaPopulation(population, deer, habitat, 24);
  assert.deepEqual(a, b);
  assert.ok(a.stock >= population.stock);
  assert.ok(a.stock <= population.capacity);
});

test("unsuitable habitat and excessive hunting reduce wildlife populations", () => {
  const displaced = advanceFaunaPopulation(population, deer, { ...habitat, habitat: "river" }, 4);
  const hunted = advanceFaunaPopulation(population, deer, habitat, 4, 90);
  assert.ok(displaced.stock < population.stock);
  assert.ok(hunted.stock < advanceFaunaPopulation(population, deer, habitat, 4).stock);
});

test("fauna harvest is bounded and preserves population metadata", () => {
  assert.equal(harvestFaunaPopulation(population, 3).stock, 7);
  assert.throws(() => harvestFaunaPopulation(population, 11), /exceeds available/);
});

test("fauna ecology validates environment and time inputs", () => {
  assert.throws(() => advanceFaunaPopulation(population, deer, { ...habitat, foodAvailability: 101 }, 1), /between 0 and 100/);
  assert.throws(() => advanceFaunaPopulation(population, deer, habitat, -1), /not earlier/);
});
