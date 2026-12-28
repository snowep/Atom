"use client";

import { Alert, List, ListItem, ListItemText, Paper, Stack, Typography } from "@mui/material";
import type { WeaponAttackRecord } from "@/game/rules/combat/weapons";

type Props = {
  hasActiveCharacter: boolean;
  weaponAttackHistory: WeaponAttackRecord[];
  weaponHistoryLoading: boolean;
  weaponHistoryError: string;
};

export function RecentCombatHistoryPanel({
  hasActiveCharacter, weaponAttackHistory, weaponHistoryLoading, weaponHistoryError,
}: Props) {
  return (
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Recent combat history</Typography>
          {weaponHistoryLoading ? <Typography color="text.secondary" variant="body2">Loading combat history…</Typography> : null}
          {weaponHistoryError ? <Alert severity="error">{weaponHistoryError}</Alert> : null}
          {!weaponHistoryLoading && !weaponHistoryError && hasActiveCharacter && weaponAttackHistory.length === 0 ? (
            <Typography color="text.secondary" variant="body2">No saved weapon attacks for this character yet.</Typography>
          ) : null}
          {hasActiveCharacter ? (
            <List disablePadding>
              {weaponAttackHistory.map((attack) => (
                <ListItem key={attack.id} divider alignItems="flex-start" disableGutters>
                  <ListItemText
                    primary={(attack.attack.result.criticalHit ? "Critical hit" : attack.attack.result.success ? "Hit" : "Miss") + " · " + attack.weaponName}
                    secondary={
                      "Attack " + attack.attack.result.total + " vs " + attack.targetDefense +
                      (attack.damage ? " · Damage " + attack.damage.roll.total : " · No damage")
                    }
                  />
                </ListItem>
              ))}
            </List>
          ) : (
            <Alert severity="info">Load a character to view saved combat history.</Alert>
          )}
        </Stack>
      </Paper>


  );
}
