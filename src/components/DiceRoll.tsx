"use client";

import { Box, Chip, Paper, Typography } from "@mui/material";

export type DiceRollResult = {
  roll: number;
  modifier: number;
  total: number;
  difficulty: number;
  success: boolean;
  sequence: number;
};

export default function DiceRoll({ result }: { result: DiceRollResult }) {
  return (
    <Paper
      role="status"
      aria-live="polite"
      variant="outlined"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 2,
        p: 2,
        overflow: "hidden",
        borderColor: result.success ? "success.main" : "divider",
        "@keyframes diceTumble": {
          "0%": { transform: "translateY(-18px) rotate(-150deg) scale(.7)", opacity: 0 },
          "55%": { transform: "translateY(3px) rotate(18deg) scale(1.08)", opacity: 1 },
          "78%": { transform: "translateY(-2px) rotate(-7deg) scale(.98)" },
          "100%": { transform: "translateY(0) rotate(0) scale(1)", opacity: 1 },
        },
      }}
    >
      <Box
        key={result.sequence}
        sx={{
          width: 64,
          height: 64,
          flex: "0 0 auto",
          display: "grid",
          placeItems: "center",
          clipPath: "polygon(50% 0%, 94% 25%, 94% 75%, 50% 100%, 6% 75%, 6% 25%)",
          background: "linear-gradient(145deg, #c8ad7c, #806744)",
          color: "#171717",
          fontWeight: 900,
          fontSize: 25,
          animation: "diceTumble 760ms cubic-bezier(.2,.8,.2,1) both",
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }}
      >
        {result.roll}
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography variant="overline" color="text.secondary">D20 CHECK</Typography>
        <Typography sx={{ fontWeight: 800 }}>
          {result.roll} {result.modifier >= 0 ? "+" : "−"} {Math.abs(result.modifier)} = {result.total}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Difficulty {result.difficulty}
        </Typography>
      </Box>
      <Chip
        size="small"
        color={result.success ? "success" : "default"}
        label={result.success ? "Success" : "Failure"}
      />
    </Paper>
  );
}
