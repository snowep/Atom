"use client";

import type { Dispatch, SetStateAction, FormEvent } from "react";
import { Alert, Button, FormControl, InputLabel, MenuItem, Paper, Select, Stack, TextField, Typography } from "@mui/material";
import { WEAPON_CATALOG, WEAPON_IDS, type WeaponAttackRecord, type WeaponId } from "@/game/rules/combat/weapons";

type RollMode = "normal" | "advantage" | "disadvantage";
type Grip = "one-handed" | "two-handed";
type Props = {
  hasActiveCharacter: boolean;
  testMode: RollMode; setTestMode: Dispatch<SetStateAction<RollMode>>;
  selectedWeapon: WeaponId; setSelectedWeapon: Dispatch<SetStateAction<WeaponId>>;
  weaponTargetDistance: string; setWeaponTargetDistance: Dispatch<SetStateAction<string>>;
  weaponGrip: Grip; setWeaponGrip: Dispatch<SetStateAction<Grip>>;
  weaponTargetDefense: string; setWeaponTargetDefense: Dispatch<SetStateAction<string>>;
  weaponAttackPending: boolean; weaponAttackError: string;
  weaponAttackResult: WeaponAttackRecord | null;
  handleWeaponAttack: (event: FormEvent<HTMLFormElement>) => void;
};

export function WeaponCombatPanel({
  hasActiveCharacter, testMode, setTestMode, selectedWeapon, setSelectedWeapon,
  weaponTargetDistance, setWeaponTargetDistance, weaponGrip, setWeaponGrip,
  weaponTargetDefense, setWeaponTargetDefense, weaponAttackPending, weaponAttackError,
  weaponAttackResult, handleWeaponAttack,
}: Props) {
  return (
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Weapon combat</Typography>
          <Typography color="text.secondary" variant="body2">
            Resolve an attack using the active character&apos;s attributes and saved weapon proficiency.
            Hits roll weapon damage automatically. Critical hits double damage dice, not flat modifiers.
          </Typography>
          {!hasActiveCharacter ? (
            <Alert severity="info">Load or create a character to use weapon combat.</Alert>
          ) : (
            <Stack component="form" spacing={2} onSubmit={handleWeaponAttack}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <FormControl fullWidth size="small">
                  <InputLabel id="weapon-choice-label">Weapon</InputLabel>
                  <Select
                    labelId="weapon-choice-label"
                    label="Weapon"
                    value={selectedWeapon}
                    onChange={(event) => {
                      const nextWeapon = event.target.value as WeaponId;
                      setSelectedWeapon(nextWeapon);
                      setWeaponGrip(WEAPON_CATALOG[nextWeapon].properties.includes("two-handed") ? "two-handed" : "one-handed");
                    }}
                  >
                    {WEAPON_IDS.map((id) => (
                      <MenuItem key={id} value={id}>
                        {WEAPON_CATALOG[id].name} · {WEAPON_CATALOG[id].damageExpression}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Target distance (ft)"
                  type="number"
                  value={weaponTargetDistance}
                  onChange={(event) => setWeaponTargetDistance(event.target.value)}
                  slotProps={{ htmlInput: { min: 0, step: 1 } }}
                  size="small"
                  fullWidth
                />
                {WEAPON_CATALOG[selectedWeapon].properties.includes("versatile") ? (
                  <FormControl fullWidth size="small">
                    <InputLabel id="weapon-grip-label">Grip</InputLabel>
                    <Select labelId="weapon-grip-label" label="Grip" value={weaponGrip} onChange={(event) => setWeaponGrip(event.target.value as "one-handed" | "two-handed")}>
                      <MenuItem value="one-handed">One-handed · {WEAPON_CATALOG[selectedWeapon].damageExpression}</MenuItem>
                      <MenuItem value="two-handed">Two-handed · {WEAPON_CATALOG[selectedWeapon].versatileDamageExpression}</MenuItem>
                    </Select>
                  </FormControl>
                ) : null}
                <TextField
                  label="Target defense"
                  type="number"
                  value={weaponTargetDefense}
                  onChange={(event) => setWeaponTargetDefense(event.target.value)}
                  slotProps={{ htmlInput: { min: 1, step: 1 } }}
                  size="small"
                  fullWidth
                />
                <FormControl fullWidth size="small">
                  <InputLabel id="weapon-roll-mode-label">Roll mode</InputLabel>
                  <Select
                    labelId="weapon-roll-mode-label"
                    label="Roll mode"
                    value={testMode}
                    onChange={(event) => setTestMode(event.target.value as "normal" | "advantage" | "disadvantage")}
                  >
                    <MenuItem value="normal">Normal</MenuItem>
                    <MenuItem value="advantage">Advantage</MenuItem>
                    <MenuItem value="disadvantage">Disadvantage</MenuItem>
                  </Select>
                </FormControl>
              </Stack>
              <Button type="submit" variant="contained" disabled={weaponAttackPending} sx={{ alignSelf: "flex-start" }}>
                {weaponAttackPending ? "Resolving attack..." : "Make weapon attack"}
              </Button>
              {weaponAttackError ? <Alert severity="error">{weaponAttackError}</Alert> : null}
              {weaponAttackResult ? (
                <Alert severity={weaponAttackResult.attack.result.success ? "success" : "warning"}>
                  <Stack spacing={0.5}>
                    <Typography sx={{ fontWeight: 700 }}>
                      {weaponAttackResult.attack.result.criticalHit
                        ? "Critical hit"
                        : weaponAttackResult.attack.result.success
                          ? "Hit"
                          : "Miss"} · {weaponAttackResult.weaponName}
                    </Typography>
                    <Typography variant="body2">
                      Attack total {weaponAttackResult.attack.result.total} vs defense {weaponAttackResult.targetDefense}
                      {" · "}d20 {weaponAttackResult.attack.result.naturalRoll}
                      {weaponAttackResult.attackMode ? " · " + weaponAttackResult.attackMode : ""}
                      {weaponAttackResult.targetDistance !== undefined ? " · " + weaponAttackResult.targetDistance + " ft" : ""}
                    </Typography>
                    {weaponAttackResult.damage ? (
                      <Typography variant="body2">
                        Damage: {weaponAttackResult.damage.rolledExpression} = {weaponAttackResult.damage.roll.total}
                        {" · "}{WEAPON_CATALOG[weaponAttackResult.weaponId].damageType}
                      </Typography>
                    ) : null}
                    <Typography variant="caption" color="text.secondary">Combat event ID: {weaponAttackResult.id}</Typography>
                  </Stack>
                </Alert>
              ) : null}
            </Stack>
          )}
        </Stack>
      </Paper>


  );
}
