"use client";

import type { Dispatch, FormEvent, SetStateAction } from "react";
import { Alert, Button, Paper, Stack, TextField, Typography } from "@mui/material";
import type { DiceRollRecord } from "@/game/rules/dice/types";
import { formatRollTerm } from "./character-format";


type Props = {
  diceExpression: string;
  setDiceExpression: Dispatch<SetStateAction<string>>;
  rolling: boolean;
  diceError: string;
  diceResult: DiceRollRecord | null;
  handleRoll: (event: FormEvent<HTMLFormElement>) => void;
};

export function DiceRollPanel({
  diceExpression, setDiceExpression, rolling, diceError, diceResult, handleRoll,
}: Props) {
  return (
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h5" component="h2">Dice engine</Typography>
          <Typography color="text.secondary" variant="body2">
            Roll a safe dice expression. Every physical die result and the final total are saved to local SQLite.
            Examples: 1d20, 2d6+3, 4d6kh3, 1d100, 1d3.
          </Typography>
          <Stack component="form" direction={{ xs: "column", sm: "row" }} spacing={2} onSubmit={handleRoll}>
            <TextField
              label="Dice expression"
              value={diceExpression}
              onChange={(event) => setDiceExpression(event.target.value)}
              fullWidth
            />
            <Button type="submit" variant="contained" disabled={rolling}>
              {rolling ? "Rolling..." : "Roll dice"}
            </Button>
          </Stack>
          {diceError ? <Alert severity="error">{diceError}</Alert> : null}
          {diceResult ? (
            <Alert severity="success">
              <Stack spacing={0.5}>
                <Typography sx={{ fontWeight: 700 }}>Total: {diceResult.total}</Typography>
                <Typography variant="body2">
                  {diceResult.terms.map(formatRollTerm).join(" · ")}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Roll ID: {diceResult.id} · Rules engine {diceResult.rulesVersion}
                </Typography>
              </Stack>
            </Alert>
          ) : null}
        </Stack>
      </Paper>

  );
}
