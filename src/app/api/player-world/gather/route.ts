import { getActiveEncounter } from "@/server/game/encounters";
import { isSameOriginLocalRequest } from "@/server/http/request-security";
import { apiRateLimitResponse } from "@/server/http/rate-limit";
import { z } from "zod";
import { PlayerWorldError, PlayerWorldResourceIdSchema, gatherPlayerResource } from "@/server/game/player-world";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RequestSchema = z.object({
  characterId: z.string().uuid(),
  resourceId: PlayerWorldResourceIdSchema,
  quantity: z.number().int().min(1).max(5).default(1),
}).strict();

export async function POST(request: Request) {
  if (!isSameOriginLocalRequest(request)) {
    return Response.json({ error: "Game actions require a same-origin local request." }, { status: 403 });
  }
  const rateLimitResponse = apiRateLimitResponse("POST /api/player-world/gather");
  if (rateLimitResponse) return rateLimitResponse;
  let body: unknown;
  try { body = await request.json() as unknown; }
  catch { return Response.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
  const parsed = RequestSchema.safeParse(body);
  if (parsed.success && getActiveEncounter(parsed.data.characterId)?.status === "active") {
    return Response.json({ error: "This action is unavailable during an active encounter." }, { status: 409 });
  }
  if (!parsed.success) return Response.json({ error: "Gather request is invalid." }, { status: 400 });
  try {
    return Response.json({ snapshot: gatherPlayerResource(parsed.data.characterId, parsed.data.resourceId, parsed.data.quantity) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof PlayerWorldError) return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof z.ZodError || error instanceof RangeError) return Response.json({ error: "Gather request is invalid." }, { status: 400 });
    return Response.json({ error: "Gathering could not be completed." }, { status: 500 });
  }
}
