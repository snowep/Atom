"use client";

import type { Dispatch, FormEvent, SetStateAction } from "react";
import {
  Alert, Button, Chip, FormControl, InputLabel, MenuItem, Paper, Stack, TextField, Typography,
  Select,
} from "@mui/material";
import {
  ABILITY_KEYS, ABILITY_LABELS,
  type AbilityKey, type AbilityScores, type SkillKey,
} from "@/game/character/types";
import { MARTIAL_PATH_IDS, getMartialPathDefinition, type MartialPathId } from "@/game/character/martial-paths";
import { POINT_BUY_BUDGET } from "@/game/character/creation";
import type { HitDie } from "@/game/character/health";
import { SKILL_KEYS, SKILL_LABELS } from "@/game/character/types";
import { WEAPON_CATALOG, WEAPON_IDS, type WeaponId } from "@/game/rules/combat/weapons";

type Props = {
  characterName: string; setCharacterName: Dispatch<SetStateAction<string>>;
  martialPath: MartialPathId; setMartialPath: Dispatch<SetStateAction<MartialPathId>>;
  hitDie: HitDie; setHitDie: Dispatch<SetStateAction<HitDie>>;
  abilityScores: AbilityScores; setAbilityScores: Dispatch<SetStateAction<AbilityScores>>;
  skillProficiencies: SkillKey[]; setSkillProficiencies: Dispatch<SetStateAction<SkillKey[]>>;
  expertiseSkills: SkillKey[]; setExpertiseSkills: Dispatch<SetStateAction<SkillKey[]>>;
  savingThrowProficiencies: AbilityKey[]; setSavingThrowProficiencies: Dispatch<SetStateAction<AbilityKey[]>>;
  weaponProficiencies: WeaponId[]; setWeaponProficiencies: Dispatch<SetStateAction<WeaponId[]>>;
  pointBuyCost: number | null; pointBuyValid: boolean;
  savingCharacter: boolean; loadingCharacters: boolean;
  characterError: string; characterMessage: string;
  handleCreateCharacter: (event: FormEvent<HTMLFormElement>) => void;
};

export function CharacterCreationPanel(props: Props) {
  const {
    characterName, setCharacterName, martialPath, setMartialPath, hitDie, setHitDie,
    abilityScores, setAbilityScores, skillProficiencies, setSkillProficiencies,
    expertiseSkills, setExpertiseSkills, savingThrowProficiencies, setSavingThrowProficiencies,
    weaponProficiencies, setWeaponProficiencies, pointBuyCost, pointBuyValid,
    savingCharacter, loadingCharacters, characterError, characterMessage, handleCreateCharacter,
  } = props;
  return (
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Create character</Typography>
          <Typography color="text.secondary" variant="body2">
            Characters are stored in the local SQLite save database. All six starting attributes default to 10.
          </Typography>
          <Stack component="form" spacing={2} onSubmit={handleCreateCharacter}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                label="Character name"
                value={characterName}
                onChange={(event) => setCharacterName(event.target.value)}
                disabled={loadingCharacters || savingCharacter}
                required
                fullWidth
                slotProps={{ htmlInput: { maxLength: 40 } }}
              />
              <FormControl fullWidth size="small" disabled={loadingCharacters || savingCharacter}>
                <InputLabel id="martial-path-label">Martial path</InputLabel>
                <Select
                  labelId="martial-path-label"
                  label="Martial path"
                  value={martialPath}
                  onChange={(event) => {
                    const selected = getMartialPathDefinition(event.target.value);
                    setMartialPath(selected.id);
                    setHitDie(selected.hitDie);
                    setSkillProficiencies([...selected.skillProficiencies]);
                    setExpertiseSkills([]);
                    setSavingThrowProficiencies([...selected.savingThrowProficiencies]);
                    setWeaponProficiencies([...selected.weaponProficiencies]);
                  }}
                >
                  {MARTIAL_PATH_IDS.map((pathId) => (
                    <MenuItem key={pathId} value={pathId}>{pathId}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
            <Typography color="text.secondary" variant="body2">
              {getMartialPathDefinition(martialPath).description} Hit Die: d{getMartialPathDefinition(martialPath).hitDie}. Changing path resets its starting training package; individual proficiencies remain editable.
            </Typography>
            <Typography color="text.secondary" variant="caption">
              {getMartialPathDefinition(martialPath).trainingSource} {getMartialPathDefinition(martialPath).hitDieSource} {getMartialPathDefinition(martialPath).progressionSource}
            </Typography>
            <FormControl fullWidth size="small" disabled={loadingCharacters || savingCharacter}>
              <InputLabel id="training-hit-die-label">Training Hit Die</InputLabel>
              <Select
                labelId="training-hit-die-label"
                label="Training Hit Die"
                value={hitDie}
                onChange={(event) => setHitDie(Number(event.target.value) as HitDie)}
              >
                {[6, 8, 10, 12].map((die) => (
                  <MenuItem key={die} value={die}>d{die}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <Typography variant="subtitle2">Training and proficiencies</Typography>
            <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
              <FormControl fullWidth size="small" disabled={loadingCharacters || savingCharacter}>
                <InputLabel id="skill-proficiency-label">Skill proficiencies</InputLabel>
                <Select
                  labelId="skill-proficiency-label"
                  multiple
                  value={skillProficiencies}
                  label="Skill proficiencies"
                  onChange={(event) => {
                    const value = event.target.value;
                    const selected = (typeof value === "string" ? value.split(",") : value) as SkillKey[];
                    setSkillProficiencies(selected);
                    setExpertiseSkills((current) => current.filter((skill) => selected.includes(skill)));
                  }}
                  renderValue={(selected) => selected.map((skill) => SKILL_LABELS[skill as SkillKey]).join(", ")}
                >
                  {SKILL_KEYS.map((skill) => (
                    <MenuItem key={skill} value={skill}>{SKILL_LABELS[skill]}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl fullWidth size="small" disabled={loadingCharacters || savingCharacter}>
                <InputLabel id="expertise-label">Expertise</InputLabel>
                <Select
                  labelId="expertise-label"
                  multiple
                  value={expertiseSkills}
                  label="Expertise"
                  onChange={(event) => {
                    const value = event.target.value;
                    setExpertiseSkills((typeof value === "string" ? value.split(",") : value) as SkillKey[]);
                  }}
                  renderValue={(selected) => selected.map((skill) => SKILL_LABELS[skill as SkillKey]).join(", ")}
                >
                  {skillProficiencies.map((skill) => (
                    <MenuItem key={skill} value={skill}>{SKILL_LABELS[skill]}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
            <FormControl fullWidth size="small" disabled={loadingCharacters || savingCharacter}>
              <InputLabel id="saving-proficiency-label">Saving throw proficiencies</InputLabel>
              <Select
                labelId="saving-proficiency-label"
                multiple
                value={savingThrowProficiencies}
                label="Saving throw proficiencies"
                onChange={(event) => {
                  const value = event.target.value;
                  setSavingThrowProficiencies((typeof value === "string" ? value.split(",") : value) as AbilityKey[]);
                }}
                renderValue={(selected) => selected.map((key) => ABILITY_LABELS[key as AbilityKey]).join(", ")}
              >
                {ABILITY_KEYS.map((key) => (
                  <MenuItem key={key} value={key}>{ABILITY_LABELS[key]}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth size="small" disabled={loadingCharacters || savingCharacter}>
              <InputLabel id="weapon-proficiency-label">Weapon proficiencies</InputLabel>
              <Select
                labelId="weapon-proficiency-label"
                multiple
                value={weaponProficiencies}
                label="Weapon proficiencies"
                onChange={(event) => {
                  const value = event.target.value;
                  setWeaponProficiencies((typeof value === "string" ? value.split(",") : value) as WeaponId[]);
                }}
                renderValue={(selected) => selected.map((id) => WEAPON_CATALOG[id as WeaponId].name).join(", ")}
              >
                {WEAPON_IDS.map((id) => (
                  <MenuItem key={id} value={id}>{WEAPON_CATALOG[id].name}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
              <Typography variant="subtitle2">Attributes · Point buy</Typography>
              <Chip
                size="small"
                label={pointBuyCost === null
                  ? "Invalid score"
                  : pointBuyValid
                    ? pointBuyCost + " / " + POINT_BUY_BUDGET + " points"
                    : "Over budget"}
                color={pointBuyValid ? "default" : "error"}
              />
            </Stack>
            <Typography variant="caption" color="text.secondary">
              Each starting score must be 8–15. The same 27-point budget is enforced by the server.
            </Typography>
            <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: "wrap" }}>
              {ABILITY_KEYS.map((key: AbilityKey) => (
                <TextField
                  key={key}
                  label={ABILITY_LABELS[key]}
                  type="number"
                  value={abilityScores[key]}
                  disabled={loadingCharacters || savingCharacter}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    setAbilityScores((current) => ({ ...current, [key]: value }));
                  }}
                  slotProps={{ htmlInput: { min: 1, max: 30, step: 1 } }}
                  size="small"
                  sx={{ minWidth: 145, flex: "1 1 145px" }}
                />
              ))}
            </Stack>
            <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
              <Button type="submit" variant="contained" disabled={savingCharacter || loadingCharacters || !pointBuyValid}>
                {savingCharacter ? "Saving..." : "Create character"}
              </Button>
            </Stack>
          </Stack>
          {characterError ? <Alert severity="error">{characterError}</Alert> : null}
          {characterMessage ? <Alert severity="success">{characterMessage}</Alert> : null}
        </Stack>
      </Paper>


  );
}
