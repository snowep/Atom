import { isSameOriginLocalRequest } from "@/server/http/request-security";
import { apiRateLimitResponse } from "@/server/http/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { rollDiceExpression } from "@/game/rules/dice";
import { listRecentDiceRolls, saveDiceRoll } from "@/server/game/dice-rolls";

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


const HistoryQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
}).strict();

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = HistoryQuerySchema.safeParse(
    Object.fromEntries(url.searchParams.entries()),
  );
  if (!parsed.success) {
    return NextResponse.json({ error: "Dice history query is invalid." }, { status: 400 });
  }

  try {
    return NextResponse.json(
      { rolls: listRecentDiceRolls(parsed.data.limit) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Dice roll history is temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(request: Request) {
  if (!isSameOriginLocalRequest(request)) {
    return Response.json({ error: "This mutation requires a same-origin local request." }, { status: 403 });
  }
  if (process.env.ATOM_ENABLE_DEVELOPER_TOOLS !== "1") {
    return Response.json({ error: "This rules sandbox action is disabled outside developer mode." }, { status: 403 });
  }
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
