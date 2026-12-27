import { NextResponse } from "next/server";
import { loadCharacter } from "@/server/game/characters";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const character = loadCharacter(id);
  if (!character) {
    return NextResponse.json({ error: "Character was not found." }, { status: 404 });
  }
  return NextResponse.json({ character }, { headers: { "Cache-Control": "no-store" } });
}
