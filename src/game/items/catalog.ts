import { z } from "zod";
import type { ArmorProfile } from "@/game/rules/combat/armor-class";
import { WEAPON_CATALOG, type WeaponId } from "@/game/rules/combat/weapons";

export const EQUIPMENT_ITEM_IDS = [
  "straight-sword",
  "spear",
  "wooden-staff",
  "shortbow",
  "padded-armor",
  "leather-armor",
  "chain-shirt",
  "ring-mail",
  "chain-mail",
  "shield",
  "travel-rations",
  "herb-bundle",
  "spirit-bamboo",
  "iron-sand",
  "mountain-ginseng",
  "dried-herb-bundle",
  "river-tea",
  "iron-ingot",
  "river-fish",
  "medicinal-salve",
] as const;

export const EquipmentItemIdSchema = z.enum(EQUIPMENT_ITEM_IDS);
export type EquipmentItemId = (typeof EQUIPMENT_ITEM_IDS)[number];
export type EquipmentSlot = "main-hand" | "body" | "off-hand";
export type EquipmentItemKind = "weapon" | "armor" | "shield" | "gear";
export type ItemUseEffect = { kind: "heal"; diceExpression: string };

export const ItemRaritySchema = z.enum(["common", "uncommon", "rare", "epic", "legendary"]);
export type ItemRarity = z.infer<typeof ItemRaritySchema>;

export const ItemEconomicProfileSchema = z.object({
  rarity: ItemRaritySchema,
  weightKg: z.number().positive().max(1_000),
  valueCoins: z.number().int().min(0).max(1_000_000),
});
export type ItemEconomicProfile = z.infer<typeof ItemEconomicProfileSchema>;

export type EquipmentItemDefinition = ItemEconomicProfile & {
  id: EquipmentItemId;
  name: string;
  kind: EquipmentItemKind;
  equipmentSlot: EquipmentSlot | null;
  stackable: boolean;
  description: string;
  weaponId?: WeaponId;
  armor?: ArmorProfile;
  shieldBonus?: number;
  useEffect?: ItemUseEffect;
};

/** The canonical item catalogue. Economic fields live on each definition. */
export const EQUIPMENT_CATALOG: Record<EquipmentItemId, EquipmentItemDefinition> = {
  "straight-sword": {
    id: "straight-sword",
    name: WEAPON_CATALOG["straight-sword"].name,
    kind: "weapon",
    equipmentSlot: "main-hand",
    stackable: false,
    description: "A balanced, single-edged training sword.",
    weaponId: "straight-sword",
    rarity: "uncommon",
    weightKg: 1.5,
    valueCoins: 35,
  },
  spear: {
    id: "spear",
    name: WEAPON_CATALOG.spear.name,
    kind: "weapon",
    equipmentSlot: "main-hand",
    stackable: false,
    description: "A versatile pole weapon with a pointed head.",
    weaponId: "spear",
    rarity: "common",
    weightKg: 1.8,
    valueCoins: 30,
  },
  "wooden-staff": {
    id: "wooden-staff",
    name: WEAPON_CATALOG["wooden-staff"].name,
    kind: "weapon",
    equipmentSlot: "main-hand",
    stackable: false,
    description: "A sturdy wooden staff used for training and defense.",
    weaponId: "wooden-staff",
    rarity: "common",
    weightKg: 1,
    valueCoins: 8,
  },
  shortbow: {
    id: "shortbow",
    name: WEAPON_CATALOG.shortbow.name,
    kind: "weapon",
    equipmentSlot: "main-hand",
    stackable: false,
    description: "A compact bow for ranged attacks.",
    weaponId: "shortbow",
    rarity: "uncommon",
    weightKg: 1,
    valueCoins: 25,
  },
  "padded-armor": {
    id: "padded-armor",
    name: "Padded Armor",
    kind: "armor",
    equipmentSlot: "body",
    stackable: false,
    description: "Quilted layers that provide basic protection.",
    armor: { category: "light", baseArmorClass: 11 },
    rarity: "common",
    weightKg: 4,
    valueCoins: 5,
  },
  "leather-armor": {
    id: "leather-armor",
    name: "Leather Armor",
    kind: "armor",
    equipmentSlot: "body",
    stackable: false,
    description: "Reinforced leather armor that allows free movement.",
    armor: { category: "light", baseArmorClass: 11 },
    rarity: "common",
    weightKg: 5,
    valueCoins: 22,
  },
  "chain-shirt": {
    id: "chain-shirt",
    name: "Chain Shirt",
    kind: "armor",
    equipmentSlot: "body",
    stackable: false,
    description: "A shirt of interlocking rings that protects the torso.",
    armor: { category: "medium", baseArmorClass: 13 },
    rarity: "uncommon",
    weightKg: 10,
    valueCoins: 50,
  },
  "ring-mail": {
    id: "ring-mail",
    name: "Ring Mail",
    kind: "armor",
    equipmentSlot: "body",
    stackable: false,
    description: "Heavy leather armor reinforced with metal rings.",
    armor: { category: "heavy", baseArmorClass: 14 },
    rarity: "uncommon",
    weightKg: 20,
    valueCoins: 30,
  },
  "chain-mail": {
    id: "chain-mail",
    name: "Chain Mail",
    kind: "armor",
    equipmentSlot: "body",
    stackable: false,
    description: "A full suit of interlocking metal rings.",
    armor: { category: "heavy", baseArmorClass: 16 },
    rarity: "rare",
    weightKg: 27,
    valueCoins: 75,
  },
  shield: {
    id: "shield",
    name: "Shield",
    kind: "shield",
    equipmentSlot: "off-hand",
    stackable: false,
    description: "A hand-held shield that increases Armor Class by 2.",
    shieldBonus: 2,
    rarity: "common",
    weightKg: 3,
    valueCoins: 15,
  },
  "travel-rations": {
    id: "travel-rations",
    name: "Travel Rations",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "A compact meal prepared for a journey.",
    rarity: "common",
    weightKg: 0.5,
    valueCoins: 2,
  },
  "herb-bundle": {
    id: "herb-bundle",
    name: "Herb Bundle",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "A bundle of gathered medicinal herbs.",
    rarity: "common",
    weightKg: 0.2,
    valueCoins: 3,
  },
  "spirit-bamboo": {
    id: "spirit-bamboo",
    name: "Spirit Bamboo",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "A flexible bamboo stalk prized for resilient training tools.",
    rarity: "uncommon",
    weightKg: 0.8,
    valueCoins: 4,
  },
  "iron-sand": {
    id: "iron-sand",
    name: "Iron Sand",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "Dense black sand collected from the Jade River crossing.",
    rarity: "common",
    weightKg: 1,
    valueCoins: 2,
  },
  "mountain-ginseng": {
    id: "mountain-ginseng",
    name: "Mountain Ginseng",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "A potent root found on the high mountain paths.",
    rarity: "rare",
    weightKg: 0.1,
    valueCoins: 15,
  },
  "dried-herb-bundle": {
    id: "dried-herb-bundle",
    name: "Dried Herb Bundle",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "Prepared medicinal herbs sold by the Kaifeng herbalists.",
    rarity: "common",
    weightKg: 0.2,
    valueCoins: 8,
  },
  "river-tea": {
    id: "river-tea",
    name: "River Tea",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "A fragrant tea traded along the river road.",
    rarity: "common",
    weightKg: 0.2,
    valueCoins: 3,
  },
  "iron-ingot": {
    id: "iron-ingot",
    name: "Iron Ingot",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "Refined iron ready for a smith's work.",
    rarity: "common",
    weightKg: 1,
    valueCoins: 16,
  },
  "river-fish": {
    id: "river-fish",
    name: "River Fish",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "Fresh fish brought in by the river traders.",
    rarity: "common",
    weightKg: 0.4,
    valueCoins: 4,
  },
  "medicinal-salve": {
    id: "medicinal-salve",
    name: "Medicinal Salve",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "A restorative salve prepared from gathered medicinal ingredients.",
    useEffect: { kind: "heal", diceExpression: "2d4+2" },
    rarity: "uncommon",
    weightKg: 0.1,
    valueCoins: 12,
  },
};

/**
 * Backwards-compatible lookup for callers that read economic metadata
 * separately. The item catalogue above remains the single source of truth.
 */
export const ITEM_ECONOMICS: Record<EquipmentItemId, ItemEconomicProfile> = Object.fromEntries(
  EQUIPMENT_ITEM_IDS.map((id) => {
    const { rarity, weightKg, valueCoins } = EQUIPMENT_CATALOG[id];
    return [id, { rarity, weightKg, valueCoins }];
  }),
) as Record<EquipmentItemId, ItemEconomicProfile>;
