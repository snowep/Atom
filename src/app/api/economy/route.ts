import { NextResponse } from "next/server";
import { z } from "zod";
import { EconomyError, getEconomySnapshot } from "@/server/game/economy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const characterId = new URL(request.url).searchParams.get("characterId");
  if (!characterId || !z.string().uuid().safeParse(characterId).success) {
    return NextResponse.json({ error: "A valid characterId query parameter is required." }, { status: 400 });
  }
  try {
    return NextResponse.json({ economy: getEconomySnapshot(characterId) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof EconomyError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: "The local market could not be loaded." }, { status: 500 });
  }
}
