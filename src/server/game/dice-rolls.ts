import { desc, eq } from "drizzle-orm";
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

export function listRecentDiceRolls(
  limit = 10,
  db: GameDatabase = getDatabase(),
): DiceRollRecord[] {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
    throw new RangeError("Dice roll history limit must be an integer between 1 and 50.");
  }

  return db.select().from(diceRolls)
    .orderBy(desc(diceRolls.createdAt))
    .limit(limit)
    .all()
    .map((row) => parseRollPayload(row.payload));
}
