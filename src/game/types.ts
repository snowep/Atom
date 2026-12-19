export type ResourceId = "energy" | "quarks" | "electrons" | "hydrogen";

export type ResourceState = Record<ResourceId, number>;

export type StructureId = "quantumField" | "particleCondenser" | "stellarNursery";

export type StructureState = Record<StructureId, number>;

export interface GameSave {
  version: 1;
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