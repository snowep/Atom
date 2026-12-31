import { z } from "zod";

export const WORLD_ID = "murim-world-01";
export const WORLD_SIMULATION_VERSION = 1;
export const MAX_OFFLINE_SIMULATION_HOURS = 72;
export const MAX_MANUAL_ADVANCE_HOURS = 24;

export const WorldActionSchema = z.enum([
  "work",
  "gather",
  "train",
  "travel",
  "socialize",
  "rest",
  "eat",
]);
export type WorldAction = z.infer<typeof WorldActionSchema>;

const DailyScheduleEntrySchema = z.object({
  hour: z.number().int().min(0).max(23),
  action: WorldActionSchema,
  locationId: z.string().optional(),
});

export const WorldNpcStateSchema = z.object({
  schemaVersion: z.literal(1),
  personality: z.object({
    courage: z.number().int().min(0).max(100),
    diligence: z.number().int().min(0).max(100),
    sociability: z.number().int().min(0).max(100),
    ambition: z.number().int().min(0).max(100),
  }),
  needs: z.object({
    fatigue: z.number().int().min(0).max(100),
    hunger: z.number().int().min(0).max(100),
    qi: z.number().int().min(0).max(100),
    wealth: z.number().int().min(0).max(100),
  }),
  goal: z.object({
    kind: WorldActionSchema,
    description: z.string().min(1).max(160),
    targetLocationId: z.string().nullable(),
    progress: z.number().int().min(0),
  }),
  schedule: z.array(DailyScheduleEntrySchema).max(24),
  // A scheduled journey persists after its authored departure hour so a
  // multi-hop route can complete without overwriting the NPC's long-term goal.
  scheduledDestinationId: z.string().nullable().default(null),
  inventory: z.record(z.string(), z.number().int().min(0).max(9999)),
  skills: z.object({
    profession: z.number().int().min(0).max(100),
    martial: z.number().int().min(0).max(100),
  }),
  factionId: z.string().nullable(),
});
export type WorldNpcState = z.infer<typeof WorldNpcStateSchema>;

export const WorldLocationStateSchema = z.object({
  schemaVersion: z.literal(1),
  connections: z.array(z.string()),
  environment: z.object({
    season: z.string(),
    weather: z.string(),
    temperatureC: z.number().int(),
    hazardLevel: z.number().int().min(0).max(10),
  }),
});
export type WorldLocationState = z.infer<typeof WorldLocationStateSchema>;

export const WorldFactionStateSchema = z.object({
  schemaVersion: z.literal(1),
  doctrine: z.string(),
  influence: z.number().int().min(0).max(1000),
  treasury: z.number().int().min(0),
  goals: z.array(z.string()),
});
export type WorldFactionState = z.infer<typeof WorldFactionStateSchema>;

export const WorldRecordStateSchema = z.object({
  schemaVersion: z.literal(1),
  simulationVersion: z.literal(WORLD_SIMULATION_VERSION),
  offlineProgressionCapHours: z.literal(MAX_OFFLINE_SIMULATION_HOURS),
});
export type WorldRecordState = z.infer<typeof WorldRecordStateSchema>;

export const WorldAdvanceRequestSchema = z.object({
  hours: z.number().int().min(1).max(MAX_MANUAL_ADVANCE_HOURS),
});

export type WorldSnapshot = {
  world: {
    id: string;
    name: string;
    clockHour: number;
    clockLabel: string;
    lastSimulatedAt: string;
    offlineProgressionCapHours: number;
    simulationVersion: number;
  };
  locations: Array<{
    id: string;
    name: string;
    category: string;
    region: string;
    description: string;
    state: WorldLocationState;
    resources: Array<{ resourceId: string; quantity: number; capacity: number }>;
  }>;
  npcs: Array<{
    id: string;
    name: string;
    profession: string;
    activity: string;
    locationId: string;
    locationName: string;
    state: WorldNpcState;
    memoryCount: number;
  }>;
  factions: Array<{
    id: string;
    name: string;
    type: string;
    headquartersLocationId: string;
    state: WorldFactionState;
  }>;
  relationships: Array<{
    fromNpcId: string;
    toNpcId: string;
    affinity: number;
    trust: number;
  }>;
  events: Array<{
    id: string;
    locationId: string | null;
    eventType: string;
    title: string;
    description: string;
    clockHour: number;
    createdAt: string;
  }>;
  markets: Array<{
    locationId: string;
    itemId: string;
    stock: number;
    basePrice: number;
    currentPrice: number;
    supply: number;
    demand: number;
  }>;
};
