import { describe, expect, it } from "vitest";
import {
  EQUIPMENT_CATALOG,
  EQUIPMENT_ITEM_IDS,
  ITEM_ECONOMICS,
  ItemEconomicProfileSchema,
} from "@/game/items/catalog";

describe("equipment catalog economic metadata", () => {
  it("defines rarity, positive weight and coin value directly on all twenty items", () => {
    expect(Object.keys(EQUIPMENT_CATALOG).sort()).toEqual([...EQUIPMENT_ITEM_IDS].sort());
    expect(EQUIPMENT_ITEM_IDS).toHaveLength(20);

    for (const id of EQUIPMENT_ITEM_IDS) {
      const item = EQUIPMENT_CATALOG[id];
      const profile = {
        rarity: item.rarity,
        weightKg: item.weightKg,
        valueCoins: item.valueCoins,
      };
      expect(ItemEconomicProfileSchema.safeParse(profile).success).toBe(true);
      expect(ITEM_ECONOMICS[id]).toEqual(profile);
    }
  });

  it("keeps rarity values inside the supported progression", () => {
    const allowed = ["common", "uncommon", "rare", "epic", "legendary"];
    for (const id of EQUIPMENT_ITEM_IDS) {
      expect(allowed).toContain(EQUIPMENT_CATALOG[id].rarity);
    }
  });
});
