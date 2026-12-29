import { z } from "zod";
import { createJsonEventStream } from "@/server/http/event-stream";
import { getPlayerWorldSnapshot } from "@/server/game/player-world";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const characterId = new URL(request.url).searchParams.get("characterId");
  const parsed = z.string().uuid().safeParse(characterId);
  if (!parsed.success) {
    return Response.json(
      { error: "A valid characterId is required." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  return createJsonEventStream(request, {
    eventName: "player-world-update",
    snapshotKey: "player-world:" + parsed.data,
    intervalMs: 1_000,
    getSnapshot: () => ({ snapshot: getPlayerWorldSnapshot(parsed.data) }),
    errorMessage: "Player world updates are temporarily unavailable.",
  });
}
