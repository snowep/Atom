import type { DiceRollRecord } from "@/game/rules/dice/types";

export type DiceRollTermView = DiceRollRecord["terms"][number];

export function formatModifier(value: number): string {
  return (value >= 0 ? "+" : "") + String(value);
}

export function formatRollTerm(term: DiceRollTermView): string {
  if (term.kind === "modifier") {
    return (term.sign > 0 ? "+" : "-") + String(term.value);
  }
  const keepText = term.keep
    ? "k" + (term.keep.mode === "highest" ? "h" : "l") + String(term.keep.count)
    : "";
  const faces = term.dice.map((die) => String(die.face) + (die.kept ? "" : " (dropped)")).join(", ");
  return (term.sign < 0 ? "-" : "") + String(term.count) + "d" + String(term.sides) + keepText + ": [" + faces + "]";
}
