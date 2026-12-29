import { describe, expect, it } from "vitest";
import { EQUIPMENT_ITEM_IDS } from "@/game/items/catalog";
import { CRAFTING_RECIPES } from "@/game/items/recipes";

describe("crafting recipe catalog", () => {
  it("contains unique, versioned recipes with valid stations and durations", () => {
    const ids = CRAFTING_RECIPES.map((recipe) => recipe.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const recipe of CRAFTING_RECIPES) {
      expect(recipe.version).toBeGreaterThan(0);
      expect(recipe.durationHours).toBeGreaterThan(0);
      expect(["herbalist", "smithy"]).toContain(recipe.station);
      expect(EQUIPMENT_ITEM_IDS).toContain(recipe.output.itemId);
      expect(recipe.output.quantity).toBeGreaterThan(0);
      expect(recipe.ingredients.length).toBeGreaterThan(0);
      for (const ingredient of recipe.ingredients) {
        expect(EQUIPMENT_ITEM_IDS).toContain(ingredient.itemId);
        expect(ingredient.quantity).toBeGreaterThan(0);
      }
    }
  });

  it("provides smithing paths for a straight sword and training staff", () => {
    expect(CRAFTING_RECIPES).toEqual(expect.arrayContaining([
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
});
