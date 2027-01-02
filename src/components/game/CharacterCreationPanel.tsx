"use client";

import type { Dispatch, FormEvent, SetStateAction } from "react";
import { Alert, Button, Chip, FormControl, InputLabel, MenuItem, Paper, Stack, TextField, Typography, Select } from "@mui/material";
import { ABILITY_KEYS, ABILITY_LABELS, type AbilityKey, type AbilityScores } from "@/game/character/types";
import { MARTIAL_PATH_IDS, getMartialPathDefinition, type MartialPathId } from "@/game/character/martial-paths";
import { POINT_BUY_BUDGET } from "@/game/character/creation";

type Props = {
  characterName: string;
  setCharacterName: Dispatch<SetStateAction<string>>;
  martialPath: MartialPathId;
  setMartialPath: Dispatch<SetStateAction<MartialPathId>>;
  abilityScores: AbilityScores;
  setAbilityScores: Dispatch<SetStateAction<AbilityScores>>;
  pointBuyCost: number | null;
  pointBuyValid: boolean;
  savingCharacter: boolean;
  loadingCharacters: boolean;
  characterError: string;
  characterMessage: string;
  handleCreateCharacter: (event: FormEvent<HTMLFormElement>) => void;
};

export function CharacterCreationPanel(props: Props) {
  const {
    characterName, setCharacterName, martialPath, setMartialPath,
    abilityScores, setAbilityScores, pointBuyCost, pointBuyValid,
    savingCharacter, loadingCharacters, characterError, characterMessage, handleCreateCharacter,
  } = props;
  const training = getMartialPathDefinition(martialPath);
  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Stack spacing={2}>
        <Typography variant="h5" component="h2">Create character</Typography>
        <Typography color="text.secondary" variant="body2">
          Characters are stored in the local SQLite save database. All six starting attributes default to 10.
          Martial training is assigned by the server from the selected path.
        </Typography>
        <Stack component="form" spacing={2} onSubmit={handleCreateCharacter}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField label="Character name" value={characterName}
              onChange={(event) => setCharacterName(event.target.value)}
              disabled={loadingCharacters || savingCharacter} required fullWidth
              slotProps={{ htmlInput: { maxLength: 40 } }} />
            <FormControl fullWidth size="small" disabled={loadingCharacters || savingCharacter}>
              <InputLabel id="martial-path-label">Martial path</InputLabel>
              <Select labelId="martial-path-label" label="Martial path" value={martialPath}
                onChange={(event) => setMartialPath(event.target.value as MartialPathId)}>
                {MARTIAL_PATH_IDS.map((pathId) => <MenuItem key={pathId} value={pathId}>{pathId}</MenuItem>)}
              </Select>
            </FormControl>
          </Stack>
          <Typography color="text.secondary" variant="body2">{training.description}</Typography>
          <Stack spacing={0.5}>
            <Typography variant="subtitle2">Starting training · assigned by path</Typography>
            <Typography variant="body2">Hit Die: d{training.hitDie}</Typography>
            <Typography variant="body2">Skills: {training.skillProficiencies.join(", ")}</Typography>
            <Typography variant="body2">Saving throws: {training.savingThrowProficiencies.join(", ")}</Typography>
            <Typography variant="body2">Weapons: {training.weaponProficiencies.join(", ")}</Typography>
            <Typography variant="body2">Expertise: none at character creation</Typography>
            <Typography variant="caption" color="text.secondary">
              {training.trainingSource} {training.hitDieSource} {training.progressionSource}
            </Typography>
          </Stack>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="subtitle2">Attributes · Point buy</Typography>
            <Chip size="small"
              label={pointBuyCost === null ? "Invalid score" : pointBuyValid ? pointBuyCost + " / " + POINT_BUY_BUDGET + " points" : "Over budget"}
              color={pointBuyValid ? "default" : "error"} />
          </Stack>
          <Typography variant="caption" color="text.secondary">
            Each starting score must be 8–15. The same 27-point budget is enforced by the server.
          </Typography>
          <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: "wrap" }}>
            {ABILITY_KEYS.map((key: AbilityKey) => (
              <TextField key={key} label={ABILITY_LABELS[key]} type="number" value={abilityScores[key]}
                disabled={loadingCharacters || savingCharacter}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setAbilityScores((current) => ({ ...current, [key]: value }));
                }}
                slotProps={{ htmlInput: { min: 8, max: 15, step: 1 } }}
                size="small" sx={{ minWidth: 145, flex: "1 1 145px" }} />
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
