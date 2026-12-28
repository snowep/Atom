import { z } from "zod";
import { PlayerWorldError, getPlayerWorldSnapshot } from "@/server/game/player-world";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const characterId = new URL(request.url).searchParams.get("characterId");
  const parsed = z.string().uuid().safeParse(characterId);
  if (!parsed.success) return Response.json({ error: "A valid characterId is required." }, { status: 400 });
  try {
    return Response.json({ snapshot: getPlayerWorldSnapshot(parsed.data) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof PlayerWorldError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "The player world could not be loaded." }, { status: 500 });
  }
}
