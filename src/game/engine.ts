import type { Cost, GameSave, Milestone, ResourceId, StructureId } from "./types";

export const SAVE_KEY = "atom-idle-save-v1";
export const MAX_OFFLINE_SECONDS = 60 * 60 * 24 * 7;
const HYDROGEN_PER_HELIUM = 4;
const ENERGY_PER_HELIUM = 10;
const HELIUM_PER_CORE_SECOND = 0.04;

export const RESOURCE_INFO: Record<ResourceId, { name: string; symbol: string; description: string }> = {
  energy: { name: "Energy", symbol: "E", description: "The first measurable reserve of the young universe." },
  quarks: { name: "Quarks", symbol: "q", description: "Elementary building blocks used here to model early matter." },
  electrons: { name: "Electrons", symbol: "e⁻", description: "Fundamental particles that will participate in atomic formation." },
  hydrogen: { name: "Hydrogen", symbol: "H", description: "The first and simplest atomic element in this model." },
  helium: { name: "Helium", symbol: "He", description: "A stellar fusion product. Four hydrogen units are abstracted into one helium unit." },
};

export const MILESTONES: Milestone[] = [
  {
    id: "first-particles",
    title: "The First Particles",
    era: "Particle epoch",
    description: "The universe cools enough for a particle-based resource economy to take shape.",
    costs: [{ resource: "energy", amount: 120 }],
    unlocks: "Quarks, electrons, and particle production.",
  },
  {
    id: "first-atoms",
    title: "The First Atoms",
    era: "Atomic epoch",
    description: "About 380,000 years after the Big Bang, the expanding universe cools enough for electrons and nuclei to form neutral atoms. Light can travel freely.",
    costs: [{ resource: "energy", amount: 350 }, { resource: "quarks", amount: 60 }, { resource: "electrons", amount: 60 }],
    unlocks: "Hydrogen and the atomic era.",
  },
  {
    id: "first-stars",
    title: "The First Stars",
    era: "Cosmic dawn",
    description: "After a long, starless interval, gravity gathers primordial hydrogen and helium into dense clouds. The first stars ignite during the universe's first few hundred million years.",
    costs: [{ resource: "energy", amount: 2_500 }, { resource: "hydrogen", amount: 500 }],
    unlocks: "Stellar fusion and the first heavy-element factories.",
  },
  {
    id: "first-helium",
    title: "Stellar Helium",
    era: "Stellar nucleosynthesis",
    description: "The Observer records helium produced inside stars. In this simplified model, four hydrogen units are consumed for each helium unit, releasing an abstract energy yield.",
    costs: [{ resource: "energy", amount: 5_000 }, { resource: "helium", amount: 100 }],
    unlocks: "The helium record in the Chronicle and the next stage of stellar evolution.",
  },
];

export const STRUCTURES: Record<StructureId, {
  name: string;
  description: string;
  baseCost: Cost[];
  requirement?: string;
}> = {
  quantumField: {
    name: "Quantum Field",
    description: "Stabilizes a small additional flow of cosmic energy.",
    baseCost: [{ resource: "energy", amount: 25 }],
  },
  particleCondenser: {
    name: "Particle Condenser",
    description: "Produces quarks and electrons from the available energy reserve.",
    baseCost: [{ resource: "energy", amount: 90 }],
    requirement: "first-particles",
  },
  stellarNursery: {
    name: "Atomic Synthesis Array",
    description: "A simplified model for assembling hydrogen atoms from particle reserves.",
    baseCost: [{ resource: "energy", amount: 180 }, { resource: "quarks", amount: 35 }, { resource: "electrons", amount: 35 }],
    requirement: "first-atoms",
  },
  stellarCore: {
    name: "Stellar Fusion Core",
    description: "Consumes hydrogen to produce helium and release usable energy. Production stops when hydrogen runs out.",
    baseCost: [{ resource: "energy", amount: 1_500 }, { resource: "hydrogen", amount: 1_000 }],
    requirement: "first-stars",
  },
};

export function createInitialSave(now = Date.now()): GameSave {
  return {
    version: 2,
    resources: { energy: 0, quarks: 0, electrons: 0, hydrogen: 0, helium: 0 },
    structures: { quantumField: 0, particleCondenser: 0, stellarNursery: 0, stellarCore: 0 },
    unlockedMilestones: [],
    lastSavedAt: now,
    totalPlaySeconds: 0,
  };
}

export function getRates(save: GameSave): Record<ResourceId, number> {
  const stellarUnlocked = save.unlockedMilestones.includes("first-stars");
  const potentialHeliumRate = stellarUnlocked && save.resources.hydrogen > 0
    ? save.structures.stellarCore * HELIUM_PER_CORE_SECOND
    : 0;
  return {
    energy: 1 + save.structures.quantumField * 0.5 + potentialHeliumRate * ENERGY_PER_HELIUM,
    quarks: save.unlockedMilestones.includes("first-particles") ? save.structures.particleCondenser * 0.25 : 0,
    electrons: save.unlockedMilestones.includes("first-particles") ? save.structures.particleCondenser * 0.25 : 0,
    hydrogen: (save.unlockedMilestones.includes("first-atoms") ? save.structures.stellarNursery * 0.1 : 0) - potentialHeliumRate * HYDROGEN_PER_HELIUM,
    helium: potentialHeliumRate,
  };
}

export function advanceTime(save: GameSave, elapsedSeconds: number): GameSave {
  const elapsed = Math.max(0, Math.min(elapsedSeconds, MAX_OFFLINE_SECONDS));
  const resources = { ...save.resources };
  const rates = getRates(save);
  const stellarUnlocked = save.unlockedMilestones.includes("first-stars");

  resources.energy += (1 + save.structures.quantumField * 0.5) * elapsed;
  resources.quarks += rates.quarks * elapsed;
  resources.electrons += rates.electrons * elapsed;
  resources.hydrogen += (save.unlockedMilestones.includes("first-atoms") ? save.structures.stellarNursery * 0.1 : 0) * elapsed;

  if (stellarUnlocked && save.structures.stellarCore > 0) {
    const potentialHelium = save.structures.stellarCore * HELIUM_PER_CORE_SECOND * elapsed;
    const producedHelium = Math.min(potentialHelium, resources.hydrogen / HYDROGEN_PER_HELIUM);
    resources.hydrogen -= producedHelium * HYDROGEN_PER_HELIUM;
    resources.helium += producedHelium;
    resources.energy += producedHelium * ENERGY_PER_HELIUM;
  }

  return {
    ...save,
    resources,
    lastSavedAt: Date.now(),
    totalPlaySeconds: save.totalPlaySeconds + elapsed,
  };
}

export function getStructureCost(id: StructureId, owned: number): Cost[] {
  const multiplier = Math.pow(1.16, owned);
  return STRUCTURES[id].baseCost.map((cost) => ({
    resource: cost.resource,
    amount: Math.ceil(cost.amount * multiplier),
  }));
}

export function canAfford(resources: GameSave["resources"], costs: Cost[]): boolean {
  return costs.every((cost) => resources[cost.resource] >= cost.amount);
}

export function spend(resources: GameSave["resources"], costs: Cost[]): GameSave["resources"] {
  const next = { ...resources };
  costs.forEach(({ resource, amount }) => {
    next[resource] -= amount;
  });
  return next;
}

export function purchaseStructure(save: GameSave, id: StructureId): GameSave | null {
  const definition = STRUCTURES[id];
  if (definition.requirement && !save.unlockedMilestones.includes(definition.requirement)) return null;
  const costs = getStructureCost(id, save.structures[id]);
  if (!canAfford(save.resources, costs)) return null;
  return {
    ...save,
    resources: spend(save.resources, costs),
    structures: { ...save.structures, [id]: save.structures[id] + 1 },
    lastSavedAt: Date.now(),
  };
}

export function unlockMilestone(save: GameSave, id: string): GameSave | null {
  const milestoneIndex = MILESTONES.findIndex((item) => item.id === id);
  const milestone = MILESTONES[milestoneIndex];
  const previousMilestone = milestoneIndex > 0 ? MILESTONES[milestoneIndex - 1] : undefined;
  if (
    !milestone ||
    (previousMilestone && !save.unlockedMilestones.includes(previousMilestone.id)) ||
    save.unlockedMilestones.includes(id) ||
    !canAfford(save.resources, milestone.costs)
  ) return null;
  return {
    ...save,
    resources: spend(save.resources, milestone.costs),
    unlockedMilestones: [...save.unlockedMilestones, id],
    lastSavedAt: Date.now(),
  };
}

export function formatAmount(value: number): string {
  if (value >= 1_000_000_000) return (value / 1_000_000_000).toFixed(2) + "B";
  if (value >= 1_000_000) return (value / 1_000_000).toFixed(2) + "M";
  if (value >= 1_000) return (value / 1_000).toFixed(2) + "K";
  return value.toFixed(value < 10 ? 1 : 0);
}

export function formatDuration(seconds: number): string {
  const whole = Math.floor(seconds);
  const days = Math.floor(whole / 86400);
  const hours = Math.floor((whole % 86400) / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m ${whole % 60}s`;
}

export function parseSave(raw: string): GameSave | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    type SaveCandidate = {
      version?: number;
      resources?: Partial<GameSave["resources"]>;
      structures?: Partial<GameSave["structures"]>;
      unlockedMilestones?: unknown;
      lastSavedAt?: number;
      totalPlaySeconds?: number;
    };
    const candidate = value as SaveCandidate;
    const sourceVersion = Number(candidate.version);
    if ((sourceVersion !== 1 && sourceVersion !== 2) || !candidate.resources || !candidate.structures || !Array.isArray(candidate.unlockedMilestones)) return null;
    const initial = createInitialSave();
    const resources = { ...initial.resources, ...candidate.resources, helium: sourceVersion === 1 ? 0 : candidate.resources.helium };
    const structures = { ...initial.structures, ...candidate.structures, stellarCore: sourceVersion === 1 ? 0 : candidate.structures.stellarCore };
    const resourceIds: ResourceId[] = ["energy", "quarks", "electrons", "hydrogen", "helium"];
    const structureIds: StructureId[] = ["quantumField", "particleCondenser", "stellarNursery", "stellarCore"];
    for (const id of resourceIds) {
      if (typeof resources[id] !== "number" || !Number.isFinite(resources[id]) || resources[id]! < 0) return null;
    }
    for (const id of structureIds) {
      if (typeof structures[id] !== "number" || !Number.isInteger(structures[id]) || structures[id]! < 0) return null;
    }
    return {
      ...initial,
      ...candidate,
      version: 2,
      resources: resources as GameSave["resources"],
      structures: structures as GameSave["structures"],
      unlockedMilestones: candidate.unlockedMilestones.filter((id): id is string => typeof id === "string"),
    };
  } catch {
    return null;
  }
}