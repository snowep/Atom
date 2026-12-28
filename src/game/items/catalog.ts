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
};
