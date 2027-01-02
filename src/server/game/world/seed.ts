import type { WorldFactionState, WorldLocationState, WorldNpcState } from "@/game/world/types";

type NpcSeed = {
  id: string;
  name: string;
  profession: string;
  locationId: string;
  activity: string;
  state: WorldNpcState;
};

export const LOCATION_SEEDS: Array<{
  id: string;
  name: string;
  category: string;
  region: string;
  description: string;
  state: WorldLocationState;
}> = [
  {
    id: "loc-kaifeng",
    name: "Kaifeng",
    category: "settlement",
    region: "Central Plains",
    description: "A walled river city where merchants, travelers, guards and martial cultivators cross paths.",
    state: {
      schemaVersion: 1,
      connections: ["loc-bamboo-grove", "loc-jade-river"],
      environment: { season: "Spring", weather: "Clear", temperatureC: 19, hazardLevel: 1 },
    },
  },
  {
    id: "loc-bamboo-grove",
    name: "Whispering Bamboo Grove",
    category: "wilderness",
    region: "Eastern Hills",
    description: "A quiet belt of bamboo and medicinal plants. Footpaths connect the grove to Kaifeng and Azure Peak.",
    state: {
      schemaVersion: 1,
      connections: ["loc-kaifeng", "loc-azure-peak"],
      environment: { season: "Spring", weather: "Misty", temperatureC: 16, hazardLevel: 3 },
    },
  },
  {
    id: "loc-jade-river",
    name: "Jade River Crossing",
    category: "river crossing",
    region: "Central Plains",
    description: "A busy ferry crossing watched by the city guard and supplied by river traders.",
    state: {
      schemaVersion: 1,
      connections: ["loc-kaifeng"],
      environment: { season: "Spring", weather: "Breezy", temperatureC: 18, hazardLevel: 2 },
    },
  },
  {
    id: "loc-azure-peak",
    name: "Azure Peak",
    category: "mountain sect",
    region: "Eastern Hills",
    description: "A steep mountain sanctuary used by the Iron Crane Sect for martial training and meditation.",
    state: {
      schemaVersion: 1,
      connections: ["loc-bamboo-grove"],
      environment: { season: "Spring", weather: "Clouded", temperatureC: 11, hazardLevel: 5 },
    },
  },
];

export const FACTION_SEEDS: Array<{
  id: string;
  name: string;
  type: string;
  headquartersLocationId: string;
  state: WorldFactionState;
}> = [
  {
    id: "faction-iron-crane",
    name: "Iron Crane Sect",
    type: "martial sect",
    headquartersLocationId: "loc-azure-peak",
    state: {
      schemaVersion: 1,
      doctrine: "Discipline, restraint and protection of the mountain passes.",
      influence: 42,
      treasury: 180,
      goals: ["Maintain the mountain paths", "Train the next generation"],
    },
  },
  {
    id: "faction-jade-ledger",
    name: "Jade Ledger Guild",
    type: "merchant guild",
    headquartersLocationId: "loc-kaifeng",
    state: {
      schemaVersion: 1,
      doctrine: "Reliable trade, clear accounts and guarded caravan routes.",
      influence: 36,
      treasury: 420,
      goals: ["Keep Kaifeng supplied", "Secure the river crossing"],
    },
  },
  {
    id: "faction-kaifeng-watch",
    name: "Kaifeng Watch",
    type: "city authority",
    headquartersLocationId: "loc-kaifeng",
    state: {
      schemaVersion: 1,
      doctrine: "Keep public order and protect travelers within the city district.",
      influence: 30,
      treasury: 95,
      goals: ["Keep the roads safe", "Maintain the river patrol"],
    },
  },
];

export const NPC_SEEDS: NpcSeed[] = [
  {
    id: "npc-li-xue",
    name: "Li Xue",
    profession: "Herbalist",
    locationId: "loc-kaifeng",
    activity: "Preparing medicinal stock",
    state: {
      schemaVersion: 1,
      personality: { courage: 42, diligence: 82, sociability: 64, ambition: 58 },
      needs: { fatigue: 12, hunger: 18, qi: 72, wealth: 44 },
      goal: { kind: "gather", description: "Restock rare medicinal herbs", targetLocationId: "loc-bamboo-grove", progress: 0 },
      schedule: [
        { hour: 8, action: "work" }, { hour: 12, action: "socialize" },
        { hour: 15, action: "travel", locationId: "loc-bamboo-grove" },
        { hour: 16, action: "gather" },
        { hour: 19, action: "travel", locationId: "loc-kaifeng" },
        { hour: 22, action: "rest" },
      ],
      scheduledDestinationId: null,
      inventory: { "wild-herb": 4 },
      skills: { profession: 34, martial: 8 },
      factionId: "faction-jade-ledger",
    },
  },
  {
    id: "npc-chen-wei",
    name: "Chen Wei",
    profession: "City guard",
    locationId: "loc-kaifeng",
    activity: "Watching the south gate",
    state: {
      schemaVersion: 1,
      personality: { courage: 78, diligence: 76, sociability: 38, ambition: 32 },
      needs: { fatigue: 16, hunger: 24, qi: 55, wealth: 35 },
      goal: { kind: "travel", description: "Patrol the Jade River crossing", targetLocationId: "loc-jade-river", progress: 0 },
      schedule: [
        { hour: 7, action: "travel", locationId: "loc-jade-river" },
        { hour: 9, action: "work" },
        { hour: 11, action: "travel", locationId: "loc-kaifeng" },
        { hour: 18, action: "work" }, { hour: 22, action: "rest" },
      ],
      scheduledDestinationId: null,
      inventory: { "rations": 2 },
      skills: { profession: 28, martial: 26 },
      factionId: "faction-kaifeng-watch",
    },
  },
  {
    id: "npc-shen-rui",
    name: "Shen Rui",
    profession: "Iron Crane disciple",
    locationId: "loc-azure-peak",
    activity: "Meditating above the training yard",
    state: {
      schemaVersion: 1,
      personality: { courage: 66, diligence: 91, sociability: 34, ambition: 83 },
      needs: { fatigue: 10, hunger: 20, qi: 88, wealth: 16 },
      goal: { kind: "train", description: "Improve foundational sword practice", targetLocationId: "loc-azure-peak", progress: 0 },
      schedule: [
        { hour: 6, action: "train" },
        { hour: 13, action: "travel", locationId: "loc-bamboo-grove" },
        { hour: 17, action: "travel", locationId: "loc-azure-peak" },
        { hour: 18, action: "train" }, { hour: 22, action: "rest" },
      ],
      scheduledDestinationId: null,
      inventory: { "training-salve": 1 },
      skills: { profession: 10, martial: 42 },
      factionId: "faction-iron-crane",
    },
  },
  {
    id: "npc-old-du",
    name: "Old Du",
    profession: "Innkeeper",
    locationId: "loc-kaifeng",
    activity: "Opening the riverside inn",
    state: {
      schemaVersion: 1,
      personality: { courage: 24, diligence: 72, sociability: 91, ambition: 28 },
      needs: { fatigue: 8, hunger: 14, qi: 36, wealth: 62 },
      goal: { kind: "work", description: "Keep the inn supplied and profitable", targetLocationId: "loc-kaifeng", progress: 0 },
      schedule: [
        { hour: 8, action: "work" }, { hour: 12, action: "socialize" },
        { hour: 18, action: "work" }, { hour: 20, action: "socialize" },
        { hour: 23, action: "rest" },
      ],
      scheduledDestinationId: null,
      inventory: { "river-tea": 12, "river-fish": 5, "travel-rations": 8 },
      skills: { profession: 48, martial: 2 },
      factionId: "faction-jade-ledger",
    },
  },
  {
    id: "npc-bao-ren",
    name: "Bao Ren",
    profession: "Blacksmith",
    locationId: "loc-kaifeng",
    activity: "Inspecting the forge and preparing iron stock",
    state: {
      schemaVersion: 1,
      personality: { courage: 54, diligence: 88, sociability: 42, ambition: 61 },
      needs: { fatigue: 14, hunger: 22, qi: 52, wealth: 48 },
      goal: { kind: "work", description: "Keep Kaifeng's forge supplied", targetLocationId: "loc-kaifeng", progress: 0 },
      schedule: [
        { hour: 7, action: "travel", locationId: "loc-jade-river" },
        { hour: 8, action: "gather" },
        { hour: 9, action: "gather" },
        { hour: 10, action: "travel", locationId: "loc-kaifeng" },
        { hour: 12, action: "work" },
        { hour: 16, action: "work" },
        { hour: 22, action: "rest" },
      ],
      scheduledDestinationId: null,
      inventory: { "iron-sand": 2, "travel-rations": 3 },
      skills: { profession: 42, martial: 12 },
      factionId: "faction-jade-ledger",
    },
  },
  {
    id: "npc-yu-lin",
    name: "Yu Lin",
    profession: "Fisher",
    locationId: "loc-jade-river",
    activity: "Checking nets beside the ferry landing",
    state: {
      schemaVersion: 1,
      personality: { courage: 38, diligence: 74, sociability: 69, ambition: 36 },
      needs: { fatigue: 10, hunger: 20, qi: 46, wealth: 40 },
      goal: { kind: "work", description: "Supply the river crossing with fresh fish", targetLocationId: "loc-jade-river", progress: 0 },
      schedule: [
        { hour: 7, action: "gather" },
        { hour: 8, action: "gather" },
        { hour: 10, action: "work" },
        { hour: 16, action: "gather" },
        { hour: 17, action: "work" },
        { hour: 22, action: "rest" },
      ],
      scheduledDestinationId: null,
      inventory: { "river-fish": 2, "travel-rations": 3 },
      skills: { profession: 32, martial: 4 },
      factionId: "faction-jade-ledger",
    },
  },
];
