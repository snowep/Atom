import { describe, expect, it } from "vitest";
import {
  WEAPON_CATALOG,
  InvalidWeaponGripError,
  WeaponOutOfRangeError,
  resolveWeaponAttackProfile,
} from "@/game/rules/combat/weapons";

describe("weapon catalogue properties — SRD 5.2.1 Equipment: Weapons and Properties (pp. 89–91)", () => {
  it("records handedness, tags, damage and range for every starter weapon", () => {
    expect(WEAPON_CATALOG["straight-sword"]).toMatchObject({
      properties: ["versatile"],
      range: { normal: 5, long: 5 },
      damageExpression: "1d8",
      versatileDamageExpression: "1d10",
    });
    expect(WEAPON_CATALOG.spear).toMatchObject({
      properties: ["thrown", "versatile"],
      range: { normal: 5, long: 5 },
      thrownRange: { normal: 20, long: 60 },
      damageExpression: "1d6",
      versatileDamageExpression: "1d8",
    });
    expect(WEAPON_CATALOG["wooden-staff"]).toMatchObject({
      properties: ["versatile"],
      versatileDamageExpression: "1d8",
    });
    expect(WEAPON_CATALOG.shortbow).toMatchObject({
      properties: ["ammunition", "two-handed"],
      range: { normal: 80, long: 320 },
    });
  });

  it("uses versatile damage only with a two-handed grip", () => {
    expect(resolveWeaponAttackProfile(WEAPON_CATALOG.spear, "one-handed", 5).damageExpression).toBe("1d6");
    expect(resolveWeaponAttackProfile(WEAPON_CATALOG.spear, "two-handed", 5).damageExpression).toBe("1d8");
    expect(resolveWeaponAttackProfile(WEAPON_CATALOG["straight-sword"], "two-handed", 5).damageExpression).toBe("1d10");
  });

  it("requires a two-handed grip for weapons with the two-handed property", () => {
    expect(() => resolveWeaponAttackProfile(WEAPON_CATALOG.shortbow, "one-handed", 30))
      .toThrow(InvalidWeaponGripError);
    expect(resolveWeaponAttackProfile(WEAPON_CATALOG.shortbow, "two-handed", 30).attackMode).toBe("ranged");
  });

  it("applies disadvantage beyond normal ranged distance and rejects beyond long range", () => {
    expect(resolveWeaponAttackProfile(WEAPON_CATALOG.shortbow, "two-handed", 80).rangeDisadvantage).toBe(false);
    expect(resolveWeaponAttackProfile(WEAPON_CATALOG.shortbow, "two-handed", 81).rangeDisadvantage).toBe(true);
    expect(() => resolveWeaponAttackProfile(WEAPON_CATALOG.shortbow, "two-handed", 321))
      .toThrow(WeaponOutOfRangeError);
  });

  it("allows thrown spear attacks within range and applies long-range disadvantage", () => {
    expect(resolveWeaponAttackProfile(WEAPON_CATALOG.spear, "one-handed", 20))
      .toMatchObject({ attackMode: "ranged", rangeDisadvantage: false });
    expect(resolveWeaponAttackProfile(WEAPON_CATALOG.spear, "one-handed", 40))
      .toMatchObject({ attackMode: "ranged", rangeDisadvantage: true });
    expect(() => resolveWeaponAttackProfile(WEAPON_CATALOG.spear, "one-handed", 61))
      .toThrow(WeaponOutOfRangeError);
  });

  it("rejects a melee weapon target outside reach when it has no thrown property", () => {
    expect(() => resolveWeaponAttackProfile(WEAPON_CATALOG["straight-sword"], "one-handed", 6))
      .toThrow(WeaponOutOfRangeError);
  });
});
