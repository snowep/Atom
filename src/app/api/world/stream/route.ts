import { createJsonEventStream } from "@/server/http/event-stream";
import { getWorldSnapshot } from "@/server/game/world";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return createJsonEventStream(request, {
    eventName: "world-update",
    snapshotKey: "world",
    getSnapshot: () => ({ world: getWorldSnapshot() }),
    errorMessage: "World updates are temporarily unavailable.",
  });
}
