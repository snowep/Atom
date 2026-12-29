import type { EquipmentItemId } from "@/game/items/catalog";

export type CraftingRecipe = {
  id: string;
  version: number;
  name: string;
  description: string;
  locationId: string;
  station: "herbalist" | "smithy";
  durationHours: number;
  ingredients: Array<{ itemId: EquipmentItemId; quantity: number }>;
  output: { itemId: EquipmentItemId; quantity: number };
};

export const CRAFTING_RECIPES: readonly CraftingRecipe[] = [
  {
    id: "medicinal-salve",
    version: 1,
    name: "Medicinal Salve",
    description: "A restorative salve prepared from fresh herbs and mountain ginseng.",
    locationId: "loc-kaifeng",
    station: "herbalist",
    durationHours: 1,
    ingredients: [
      { itemId: "herb-bundle", quantity: 2 },
      { itemId: "mountain-ginseng", quantity: 1 },
    ],
    output: { itemId: "medicinal-salve", quantity: 1 },
  },
  {
    id: "iron-ingot",
    version: 1,
    name: "Iron Ingot",
    description: "Refine river iron sand into a usable smithing ingot.",
    locationId: "loc-kaifeng",
    station: "smithy",
    durationHours: 2,
    ingredients: [{ itemId: "iron-sand", quantity: 3 }],
    output: { itemId: "iron-ingot", quantity: 1 },
  },
  {
    id: "forge-straight-sword",
    version: 1,
    name: "Forge a Straight Sword",
    description: "Shape refined iron into a balanced straight sword.",
    locationId: "loc-kaifeng",
    station: "smithy",
    durationHours: 4,
    ingredients: [{ itemId: "iron-ingot", quantity: 2 }],
    output: { itemId: "straight-sword", quantity: 1 },
  },
  {
    id: "craft-wooden-staff",
    version: 1,
    name: "Craft a Training Staff",
    description: "Shape resilient spirit bamboo into a balanced training staff.",
    locationId: "loc-kaifeng",
    station: "smithy",
    durationHours: 2,
    ingredients: [{ itemId: "spirit-bamboo", quantity: 3 }],
    output: { itemId: "wooden-staff", quantity: 1 },
  },
  {
    id: "prepare-dried-herbs",
    version: 1,
    name: "Prepare Dried Herbs",
    description: "Dry and bundle fresh herbs into a shelf-stable medicinal supply.",
    locationId: "loc-kaifeng",
    station: "herbalist",
    durationHours: 1,
    ingredients: [{ itemId: "herb-bundle", quantity: 2 }],
    output: { itemId: "dried-herb-bundle", quantity: 1 },
  },
  {
    id: "pack-travel-rations",
    version: 1,
    name: "Pack Travel Rations",
    description: "Pack river fish and fragrant tea into two compact meals for the road.",
    locationId: "loc-kaifeng",
    station: "herbalist",
    durationHours: 1,
    ingredients: [
      { itemId: "river-fish", quantity: 1 },
      { itemId: "river-tea", quantity: 1 },
    ],
    output: { itemId: "travel-rations", quantity: 2 },
  },
  {
    id: "forge-spear",
    version: 1,
    name: "Forge a Spear",
    description: "Fit a tempered iron head to a resilient spirit-bamboo shaft.",
    locationId: "loc-kaifeng",
    station: "smithy",
    durationHours: 3,
    ingredients: [
      { itemId: "iron-ingot", quantity: 1 },
      { itemId: "spirit-bamboo", quantity: 1 },
    ],
    output: { itemId: "spear", quantity: 1 },
  },
  {
    id: "carve-shortbow",
    version: 1,
    name: "Carve a Shortbow",
    description: "Steam, bend and bind four resilient spirit-bamboo stalks into a compact bow.",
    locationId: "loc-kaifeng",
    station: "smithy",
    durationHours: 3,
    ingredients: [{ itemId: "spirit-bamboo", quantity: 4 }],
    output: { itemId: "shortbow", quantity: 1 },
  },
  {
    id: "forge-shield",
    version: 1,
    name: "Forge a Shield",
    description: "Reinforce a compact wooden core with a shaped iron face and fittings.",
    locationId: "loc-kaifeng",
    station: "smithy",
    durationHours: 3,
    ingredients: [
      { itemId: "iron-ingot", quantity: 1 },
      { itemId: "spirit-bamboo", quantity: 1 },
    ],
    output: { itemId: "shield", quantity: 1 },
  },
  {
    id: "forge-chain-shirt",
    version: 1,
    name: "Forge a Chain Shirt",
    description: "Draw and link refined iron into a protective shirt of interlocking rings.",
    locationId: "loc-kaifeng",
    station: "smithy",
    durationHours: 6,
    ingredients: [{ itemId: "iron-ingot", quantity: 3 }],
    output: { itemId: "chain-shirt", quantity: 1 },
  },
  {
    id: "forge-ring-mail",
    version: 1,
    name: "Forge Ring Mail",
    description: "Reinforce a fitted leather coat with carefully spaced iron rings.",
    locationId: "loc-kaifeng",
    station: "smithy",
    durationHours: 5,
    ingredients: [
      { itemId: "iron-ingot", quantity: 2 },
      { itemId: "leather-armor", quantity: 1 },
    ],
    output: { itemId: "ring-mail", quantity: 1 },
  },
  {
    id: "forge-chain-mail",
    version: 1,
    name: "Forge Chain Mail",
    description: "Upgrade a finished chain shirt with additional linked iron rings and reinforced closures.",
    locationId: "loc-kaifeng",
    station: "smithy",
    durationHours: 5,
    ingredients: [
      { itemId: "chain-shirt", quantity: 1 },
      { itemId: "iron-ingot", quantity: 1 },
    ],
    output: { itemId: "chain-mail", quantity: 1 },
  },
] as const;
