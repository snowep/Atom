import {
  getAbilityModifier,
  getAbilityModifiers,
  type AbilityKey,
  type CharacterRecord,
  type SkillKey,
} from "@/game/character/types";
import { calculateArmorClass } from "@/game/rules/combat/armor-class";
import type { ArmorProfile } from "@/game/rules/combat/armor-class";
import { getProficiencyBonus, SKILL_ABILITIES } from "@/game/rules/d20";

export type DerivedCharacterStats = {
  abilityModifiers: ReturnType<typeof getAbilityModifiers>;
  proficiencyBonus: number;
  initiativeModifier: number;
  passivePerception: number;
  armorClass: number;
  skillModifiers: Record<SkillKey, number>;
  savingThrowModifiers: Record<AbilityKey, number>;
};

export function deriveCharacterStats(
  character: Pick<
    CharacterRecord,
    | "abilityScores"
    | "level"
    | "skillProficiencies"
    | "expertiseSkills"
    | "savingThrowProficiencies"
  >,
  equipment: {
    armor?: ArmorProfile;
    shieldBonus?: number;
    otherArmorBonus?: number;
    initiativeBonus?: number;
  } = {},
): DerivedCharacterStats {
  const proficiencyBonus = getProficiencyBonus(character.level);
  const abilityModifiers = getAbilityModifiers(character.abilityScores);

  const skillModifiers = Object.fromEntries(
    (Object.keys(SKILL_ABILITIES) as SkillKey[]).map((skill) => {
      const ability = SKILL_ABILITIES[skill];
      const proficient = character.skillProficiencies.includes(skill);
      const expertise = proficient && character.expertiseSkills.includes(skill);
      const appliedProficiency = proficient
        ? proficiencyBonus * (expertise ? 2 : 1)
        : 0;
      return [skill, getAbilityModifier(character.abilityScores[ability]) + appliedProficiency];
    }),
  ) as Record<SkillKey, number>;

  const savingThrowModifiers = Object.fromEntries(
    (Object.keys(character.abilityScores) as AbilityKey[]).map((ability) => [
      ability,
      getAbilityModifier(character.abilityScores[ability]) +
        (character.savingThrowProficiencies.includes(ability) ? proficiencyBonus : 0),
    ]),
  ) as Record<AbilityKey, number>;

  const armorClass = calculateArmorClass({
    agilityScore: character.abilityScores.agility,
    ...(equipment.armor ? { armor: equipment.armor } : {}),
    ...(equipment.shieldBonus !== undefined ? { shieldBonus: equipment.shieldBonus } : {}),
    ...(equipment.otherArmorBonus !== undefined ? { otherBonus: equipment.otherArmorBonus } : {}),
  }).total;

  const passivePerception = 10 + skillModifiers.perception;

  return {
    abilityModifiers,
    proficiencyBonus,
    initiativeModifier: abilityModifiers.agility + (equipment.initiativeBonus ?? 0),
    passivePerception,
    armorClass,
    skillModifiers,
    savingThrowModifiers,
  };
}
