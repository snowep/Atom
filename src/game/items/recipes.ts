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
] as const;
