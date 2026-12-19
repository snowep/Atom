export type ResourceId = "energy" | "quarks" | "electrons" | "hydrogen" | "helium";

export type ResourceState = Record<ResourceId, number>;

export type StructureId = "quantumField" | "particleCondenser" | "stellarNursery" | "stellarCore";

export type StructureState = Record<StructureId, number>;

export interface GameSave {
  version: 2;
  resources: ResourceState;
  structures: StructureState;
  unlockedMilestones: string[];
  lastSavedAt: number;
  totalPlaySeconds: number;
}

export interface Cost {
  resource: ResourceId;
  amount: number;
}

export interface Milestone {
  id: string;
  title: string;
  era: string;
  description: string;
  costs: Cost[];
  unlocks: string;
}