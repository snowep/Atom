"use client";

import { useEffect, useMemo, useState } from "react";
import { useSound } from "@/components/SoundProvider";
import { motion, type Variants } from "framer-motion";
import { Box, Chip, Paper, Typography } from "@mui/material";

export type DiceRollResult = {
  roll: number;
  modifier: number;
  total: number;
  difficulty: number;
  success: boolean;
  sequence: number;
  dice?: number[];
  mode?: "normal" | "advantage" | "disadvantage";
  label?: string;
  damage?: number;
  damageDice?: number[];
};

type DiceAnimationPhase = "shake" | "spin" | "settle" | "result";

const diceVariants: Variants = {
  shake: {
    x: [0, -4, 4, -3, 3, 0],
    rotate: [0, -8, 8, -5, 5, 0],
    scale: [1, 1.04, 0.98, 1],
    transition: { duration: 0.21, ease: "easeInOut" },
  },
  spin: {
    rotate: [0, 180, 360, 540, 720],
    y: [0, -9, 2, -6, 0],
    scale: [1, 1.06, 0.98, 1.04, 1],
    transition: { duration: 0.65, ease: "easeInOut" },
  },
  settle: {
    rotate: [0, -7, 3, 0],
    y: [0, -3, 0],
    scale: [1, 1.08, 0.98, 1],
    transition: { duration: 0.16, ease: "easeOut" },
  },
  result: {
    x: 0,
    y: 0,
    rotate: 0,
    scale: 1,
    transition: { duration: 0.1, ease: "easeOut" },
  },
};

/**
 * Keying the animation by the roll sequence gives every roll a fresh lifecycle.
 * A newer roll unmounts the previous one, clearing its interval and timeouts.
 */
export default function DiceRoll({ result }: { result: DiceRollResult }) {
  return <DiceRollPresentation key={result.sequence} result={result} />;
}

function DiceRollPresentation({ result }: { result: DiceRollResult }) {
  const dice = useMemo(
    () => result.dice?.length ? result.dice : [result.roll],
    [result.dice, result.roll],
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || typeof window === "undefined" || !window.matchMedia) return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReducedMotion(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  const { play } = useSound();
  useEffect(() => {
    play("dice_roll");
    const isCombatRoll = /ATTACK|STRIKE|FEINT/i.test(result.label ?? "");
    const timer = window.setTimeout(() => { if (isCombatRoll) play(result.success ? "hit" : "miss"); }, prefersReducedMotion ? 0 : 1020);
    return () => window.clearTimeout(timer);
    // Each keyed roll plays once; preference changes must not replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result.sequence]);
  const [displayedDice, setDisplayedDice] = useState<number[]>(dice);
  const [phase, setPhase] = useState<DiceAnimationPhase>("shake");
  const modeLabel = result.mode === "advantage" ? "ADVANTAGE"
    : result.mode === "disadvantage" ? "DISADVANTAGE" : "NORMAL";
  const visiblePhase: DiceAnimationPhase = prefersReducedMotion ? "result" : phase;
  const settled = visiblePhase === "result";
  const faceValues = prefersReducedMotion || settled ? dice : displayedDice;

  useEffect(() => {
    if (prefersReducedMotion) return;

    let tick = 0;
    const rollInterval = window.setInterval(() => {
      tick += 1;
      setDisplayedDice(dice.map((_, index) => ((result.sequence * 3 + tick * (index + 1) * 5) % 20) + 1));
    }, 60);

    const spinTimer = window.setTimeout(() => setPhase("spin"), 210);
    const settleTimer = window.setTimeout(() => setPhase("settle"), 860);
    const finishTimer = window.setTimeout(() => {
      window.clearInterval(rollInterval);
      setDisplayedDice(dice);
      setPhase("result");
    }, 1020);

    return () => {
      window.clearInterval(rollInterval);
      window.clearTimeout(spinTimer);
      window.clearTimeout(settleTimer);
      window.clearTimeout(finishTimer);
    };
  }, [dice, prefersReducedMotion, result.sequence]);

  return (
    <Paper
      role="status"
      aria-live="polite"
      aria-atomic="true"
      data-animation-state={visiblePhase}
      variant="outlined"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 2,
        p: 2,
        overflow: "hidden",
        borderColor: result.success ? "success.main" : "error.main",
      }}
    >
      <Box aria-hidden="true" sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
        {faceValues.map((value, index) => {
          const isPrimaryResult = settled && value === result.roll;
          return (
            <motion.div
              key={`${result.sequence}-${index}`}
              variants={diceVariants}
              initial={prefersReducedMotion ? false : "result"}
              animate={visiblePhase}
              style={{
                width: dice.length > 1 ? 52 : 64,
                height: dice.length > 1 ? 52 : 64,
                flex: "0 0 auto",
                display: "grid",
                placeItems: "center",
                transformOrigin: "50% 50%",
              }}
            >
              <Box
                sx={{
                  width: "100%",
                  height: "100%",
                  display: "grid",
                  placeItems: "center",
                  clipPath: "polygon(50% 0%, 94% 25%, 94% 75%, 50% 100%, 6% 75%, 6% 25%)",
                  backgroundColor: isPrimaryResult
                    ? result.success ? "success.main" : "error.main"
                    : "action.selected",
                  color: isPrimaryResult
                    ? result.success ? "success.contrastText" : "error.contrastText"
                    : "text.primary",
                  fontWeight: 900,
                  fontSize: dice.length > 1 ? 21 : 25,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {value}
              </Box>
            </motion.div>
          );
        })}
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography variant="overline" color="text.secondary">{result.label ?? "D20 CHECK"} · {modeLabel}</Typography>
        <Typography sx={{ fontWeight: 800 }}>
          {result.roll} {result.modifier >= 0 ? "+" : "−"} {Math.abs(result.modifier)} = {result.total}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Difficulty {result.difficulty}
        </Typography>
        {result.damage !== undefined && <Typography variant="caption" color="text.secondary">Damage {result.damage}{result.damageDice?.length ? ` · ${result.damageDice.join(" + ")}` : ""}</Typography>}
      </Box>
      <Chip
        size="small"
        color={result.success ? "success" : "error"}
        label={result.success ? "Success" : "Failure"}
      />
    </Paper>
  );
}
