export type DiceRollTermView =
  | {
      kind: "dice";
      sign: 1 | -1;
      count: number;
      sides: number;
      keep?: { mode: "highest" | "lowest"; count: number };
      dice: Array<{ face: number; kept: boolean }>;
    }
  | { kind: "modifier"; sign: 1 | -1; value: number };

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
