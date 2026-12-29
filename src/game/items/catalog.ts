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

export type EquipmentItemDefinition = {
  id: EquipmentItemId;
  name: string;
  kind: EquipmentItemKind;
  equipmentSlot: EquipmentSlot | null;
  stackable: boolean;
  description: string;
  weaponId?: WeaponId;
  armor?: ArmorProfile;
  shieldBonus?: number;
};

export const EQUIPMENT_CATALOG: Record<EquipmentItemId, EquipmentItemDefinition> = {
  "straight-sword": {
    id: "straight-sword",
    name: WEAPON_CATALOG["straight-sword"].name,
    kind: "weapon",
    equipmentSlot: "main-hand",
    stackable: false,
    description: "A balanced, single-edged training sword.",
    weaponId: "straight-sword",
  },
  spear: {
    id: "spear",
    name: WEAPON_CATALOG.spear.name,
    kind: "weapon",
    equipmentSlot: "main-hand",
    stackable: false,
    description: "A versatile pole weapon with a pointed head.",
    weaponId: "spear",
  },
  "wooden-staff": {
    id: "wooden-staff",
    name: WEAPON_CATALOG["wooden-staff"].name,
    kind: "weapon",
    equipmentSlot: "main-hand",
    stackable: false,
    description: "A sturdy wooden staff used for training and defense.",
    weaponId: "wooden-staff",
  },
  shortbow: {
    id: "shortbow",
    name: WEAPON_CATALOG.shortbow.name,
    kind: "weapon",
    equipmentSlot: "main-hand",
    stackable: false,
    description: "A compact bow for ranged attacks.",
    weaponId: "shortbow",
  },
  "padded-armor": {
    id: "padded-armor",
    name: "Padded Armor",
    kind: "armor",
    equipmentSlot: "body",
    stackable: false,
    description: "Quilted layers that provide basic protection.",
    armor: { category: "light", baseArmorClass: 11 },
  },
  "leather-armor": {
    id: "leather-armor",
    name: "Leather Armor",
    kind: "armor",
    equipmentSlot: "body",
    stackable: false,
    description: "Reinforced leather armor that allows free movement.",
    armor: { category: "light", baseArmorClass: 11 },
  },
  "chain-shirt": {
    id: "chain-shirt",
    name: "Chain Shirt",
    kind: "armor",
    equipmentSlot: "body",
    stackable: false,
    description: "A shirt of interlocking rings that protects the torso.",
    armor: { category: "medium", baseArmorClass: 13 },
  },
  "ring-mail": {
    id: "ring-mail",
    name: "Ring Mail",
    kind: "armor",
    equipmentSlot: "body",
    stackable: false,
    description: "Heavy leather armor reinforced with metal rings.",
    armor: { category: "heavy", baseArmorClass: 14 },
  },
  "chain-mail": {
    id: "chain-mail",
    name: "Chain Mail",
    kind: "armor",
    equipmentSlot: "body",
    stackable: false,
    description: "A full suit of interlocking metal rings.",
    armor: { category: "heavy", baseArmorClass: 16 },
  },
  shield: {
    id: "shield",
    name: "Shield",
    kind: "shield",
    equipmentSlot: "off-hand",
    stackable: false,
    description: "A hand-held shield that increases Armor Class by 2.",
    shieldBonus: 2,
  },
  "travel-rations": {
    id: "travel-rations",
    name: "Travel Rations",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "A compact meal prepared for a journey.",
  },
  "herb-bundle": {
    id: "herb-bundle",
    name: "Herb Bundle",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "A bundle of gathered medicinal herbs.",
  },
  "spirit-bamboo": {
    id: "spirit-bamboo",
    name: "Spirit Bamboo",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "A flexible bamboo stalk prized for resilient training tools.",
  },
  "iron-sand": {
    id: "iron-sand",
    name: "Iron Sand",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "Dense black sand collected from the Jade River crossing.",
  },
  "mountain-ginseng": {
    id: "mountain-ginseng",
    name: "Mountain Ginseng",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "A potent root found on the high mountain paths.",
  },
  "dried-herb-bundle": {
    id: "dried-herb-bundle",
    name: "Dried Herb Bundle",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "Prepared medicinal herbs sold by the Kaifeng herbalists.",
  },
  "river-tea": {
    id: "river-tea",
    name: "River Tea",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "A fragrant tea traded along the river road.",
  },
  "iron-ingot": {
    id: "iron-ingot",
    name: "Iron Ingot",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "Refined iron ready for a smith's work.",
  },
  "river-fish": {
    id: "river-fish",
    name: "River Fish",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "Fresh fish brought in by the river traders.",
  },
  "medicinal-salve": {
    id: "medicinal-salve",
    name: "Medicinal Salve",
    kind: "gear",
    equipmentSlot: null,
    stackable: true,
    description: "A restorative salve prepared from gathered medicinal ingredients.",
  },
};


export type ItemRarity = "common" | "uncommon" | "rare" | "epic" | "legendary";
export type ItemEconomicProfile = {
  rarity: ItemRarity;
  weightKg: number;
  valueCoins: number;
};

/** Stable item metadata used by inventory totals and the local market UI. */
export const ITEM_ECONOMICS: Record<EquipmentItemId, ItemEconomicProfile> = {
  "straight-sword": { rarity: "uncommon", weightKg: 1.5, valueCoins: 35 },
  spear: { rarity: "common", weightKg: 1.8, valueCoins: 30 },
  "wooden-staff": { rarity: "common", weightKg: 1, valueCoins: 8 },
  shortbow: { rarity: "uncommon", weightKg: 1, valueCoins: 25 },
  "padded-armor": { rarity: "common", weightKg: 4, valueCoins: 5 },
  "leather-armor": { rarity: "common", weightKg: 5, valueCoins: 22 },
  "chain-shirt": { rarity: "uncommon", weightKg: 10, valueCoins: 50 },
  "ring-mail": { rarity: "uncommon", weightKg: 20, valueCoins: 30 },
  "chain-mail": { rarity: "rare", weightKg: 27, valueCoins: 75 },
  shield: { rarity: "common", weightKg: 3, valueCoins: 15 },
  "travel-rations": { rarity: "common", weightKg: 0.5, valueCoins: 2 },
  "herb-bundle": { rarity: "common", weightKg: 0.2, valueCoins: 3 },
  "spirit-bamboo": { rarity: "uncommon", weightKg: 0.8, valueCoins: 4 },
  "iron-sand": { rarity: "common", weightKg: 1, valueCoins: 2 },
  "mountain-ginseng": { rarity: "rare", weightKg: 0.1, valueCoins: 15 },
  "dried-herb-bundle": { rarity: "common", weightKg: 0.2, valueCoins: 8 },
  "river-tea": { rarity: "common", weightKg: 0.2, valueCoins: 3 },
  "iron-ingot": { rarity: "common", weightKg: 1, valueCoins: 16 },
  "river-fish": { rarity: "common", weightKg: 0.4, valueCoins: 4 },
  "medicinal-salve": { rarity: "uncommon", weightKg: 0.1, valueCoins: 12 },
};
