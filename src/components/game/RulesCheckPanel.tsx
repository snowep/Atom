"use client";

import type { Dispatch, FormEvent, SetStateAction } from "react";
import { Alert, Button, FormControl, InputLabel, MenuItem, Paper, Select, Stack, TextField, Typography } from "@mui/material";
import { ABILITY_KEYS, ABILITY_LABELS, SKILL_KEYS, SKILL_LABELS, type AbilityKey, type SkillKey } from "@/game/character/types";
import type { D20TestKind } from "@/game/rules/d20/types";
import type { D20TestRecord } from "@/game/rules/d20/schema";
import { formatModifier, formatRollTerm } from "./character-format";

type RollMode = "normal" | "advantage" | "disadvantage";
type Props = {
  hasActiveCharacter: boolean;
  testKind: D20TestKind; setTestKind: Dispatch<SetStateAction<D20TestKind>>;
  testAbility: AbilityKey; setTestAbility: Dispatch<SetStateAction<AbilityKey>>;
  testSkill: SkillKey | "none"; setTestSkill: Dispatch<SetStateAction<SkillKey | "none">>;
  testWeapon: string; setTestWeapon: Dispatch<SetStateAction<string>>;
  testTarget: string; setTestTarget: Dispatch<SetStateAction<string>>;
  testMode: RollMode; setTestMode: Dispatch<SetStateAction<RollMode>>;
  testPending: boolean; testError: string; testResult: D20TestRecord | null;
  handleD20Test: (event: FormEvent<HTMLFormElement>) => void;
};

export function RulesCheckPanel(props: Props) {
  const {
    hasActiveCharacter, testKind, setTestKind, testAbility, setTestAbility, testSkill, setTestSkill,
    testWeapon, setTestWeapon, testTarget, setTestTarget, testMode, setTestMode,
    testPending, testError, testResult, handleD20Test,
  } = props;
  return (
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Rules checks</Typography>
          <Typography color="text.secondary" variant="body2">
            Ability checks, saving throws and attacks use the active character&apos;s saved ability scores and proficiencies.
            The server calculates the modifier and records the full roll and outcome in SQLite.
          </Typography>
          {!hasActiveCharacter ? (
            <Alert severity="info">Load or create a character to use the rules engine.</Alert>
          ) : (
            <Stack component="form" spacing={2} onSubmit={handleD20Test}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <FormControl fullWidth size="small">
                  <InputLabel id="d20-kind-label">Test type</InputLabel>
                  <Select
                    labelId="d20-kind-label"
                    label="Test type"
                    value={testKind}
                    onChange={(event) => setTestKind(event.target.value as D20TestKind)}
                  >
                    <MenuItem value="ability-check">Ability check</MenuItem>
                    <MenuItem value="saving-throw">Saving throw</MenuItem>
                    <MenuItem value="attack-roll">Attack roll</MenuItem>
                  </Select>
                </FormControl>
                <FormControl fullWidth size="small">
                  <InputLabel id="d20-ability-label">Ability</InputLabel>
                  <Select
                    labelId="d20-ability-label"
                    label="Ability"
                    value={testAbility}
                    onChange={(event) => setTestAbility(event.target.value as AbilityKey)}
                  >
                    {ABILITY_KEYS.map((key) => (
                      <MenuItem key={key} value={key}>{ABILITY_LABELS[key]}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Stack>
              {testKind === "ability-check" ? (
                <FormControl fullWidth size="small">
                  <InputLabel id="d20-skill-label">Skill (optional)</InputLabel>
                  <Select
                    labelId="d20-skill-label"
                    label="Skill (optional)"
                    value={testSkill}
                    onChange={(event) => setTestSkill(event.target.value as SkillKey | "none")}
                  >
                    <MenuItem value="none">Ability only</MenuItem>
                    {SKILL_KEYS.map((skill) => (
                      <MenuItem key={skill} value={skill}>{SKILL_LABELS[skill]}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              ) : null}
              {testKind === "attack-roll" ? (
                <TextField
                  label="Weapon key"
                  value={testWeapon}
                  onChange={(event) => setTestWeapon(event.target.value)}
                  size="small"
                  fullWidth
                />
              ) : null}
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  label={testKind === "attack-roll" ? "Target defense" : "Difficulty class"}
                  type="number"
                  value={testTarget}
                  onChange={(event) => setTestTarget(event.target.value)}
                  slotProps={{ htmlInput: { min: 1, step: 1 } }}
                  size="small"
                  fullWidth
                />
                <FormControl fullWidth size="small">
                  <InputLabel id="d20-mode-label">Roll mode</InputLabel>
                  <Select
                    labelId="d20-mode-label"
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
              <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
                <Button type="submit" variant="contained" disabled={testPending}>
                  {testPending ? "Resolving..." : "Resolve check"}
                </Button>
              </Stack>
              {testError ? <Alert severity="error">{testError}</Alert> : null}
              {testResult ? (
                <Alert severity={testResult.result.success ? "success" : "warning"}>
                  <Stack spacing={0.5}>
                    <Typography sx={{ fontWeight: 700 }}>
                      {testResult.result.criticalHit ? "Critical hit" : testResult.result.success ? "Success" : "Failure"} · {testResult.result.total} vs {testResult.targetNumber}
                    </Typography>
                    <Typography variant="body2">
                      Natural d20 {testResult.result.naturalRoll ?? testResult.result.roll.total} · Ability {formatModifier(testResult.result.abilityModifier)} ·
                      Proficiency {formatModifier(testResult.result.proficiencyApplied)} · Other {formatModifier(testResult.result.otherModifier)}
                    </Typography>
                    <Typography variant="body2">
                      {testResult.result.roll.terms.map(formatRollTerm).join(" · ")}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Check ID: {testResult.id} · Roll ID: {testResult.result.roll.id}
                    </Typography>
                  </Stack>
                </Alert>
              ) : null}
            </Stack>
          )}
        </Stack>
      </Paper>


  );
}
