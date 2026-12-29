import { describe, expect, it } from "vitest";
import { EQUIPMENT_CATALOG, EQUIPMENT_ITEM_IDS } from "@/game/items/catalog";
import { CRAFTING_RECIPES } from "@/game/items/recipes";

describe("crafting recipe catalog", () => {
  it("contains twelve unique, versioned recipes with valid stations and durations", () => {
    expect(CRAFTING_RECIPES).toHaveLength(12);
    const ids = CRAFTING_RECIPES.map((recipe) => recipe.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const recipe of CRAFTING_RECIPES) {
      expect(recipe.version).toBeGreaterThan(0);
      expect(recipe.durationHours).toBeGreaterThan(0);
      expect(["herbalist", "smithy"]).toContain(recipe.station);
      expect(recipe.locationId).toBe("loc-kaifeng");
      expect(EQUIPMENT_ITEM_IDS).toContain(recipe.output.itemId);
      expect(recipe.output.quantity).toBeGreaterThan(0);
      expect(recipe.ingredients.length).toBeGreaterThan(0);
      for (const ingredient of recipe.ingredients) {
        expect(EQUIPMENT_ITEM_IDS).toContain(ingredient.itemId);
        expect(ingredient.quantity).toBeGreaterThan(0);
      }
      if (!EQUIPMENT_CATALOG[recipe.output.itemId].stackable) {
        expect(recipe.output.quantity).toBe(1);
      }
    }
  });

  it("keeps the original salve, iron-ingot, sword and staff progression paths", () => {
    expect(CRAFTING_RECIPES).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: "medicinal-salve",
        ingredients: [
          { itemId: "herb-bundle", quantity: 2 },
          { itemId: "mountain-ginseng", quantity: 1 },
        ],
        output: { itemId: "medicinal-salve", quantity: 1 },
      }),
      expect.objectContaining({
        id: "forge-straight-sword",
        station: "smithy",
        ingredients: [{ itemId: "iron-ingot", quantity: 2 }],
        output: { itemId: "straight-sword", quantity: 1 },
      }),
      expect.objectContaining({
        id: "craft-wooden-staff",
        station: "smithy",
        ingredients: [{ itemId: "spirit-bamboo", quantity: 3 }],
        output: { itemId: "wooden-staff", quantity: 1 },
      }),
    ]));
  });

  it("provides food, herb preparation, weapons, shields and armor recipes", () => {
    const expected = [
      ["prepare-dried-herbs", "dried-herb-bundle"],
      ["pack-travel-rations", "travel-rations"],
      ["forge-spear", "spear"],
      ["carve-shortbow", "shortbow"],
      ["forge-shield", "shield"],
      ["forge-chain-shirt", "chain-shirt"],
      ["forge-ring-mail", "ring-mail"],
      ["forge-chain-mail", "chain-mail"],
    ] as const;

    for (const [id, itemId] of expected) {
      expect(CRAFTING_RECIPES).toEqual(expect.arrayContaining([
        expect.objectContaining({ id, output: expect.objectContaining({ itemId }) }),
      ]));
    }
  });

  it("uses a base armor piece for ring mail and upgrades chain shirt into chain mail", () => {
    expect(CRAFTING_RECIPES.find((recipe) => recipe.id === "forge-ring-mail")?.ingredients)
      .toEqual([
        { itemId: "iron-ingot", quantity: 2 },
        { itemId: "leather-armor", quantity: 1 },
      ]);
    expect(CRAFTING_RECIPES.find((recipe) => recipe.id === "forge-chain-mail")?.ingredients)
      .toEqual([
        { itemId: "chain-shirt", quantity: 1 },
        { itemId: "iron-ingot", quantity: 1 },
      ]);
  });
});
