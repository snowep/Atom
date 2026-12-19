import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceTime,
  canAfford,
  createInitialSave,
  getRates,
  getStructureCost,
  MAX_OFFLINE_SECONDS,
  parseSave,
  purchaseStructure,
  unlockMilestone,
} from "./engine";

test("new universe starts with passive energy and no automatic evolution", () => {
  const save = createInitialSave(1_000);
  assert.equal(save.resources.energy, 0);
  assert.equal(getRates(save).energy, 1);
  assert.equal(save.unlockedMilestones.length, 0);
  assert.equal(save.structures.particleCondenser, 0);
});

test("elapsed time accumulates resources without advancing milestones", () => {
  const save = createInitialSave(1_000);
  const advanced = advanceTime(save, 60);
  assert.equal(advanced.resources.energy, 60);
  assert.equal(advanced.unlockedMilestones.length, 0);
});

test("offline accumulation is capped at seven days", () => {
  const save = createInitialSave(1_000);
  const advanced = advanceTime(save, MAX_OFFLINE_SECONDS * 3);
  assert.equal(advanced.resources.energy, MAX_OFFLINE_SECONDS);
  assert.equal(advanced.totalPlaySeconds, MAX_OFFLINE_SECONDS);
});

test("structure costs scale with each owned unit", () => {
  const first = getStructureCost("quantumField", 0);
  const second = getStructureCost("quantumField", 1);
  assert.equal(first[0].amount, 25);
  assert.ok(second[0].amount > first[0].amount);
});

test("quantum fields increase passive energy generation", () => {
  const save = createInitialSave();
  save.resources.energy = 100;
  const purchased = purchaseStructure(save, "quantumField");
  assert.ok(purchased);
  assert.equal(purchased.structures.quantumField, 1);
  assert.equal(getRates(purchased).energy, 1.5);
});

test("particle production remains locked until the first-particles milestone", () => {
  const save = createInitialSave();
  save.resources.energy = 1_000;
  assert.equal(purchaseStructure(save, "particleCondenser"), null);
  const discovered = unlockMilestone(save, "first-particles");
  assert.ok(discovered);
  const built = purchaseStructure(discovered, "particleCondenser");
  assert.ok(built);
  assert.equal(getRates(built).quarks, 0.25);
  assert.equal(getRates(built).electrons, 0.25);
});

test("first atoms require the particle milestone and all listed resources", () => {
  const save = createInitialSave();
  save.resources.energy = 1_000;
  save.resources.quarks = 100;
  save.resources.electrons = 100;
  assert.equal(unlockMilestone(save, "first-atoms"), null);
  const particles = unlockMilestone(save, "first-particles");
  assert.ok(particles);
  const atoms = unlockMilestone(particles, "first-atoms");
  assert.ok(atoms);
  assert.ok(atoms.unlockedMilestones.includes("first-atoms"));
});

test("affordability checks every resource in a multi-resource cost", () => {
  assert.equal(canAfford(
    { energy: 100, quarks: 10, electrons: 20, hydrogen: 0, helium: 0 },
    [{ resource: "energy", amount: 100 }, { resource: "quarks", amount: 11 }],
  ), false);
});

test("first stars require the atomic epoch and the hydrogen reserve", () => {
  const initial = createInitialSave();
  initial.resources.energy = 10_000;
  initial.resources.quarks = 100;
  initial.resources.electrons = 100;
  initial.resources.hydrogen = 1_000;
  assert.equal(unlockMilestone(initial, "first-stars"), null);
  const particles = unlockMilestone(initial, "first-particles");
  assert.ok(particles);
  const atoms = unlockMilestone(particles, "first-atoms");
  assert.ok(atoms);
  const stars = unlockMilestone(atoms, "first-stars");
  assert.ok(stars);
  assert.ok(stars.unlockedMilestones.includes("first-stars"));
  assert.equal(stars.resources.hydrogen, 500);
});

test("idle time never authorizes the first stars automatically", () => {
  const save = createInitialSave();
  save.resources.energy = 10_000;
  save.resources.hydrogen = 10_000;
  const advanced = advanceTime(save, MAX_OFFLINE_SECONDS);
  assert.equal(advanced.unlockedMilestones.includes("first-stars"), false);
});

test("stellar fusion core consumes four hydrogen per helium and produces energy", () => {
  const save = createInitialSave();
  save.unlockedMilestones = ["first-particles", "first-atoms", "first-stars"];
  save.resources.energy = 10_000;
  save.resources.hydrogen = 2_000;
  const built = purchaseStructure(save, "stellarCore");
  assert.ok(built);
  const advanced = advanceTime(built, 10);
  assert.equal(advanced.resources.helium, 0.4);
  assert.equal(advanced.resources.hydrogen, 998.4);
  assert.equal(advanced.resources.energy, built.resources.energy + 14);
});

test("stellar fusion stops at available hydrogen and never creates negative reserves", () => {
  const save = createInitialSave();
  save.unlockedMilestones = ["first-particles", "first-atoms", "first-stars"];
  save.resources.energy = 10_000;
  save.resources.hydrogen = 1_002;
  const built = purchaseStructure(save, "stellarCore");
  assert.ok(built);
  const advanced = advanceTime(built, 100);
  assert.equal(advanced.resources.hydrogen, 0);
  assert.equal(advanced.resources.helium, 0.5);
  assert.equal(advanced.resources.energy, built.resources.energy + 105);
  assert.ok(advanced.resources.hydrogen >= 0);
});

test("helium discovery requires the preceding first-stars milestone and player authorization", () => {
  const save = createInitialSave();
  save.unlockedMilestones = ["first-particles", "first-atoms"];
  save.resources.energy = 10_000;
  save.resources.helium = 1_000;
  assert.equal(unlockMilestone(save, "first-helium"), null);
  save.unlockedMilestones.push("first-stars");
  const discovered = unlockMilestone(save, "first-helium");
  assert.ok(discovered);
  assert.ok(discovered.unlockedMilestones.includes("first-helium"));
});

test("version 1 saves migrate with zero helium and no stellar cores", () => {
  const legacy = {
    version: 1,
    resources: { energy: 500, quarks: 10, electrons: 10, hydrogen: 5 },
    structures: { quantumField: 1, particleCondenser: 0, stellarNursery: 0 },
    unlockedMilestones: ["first-particles"],
    lastSavedAt: 123,
    totalPlaySeconds: 45,
  };
  const migrated = parseSave(JSON.stringify(legacy));
  assert.ok(migrated);
  assert.equal(migrated.version, 2);
  assert.equal(migrated.resources.helium, 0);
  assert.equal(migrated.structures.stellarCore, 0);
  assert.equal(migrated.resources.energy, 500);
});

test("idle time never discovers helium automatically", () => {
  const save = createInitialSave();
  save.resources.energy = 10_000;
  save.resources.hydrogen = 10_000;
  save.unlockedMilestones = ["first-particles", "first-atoms", "first-stars"];
  const built = purchaseStructure(save, "stellarCore");
  assert.ok(built);
  const advanced = advanceTime(built, 100_000);
  assert.equal(advanced.unlockedMilestones.includes("first-helium"), false);
});
