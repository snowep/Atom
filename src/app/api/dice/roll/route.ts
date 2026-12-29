import { apiRateLimitResponse } from "@/server/http/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { rollDiceExpression } from "@/game/rules/dice";
import { saveDiceRoll } from "@/server/game/dice-rolls";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RollRequestSchema = z.object({
  expression: z.string().min(1).max(80),
  context: z.object({
    actorId: z.string().max(100).optional(),
    eventId: z.string().max(100).optional(),
    purpose: z.string().max(120).optional(),
    source: z.string().max(120).optional(),
  }).strict().optional(),
}).strict();

export async function POST(request: Request) {
  const rateLimitResponse = apiRateLimitResponse("POST /api/dice/roll");
  if (rateLimitResponse) return rateLimitResponse;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = RollRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dice roll request is invalid.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const record = rollDiceExpression(parsed.data.expression, { context: parsed.data.context });
    saveDiceRoll(record);
    return NextResponse.json({ roll: record }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Dice expression could not be rolled." },
      { status: 400 },
    );
  }
}
