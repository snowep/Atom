import { NextResponse } from "next/server";
import { deriveCharacterStats } from "@/game/character/derived-stats";
import { loadCharacter } from "@/server/game/characters";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  try {
    const character = loadCharacter(id);
    if (!character) {
      return NextResponse.json({ error: "Character was not found." }, { status: 404 });
    }

    return NextResponse.json(
      { characterId: character.id, stats: deriveCharacterStats(character) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Character-derived statistics are temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
