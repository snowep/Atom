import { EncounterError, getActiveEncounter } from "@/server/game/encounters";
import { isSameOriginLocalRequest } from "@/server/http/request-security";
import { apiRateLimitResponse } from "@/server/http/rate-limit";
import { z } from "zod";
import { PlayerWorldError, PlayerWorldNpcIdSchema } from "@/server/game/player-world";
import { processFreeTextDialogue } from "@/server/game/dialogue-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RequestSchema = z.object({
  characterId: z.string().uuid(),
  npcId: PlayerWorldNpcIdSchema,
  text: z.string().trim().min(1).max(500),
}).strict();

export async function POST(request: Request) {
  if (!isSameOriginLocalRequest(request)) {
    return Response.json({ error: "Game actions require a same-origin local request." }, { status: 403 });
  }
  const rateLimitResponse = apiRateLimitResponse("POST /api/player-world/dialogue");
  if (rateLimitResponse) return rateLimitResponse;

  let body: unknown;
  try {
    body = await request.json() as unknown;
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (parsed.success && getActiveEncounter(parsed.data.characterId)?.status === "active") {
    return Response.json({ error: "This action is unavailable during an active encounter." }, { status: 409 });
  }
  if (!parsed.success) return Response.json({ error: "Dialogue input is invalid." }, { status: 400 });

  try {
    const result = processFreeTextDialogue(
      parsed.data.characterId,
      parsed.data.npcId,
      parsed.data.text,
    );
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof PlayerWorldError || error instanceof EncounterError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof z.ZodError || error instanceof RangeError) {
      return Response.json({ error: "Dialogue input is invalid." }, { status: 400 });
    }
    return Response.json({ error: "The conversation could not be completed." }, { status: 500 });
  }
}
