export const SUPPORTED_DICE = [3, 4, 6, 8, 10, 12, 20, 100] as const;

export type DieSides = (typeof SUPPORTED_DICE)[number];
export type RollSign = 1 | -1;
export type KeepMode = "highest" | "lowest";
export type D20CheckMode = "normal" | "advantage" | "disadvantage";

export type KeepRule = { mode: KeepMode; count: number };

export type DiceExpressionTerm =
  | { kind: "dice"; sign: RollSign; count: number; sides: DieSides; keep?: KeepRule }
  | { kind: "modifier"; sign: RollSign; value: number };

export type ParsedDiceExpression = { source: string; terms: DiceExpressionTerm[] };

export type DiceRollContext = {
  actorId?: string;
  eventId?: string;
  purpose?: string;
  source?: string;
};

export type DieResult = {
  sides: DieSides;
  face: number;
  rawFaces: number[];
  kept: boolean;
};

export type DiceTermResult = {
  kind: "dice";
  sign: RollSign;
  count: number;
  sides: DieSides;
  keep?: KeepRule;
  dice: DieResult[];
  subtotal: number;
  signedSubtotal: number;
};

export type ModifierTermResult = {
  kind: "modifier";
  sign: RollSign;
  value: number;
  signedValue: number;
};

export type DiceRollTermResult = DiceTermResult | ModifierTermResult;

export type DiceRollRecord = {
  id: string;
  expression: string;
  rulesVersion: "1";
  createdAt: string;
  context?: DiceRollContext;
  checkMode?: D20CheckMode;
  terms: DiceRollTermResult[];
  total: number;
};
