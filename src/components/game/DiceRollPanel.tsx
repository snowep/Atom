"use client";

import { useEffect, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import {
  Alert,
  Button,
  Divider,
  Grow,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import type { DiceRollRecord } from "@/game/rules/dice/types";
import { formatRollTerm } from "./character-format";

type HistoryResponse = {
  rolls?: DiceRollRecord[];
  error?: string;
};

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
  const [history, setHistory] = useState<DiceRollRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const latestRollId = diceResult?.id;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    void fetch("/api/dice/roll?limit=10", {
      cache: "no-store",
      signal: controller.signal,
    }).then(async (response) => {
      const body = await response.json() as HistoryResponse;
      if (!response.ok || !Array.isArray(body.rolls)) {
        throw new Error(body.error ?? "Dice roll history could not be loaded.");
      }
      if (active) {
        setHistory(body.rolls);
        setHistoryError("");
      }
    }).catch((reason: unknown) => {
      if (active && !controller.signal.aborted) {
        setHistoryError(reason instanceof Error ? reason.message : "Dice roll history could not be loaded.");
      }
    }).finally(() => {
      if (active) setHistoryLoading(false);
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [latestRollId]);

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
          <Grow in timeout={260}>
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
          </Grow>
        ) : null}
        <Divider />
        <Typography variant="h6" component="h3">Recent dice rolls</Typography>
        {historyLoading ? (
          <Typography color="text.secondary" variant="body2">Loading dice history…</Typography>
        ) : null}
        {historyError ? <Alert severity="error">{historyError}</Alert> : null}
        {!historyLoading && !historyError && history.length === 0 ? (
          <Typography color="text.secondary" variant="body2">No saved dice rolls yet.</Typography>
        ) : null}
        {history.length > 0 ? (
          <List dense disablePadding>
            {history.map((roll) => (
              <ListItem key={roll.id} divider disableGutters>
                <ListItemText
                  primary={roll.expression + " = " + roll.total}
                  secondary={roll.terms.map(formatRollTerm).join(" · ") + " · " + new Date(roll.createdAt).toLocaleString()}
                />
              </ListItem>
            ))}
          </List>
        ) : null}
      </Stack>
    </Paper>
  );
}
