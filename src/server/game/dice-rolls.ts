import { eq } from "drizzle-orm";
import { DiceRollRecordSchema } from "@/game/rules/dice/schema";
import type { DiceRollRecord } from "@/game/rules/dice/types";
import { getDatabase } from "@/server/db";
import { diceRolls } from "@/server/db/schema";

type GameDatabase = ReturnType<typeof getDatabase>;

function parseRollPayload(payload: string): DiceRollRecord {
  let value: unknown;
  try {
    value = JSON.parse(payload) as unknown;
  } catch {
    throw new Error("Stored dice roll is not valid JSON.");
  }
  const parsed = DiceRollRecordSchema.safeParse(value);
  if (!parsed.success) throw new Error("Stored dice roll does not match its schema.");
  return parsed.data as DiceRollRecord;
}

export function saveDiceRoll(
  record: DiceRollRecord,
  db: GameDatabase = getDatabase(),
): DiceRollRecord {
  db.insert(diceRolls).values({
    id: record.id,
    expression: record.expression,
    total: record.total,
    rulesVersion: record.rulesVersion,
    context: record.context ? JSON.stringify(record.context) : null,
    payload: JSON.stringify(record),
    createdAt: new Date(record.createdAt),
  }).run();
  return record;
}

export function loadDiceRoll(
  id: string,
  db: GameDatabase = getDatabase(),
): DiceRollRecord | null {
  const row = db.select().from(diceRolls).where(eq(diceRolls.id, id)).get();
  return row ? parseRollPayload(row.payload) : null;
}
