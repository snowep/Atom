"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSound } from "@/components/SoundProvider";
import D20Stage from "@/components/D20Stage";
import { Box, Chip, Paper, Typography } from "@mui/material";

export type DiceRollResult = {
  roll: number; modifier: number; total: number; difficulty: number;
  success: boolean; sequence: number; dice?: number[];
  mode?: "normal" | "advantage" | "disadvantage"; label?: string;
  damage?: number; damageDice?: number[];
};

const DURATION = 1400;

export default function DiceRoll({ result }: { result: DiceRollResult }) {
  return <DiceRollPresentation key={result.sequence} result={result} />;
}

function DiceRollPresentation({ result }: { result: DiceRollResult }) {
  const dice = useMemo(() => result.dice?.length ? result.dice : [result.roll], [result.dice, result.roll]);
  const [reduced, setReduced] = useState(false);
  const [done, setDone] = useState(false);
  const outcomePlayed = useRef(false);
  const { play } = useSound();

  useEffect(() => {
    if (!window.matchMedia) return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);

  useEffect(() => {
    play("dice_roll");
    return () => { outcomePlayed.current = false; };
    // One sound per keyed roll, regardless of preference changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result.sequence]);

  useEffect(() => {
    if (reduced) return;
    const timer = window.setTimeout(() => setDone(true), DURATION);
    return () => window.clearTimeout(timer);
  }, [reduced, result.sequence]);

  useEffect(() => {
    const combat = /ATTACK|STRIKE|FEINT/i.test(result.label ?? "");
    if (!combat || !(reduced || done) || outcomePlayed.current) return;
    outcomePlayed.current = true;
    play(result.success ? "hit" : "miss");
  }, [done, reduced, play, result.label, result.success]);

  const settled = reduced || done;
  const mode = result.mode ?? "normal";
  return (
    <Paper role="status" aria-live="polite" aria-atomic="true"
      data-animation-state={settled ? "result" : "spin"}
      data-dice-mode={mode}
      data-dice-count={dice.length}
      variant="outlined"
      sx={{ p: 2, overflow: "hidden", borderColor: settled ? (result.success ? "success.main" : "error.main") : "divider" }}>
      <D20Stage values={dice} kept={result.roll} mode={mode} success={result.success} animate={!reduced} duration={DURATION} />
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, visibility: settled ? "visible" : "hidden" }}>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="overline" color="text.secondary">
            {result.label ?? "D20 CHECK"} · {mode.toUpperCase()}
          </Typography>
          <Typography sx={{ fontWeight: 800, fontSize: 22 }}>
            {result.roll} {result.modifier >= 0 ? "+" : "−"} {Math.abs(result.modifier)} = {result.total}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
            Difficulty {result.difficulty}{dice.length > 1 ? " · Dice " + dice.join(", ") : ""}
          </Typography>
          {result.damage !== undefined && <Typography variant="caption" color="text.secondary">
            Damage {result.damage}{result.damageDice?.length ? " · " + result.damageDice.join(" + ") : ""}
          </Typography>}
        </Box>
        <Chip size="small" color={result.success ? "success" : "error"} label={result.success ? "Success" : "Failure"} />
      </Box>
    </Paper>
  );
}
