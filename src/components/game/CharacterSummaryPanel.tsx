"use client";

import { Chip, Divider, LinearProgress, Paper, Stack, Typography } from "@mui/material";
import {
  ABILITY_KEYS, ABILITY_LABELS, getAbilityModifiers, SKILL_KEYS, SKILL_LABELS,
  type CharacterRecord,
} from "@/game/character/types";
import { deriveCharacterStats } from "@/game/character/derived-stats";
import { getExperienceProgress } from "@/game/character/progression";

function formatModifier(value: number): string {
  return (value >= 0 ? "+" : "") + String(value);
}

export function CharacterSummaryPanel({ character }: { character: CharacterRecord | null }) {
  if (!character) return null;
  const stats = deriveCharacterStats(character);
  const experience = getExperienceProgress(character.experience);
  const modifiers = getAbilityModifiers(character.abilityScores);

  return (
    <>
      {character ? (
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={1}>
            <Typography variant="h5" component="h2">Active character: {character.name}</Typography>
            <Typography color="text.secondary" variant="body2">
              {character.martialPath} · Level {character.level}
            </Typography>
            <Stack spacing={0.75}>
              <Typography variant="body2">
                {character.experience.toLocaleString("en-US")} XP
                {experience.isMaxLevel
                  ? " · Maximum level"
                  : " · " + experience.experienceToNextLevel.toLocaleString("en-US") + " XP to next level"}
              </Typography>
              <LinearProgress
                variant="determinate"
                value={experience.progressPercent}
                aria-label="Experience progress"
              />
            </Stack>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
              <Chip label={"AC " + stats.armorClass} />
              <Chip label={"Initiative " + formatModifier(stats.initiativeModifier)} variant="outlined" />
              <Chip label={"Passive Perception " + stats.passivePerception} variant="outlined" />
              <Chip label={"Proficiency +" + stats.proficiencyBonus} variant="outlined" />
            </Stack>
            <Typography variant="body2">
              Modifiers: {ABILITY_KEYS.map((key) =>
                ABILITY_LABELS[key] + " " + formatModifier(modifiers[key])
              ).join(" · ")}
            </Typography>
            <Divider />
            <Typography variant="subtitle2">Skill modifiers</Typography>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>
              {SKILL_KEYS.map((skill) => (
                <Chip
                  key={skill}
                  size="small"
                  variant="outlined"
                  label={SKILL_LABELS[skill] + " " + formatModifier(stats.skillModifiers[skill])}
                />
              ))}
            </Stack>
            <Typography variant="subtitle2">Saving throw modifiers</Typography>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>
              {ABILITY_KEYS.map((ability) => (
                <Chip
                  key={ability}
                  size="small"
                  variant="outlined"
                  label={ABILITY_LABELS[ability] + " " + formatModifier(stats.savingThrowModifiers[ability])}
                />
              ))}
            </Stack>
          </Stack>
        </Paper>
      ) : null}
    </>
  );
}
