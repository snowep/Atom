"use client";

import { Alert, List, ListItem, ListItemText, Paper, Stack, Typography } from "@mui/material";
import type { D20TestRecord } from "@/game/rules/d20/schema";
import { formatModifier } from "./character-format";

type Props = {
  hasActiveCharacter: boolean;
  testHistory: D20TestRecord[];
  historyLoading: boolean;
  historyError: string;
};

export function RecentRulesHistoryPanel({
  hasActiveCharacter, testHistory, historyLoading, historyError,
}: Props) {
  return (
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Recent rules history</Typography>
          <Typography color="text.secondary" variant="body2">
            Completed checks are stored with their individual dice, modifiers, target and rules version.
          </Typography>
          {historyLoading ? <Typography color="text.secondary" variant="body2">Loading history…</Typography> : null}
          {historyError ? <Alert severity="error">{historyError}</Alert> : null}
          {!historyLoading && !historyError && hasActiveCharacter && testHistory.length === 0 ? (
            <Typography color="text.secondary" variant="body2">No recorded checks for this character yet.</Typography>
          ) : null}
          {hasActiveCharacter ? (
            <List disablePadding>
              {testHistory.map((check) => {
                const outcome = check.result.criticalHit
                  ? "Critical hit"
                  : check.result.success
                    ? "Success"
                    : "Failure";
                const details = [
                  "d20 " + check.result.naturalRoll,
                  "ability " + formatModifier(check.result.abilityModifier),
                  "proficiency " + formatModifier(check.result.proficiencyApplied),
                  "other " + formatModifier(check.result.otherModifier),
                  "total " + check.result.total + " vs " + check.targetNumber,
                  "rules " + check.result.roll.rulesVersion,
                ].join(" · ");
                return (
                  <ListItem key={check.id} divider alignItems="flex-start" disableGutters>
                    <ListItemText
                      primary={outcome + " · " + check.kind.replace("-", " ")}
                      secondary={details}
                    />
                  </ListItem>
                );
              })}
            </List>
          ) : (
            <Alert severity="info">Load a character to view its saved rules history.</Alert>
          )}
        </Stack>
      </Paper>


  );
}
