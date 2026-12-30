"use client";

import type { Dispatch, FormEvent, SetStateAction } from "react";
import {
  Alert, Button, Chip, FormControl, InputLabel, LinearProgress, List,
  ListItem, ListItemText, MenuItem, Paper, Select, Stack, TextField, Typography,
} from "@mui/material";
import { CHARACTER_CONDITION_IDS, type CharacterCondition, type CharacterConditionId, getConditionEffects } from "@/game/rules/conditions";

type CharacterHealthView = {
  characterId: string; hitDie: number; maxHitPoints: number; currentHitPoints: number;
  hitDiceRemaining: number; updatedAt: string;
};
type CharacterHealthEventView = {
  id: string; characterId: string; eventType: "damage" | "healing" | "short-rest" | "long-rest";
  amount: number; appliedHpChange: number; previousHitPoints: number; currentHitPoints: number;
  hitDiceDelta: number; remainingHitDice: number; source: string | null; createdAt: string;
};
type HealthAction = "damage" | "healing" | "short-rest" | "long-rest";
type ConditionDuration = "timed" | "until-removed";

type Props = {
  developerToolsEnabled: boolean;
  hasActiveCharacter: boolean;
  characterHealth: CharacterHealthView | null;
  healthEvents: CharacterHealthEventView[];
  healthLoading: boolean;
  healthError: string;
  healthAmount: string;
  setHealthAmount: Dispatch<SetStateAction<string>>;
  hitDiceToSpend: string;
  setHitDiceToSpend: Dispatch<SetStateAction<string>>;
  healthActionPending: boolean;
  healthActionError: string;
  healthActionMessage: string;
  handleHealthAction: (action: HealthAction) => Promise<void>;
  activeConditions: CharacterCondition[];
  conditionLoading: boolean;
  conditionError: string;
  selectedCondition: CharacterConditionId;
  setSelectedCondition: Dispatch<SetStateAction<CharacterConditionId>>;
  conditionDuration: ConditionDuration;
  setConditionDuration: Dispatch<SetStateAction<ConditionDuration>>;
  conditionTurns: string;
  setConditionTurns: Dispatch<SetStateAction<string>>;
  conditionPending: boolean;
  conditionActionError: string;
  conditionActionMessage: string;
  handleApplyCondition: (event: FormEvent<HTMLFormElement>) => void;
  handleRemoveCondition: (conditionId: string) => Promise<void>;
  handleAdvanceConditionTurn: () => Promise<void>;
  conditionEffects: ReturnType<typeof getConditionEffects>;
};

export function HealthConditionPanel({
  developerToolsEnabled, hasActiveCharacter, characterHealth, healthEvents, healthLoading, healthError,
  healthAmount, setHealthAmount, hitDiceToSpend, setHitDiceToSpend,
  healthActionPending, healthActionError, healthActionMessage, handleHealthAction,
  activeConditions, conditionLoading, conditionError, selectedCondition,
  setSelectedCondition, conditionDuration, setConditionDuration, conditionTurns,
  setConditionTurns, conditionPending, conditionActionError, conditionActionMessage,
  handleApplyCondition, handleRemoveCondition, handleAdvanceConditionTurn, conditionEffects,
}: Props) {
  return (
    <>
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Health and recovery</Typography>
          {!hasActiveCharacter ? (
            <Alert severity="info">Load or create a character to view health and recovery.</Alert>
          ) : (
            <>
              {healthLoading ? <Typography color="text.secondary" variant="body2">Loading health…</Typography> : null}
              {healthError ? <Alert severity="error">{healthError}</Alert> : null}
              {characterHealth ? (
                <>
                  <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                    <Chip
                      label={"HP: " + characterHealth.currentHitPoints + " / " + characterHealth.maxHitPoints}
                      color={characterHealth.currentHitPoints === 0 ? "error" : "default"}
                    />
                    <Chip label={"Hit Die: d" + characterHealth.hitDie} variant="outlined" />
                    <Chip label={"Hit Dice remaining: " + characterHealth.hitDiceRemaining} variant="outlined" />
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={(characterHealth.currentHitPoints / characterHealth.maxHitPoints) * 100}
                    color={characterHealth.currentHitPoints === 0 ? "error" : "primary"}
                    aria-label="Current hit points"
                  />
                </>
              ) : null}
              {healthActionError ? <Alert severity="error">{healthActionError}</Alert> : null}
              {healthActionMessage ? <Alert severity="success">{healthActionMessage}</Alert> : null}
              {developerToolsEnabled ?               <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "flex-end" } }}>
                <TextField
                  label="Health amount"
                  type="number"
                  value={healthAmount}
                  onChange={(event) => setHealthAmount(event.target.value)}
                  slotProps={{ htmlInput: { min: 1, max: 100000, step: 1 } }}
                  size="small"
                  fullWidth
                />
                <Button variant="outlined" color="error" disabled={healthActionPending || !characterHealth} onClick={() => void handleHealthAction("damage")}>
                  Take damage
                </Button>
                <Button variant="outlined" disabled={healthActionPending || !characterHealth} onClick={() => void handleHealthAction("healing")}>
                  Heal
                </Button>
              </Stack> : null}
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "flex-end" } }}>
                <TextField
                  label="Hit Dice to spend"
                  type="number"
                  value={hitDiceToSpend}
                  onChange={(event) => setHitDiceToSpend(event.target.value)}
                  slotProps={{ htmlInput: { min: 1, max: 20, step: 1 } }}
                  size="small"
                  fullWidth
                />
                <Button variant="outlined" disabled={healthActionPending || !characterHealth || characterHealth.hitDiceRemaining === 0 || characterHealth.currentHitPoints === 0} onClick={() => void handleHealthAction("short-rest")}>
                  Short rest
                </Button>
                <Button variant="contained" disabled={healthActionPending || !characterHealth} onClick={() => void handleHealthAction("long-rest")}>
                  Long rest
                </Button>
              </Stack>
              <Typography variant="subtitle2">Health event history</Typography>
              {healthEvents.length === 0 ? (
                <Typography color="text.secondary" variant="body2">No health events recorded.</Typography>
              ) : (
                <List disablePadding>
                  {healthEvents.map((event) => (
                    <ListItem key={event.id} divider disableGutters>
                      <ListItemText
                        primary={event.eventType.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase())}
                        secondary={
                          (event.appliedHpChange > 0 ? "+" : "") + String(event.appliedHpChange) +
                          " HP · " + event.previousHitPoints + " → " + event.currentHitPoints +
                          " · Hit Dice " + (event.hitDiceDelta > 0 ? "+" : "") + event.hitDiceDelta
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </>
          )}
        </Stack>
      </Paper>

      {developerToolsEnabled ? (
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Character conditions</Typography>
          <Typography color="text.secondary" variant="body2">
            Conditions are saved to the local world. Timed conditions expire when this actor&apos;s turn is advanced.
            Their rule effects are applied by the server to applicable checks and attacks.
          </Typography>
          {!hasActiveCharacter ? (
            <Alert severity="info">Load or create a character to manage conditions.</Alert>
          ) : (
            <>
              <Stack component="form" spacing={2} onSubmit={handleApplyCondition}>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="condition-choice-label">Condition</InputLabel>
                    <Select
                      labelId="condition-choice-label"
                      label="Condition"
                      value={selectedCondition}
                      onChange={(event) => setSelectedCondition(event.target.value as CharacterConditionId)}
                    >
                      {CHARACTER_CONDITION_IDS.map((condition) => (
                        <MenuItem key={condition} value={condition}>
                          {condition.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase())}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl fullWidth size="small">
                    <InputLabel id="condition-duration-label">Duration</InputLabel>
                    <Select
                      labelId="condition-duration-label"
                      label="Duration"
                      value={conditionDuration}
                      onChange={(event) => setConditionDuration(event.target.value as "timed" | "until-removed")}
                    >
                      <MenuItem value="timed">Timed by actor turns</MenuItem>
                      <MenuItem value="until-removed">Until removed</MenuItem>
                    </Select>
                  </FormControl>
                  {conditionDuration === "timed" ? (
                    <TextField
                      label="Turns"
                      type="number"
                      value={conditionTurns}
                      onChange={(event) => setConditionTurns(event.target.value)}
                      slotProps={{ htmlInput: { min: 1, max: 1000, step: 1 } }}
                      size="small"
                      fullWidth
                    />
                  ) : null}
                </Stack>
                <Button type="submit" variant="contained" disabled={conditionPending} sx={{ alignSelf: "flex-start" }}>
                  {conditionPending ? "Applying..." : "Apply condition"}
                </Button>
              </Stack>
              {conditionActionError ? <Alert severity="error">{conditionActionError}</Alert> : null}
              {conditionActionMessage ? <Alert severity="success">{conditionActionMessage}</Alert> : null}
              {conditionError ? <Alert severity="error">{conditionError}</Alert> : null}
              {conditionLoading ? <Typography color="text.secondary" variant="body2">Loading conditions…</Typography> : null}
              {!conditionLoading && !conditionError && activeConditions.length === 0 ? (
                <Typography color="text.secondary" variant="body2">No active conditions.</Typography>
              ) : null}
              {activeConditions.length > 0 ? (
                <List disablePadding>
                  {activeConditions.map((item) => (
                    <ListItem
                      key={item.id}
                      divider
                      disableGutters
                      secondaryAction={
                        <Button
                          size="small"
                          color="error"
                          disabled={conditionPending}
                          onClick={() => void handleRemoveCondition(item.id)}
                        >
                          Remove
                        </Button>
                      }
                    >
                      <ListItemText
                        primary={item.condition.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase())}
                        secondary={item.remainingTurns === null ? "Until removed" : String(item.remainingTurns) + " actor turns remaining"}
                      />
                    </ListItem>
                  ))}
                </List>
              ) : null}
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                <Chip
                  label={conditionEffects.canAct ? "Can act" : "Cannot act"}
                  color={conditionEffects.canAct ? "success" : "error"}
                  variant="outlined"
                />
                <Chip
                  label={conditionEffects.movementMode === "none" ? "Cannot move" : conditionEffects.movementMode === "crawl" ? "Can crawl" : "Normal movement"}
                  variant="outlined"
                />
                {conditionEffects.rollMode !== "normal" ? (
                  <Chip label={"Attack " + conditionEffects.rollMode} color="warning" variant="outlined" />
                ) : null}
              </Stack>
              <Stack direction="row" sx={{ justifyContent: "flex-start" }}>
                <Button variant="outlined" onClick={() => void handleAdvanceConditionTurn()} disabled={conditionPending}>
                  Advance actor turn
                </Button>
              </Stack>
            </>
          )}
        </Stack>
      </Paper
      ) : null}>


    </>
  );
}
