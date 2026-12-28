import { describe, expect, it } from "vitest";
import { calculateArmorClass } from "@/game/rules/combat";

describe("SRD-derived Armor Class", () => {
  it("uses 10 plus Agility when unarmored", () => {
    expect(calculateArmorClass({ agilityScore: 16 })).toMatchObject({
      baseArmorClass: 10,
      agilityModifier: 3,
      appliedAgilityModifier: 3,
      total: 13,
    });
  });

  it("adds the full Agility modifier to light armor", () => {
    expect(calculateArmorClass({
      agilityScore: 18,
      armor: { category: "light", baseArmorClass: 11 },
    }).total).toBe(15);
  });

  it("caps positive Agility contribution to +2 for medium armor", () => {
    const result = calculateArmorClass({
      agilityScore: 20,
      armor: { category: "medium", baseArmorClass: 14 },
      shieldBonus: 2,
    });
    expect(result.agilityModifier).toBe(5);
    expect(result.appliedAgilityModifier).toBe(2);
    expect(result.total).toBe(18);
  });

  it("does not add Agility to heavy armor", () => {
    expect(calculateArmorClass({
      agilityScore: 20,
      armor: { category: "heavy", baseArmorClass: 18 },
    }).total).toBe(18);
  });

  it("preserves negative Agility modifiers for light and medium armor", () => {
    expect(calculateArmorClass({
      agilityScore: 6,
      armor: { category: "light", baseArmorClass: 11 },
    }).total).toBe(9);
    expect(calculateArmorClass({
      agilityScore: 6,
      armor: { category: "medium", baseArmorClass: 14 },
    }).total).toBe(12);
  });

  it("rejects invalid armor and shield modifiers", () => {
    expect(() => calculateArmorClass({
      agilityScore: 10,
      armor: { category: "light", baseArmorClass: 0 },
    })).toThrow(RangeError);
    expect(() => calculateArmorClass({ agilityScore: 10, shieldBonus: 21 })).toThrow(RangeError);
  });
});
