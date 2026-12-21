"use client";

import { Box, Chip, Paper, Stack, Typography } from "@mui/material";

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
  opponent?: { roll: number; dice: number[]; mode: "normal" | "advantage" | "disadvantage"; modifier: number; total: number; difficulty: number; success: boolean; damage?: number; damageDice?: number[]; label?: string };
};

export default function DiceRoll({ result }: { result: DiceRollResult }) {
  const dice = result.dice?.length ? result.dice : [result.roll];
  const modeLabel = result.mode === "advantage" ? "ADVANTAGE"
    : result.mode === "disadvantage" ? "DISADVANTAGE" : "NORMAL";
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
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
        {dice.map((value, index) => (
          <Box
            key={`${result.sequence}-${index}`}
            sx={{
              width: dice.length > 1 ? 52 : 64,
              height: dice.length > 1 ? 52 : 64,
              flex: "0 0 auto",
              display: "grid",
              placeItems: "center",
              clipPath: "polygon(50% 0%, 94% 25%, 94% 75%, 50% 100%, 6% 75%, 6% 25%)",
              background: value === result.roll ? "linear-gradient(145deg, #c8ad7c, #806744)" : "linear-gradient(145deg, #77736c, #4b4944)",
              color: "#171717",
              fontWeight: 900,
              fontSize: dice.length > 1 ? 21 : 25,
              animation: "diceTumble 760ms cubic-bezier(.2,.8,.2,1) both",
              animationDelay: `${index * 80}ms`,
              "@media (prefers-reduced-motion: reduce)": { animation: "none" },
            }}
          >
            {value}
          </Box>
        ))}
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
        {result.opponent && <Box sx={{mt:1,pt:1,borderTop:1,borderColor:"divider"}}><Typography variant="overline" color="text.secondary">{result.opponent.label ?? "ENEMY COUNTERATTACK"} · {result.opponent.mode.toUpperCase()}</Typography><Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap"><Typography variant="body2" fontWeight={700}>D20</Typography>{result.opponent.dice.map((value,index)=><Chip key={`${result.sequence}-opponent-${index}`} size="small" label={value}/>)}<Typography variant="body2">{result.opponent.roll} {result.opponent.modifier>=0?"+":"−"} {Math.abs(result.opponent.modifier)} = {result.opponent.total} vs AC {result.opponent.difficulty}</Typography><Chip size="small" color={result.opponent.success?"success":"error"} label={result.opponent.success?"Hit":"Miss"}/></Stack><Typography variant="caption" color="text.secondary">Damage {result.opponent.damage??0}{result.opponent.damageDice?.length?` · ${result.opponent.damageDice.join(" + ")}`:""}</Typography></Box>}
      </Box>
      <Chip
        size="small"
        color={result.success ? "success" : "default"}
        label={result.success ? "Success" : "Failure"}
      />
    </Paper>
  );
}
