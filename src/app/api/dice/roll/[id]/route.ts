import { NextResponse } from "next/server";
import { loadDiceRoll } from "@/server/game/dice-rolls";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const roll = loadDiceRoll(id);
  if (!roll) {
    return NextResponse.json({ error: "Dice roll was not found." }, { status: 404 });
  }
  return NextResponse.json({ roll }, { headers: { "Cache-Control": "no-store" } });
}
