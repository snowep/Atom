import { isSameOriginLocalRequest } from "@/server/http/request-security";
import { apiRateLimitResponse } from "@/server/http/rate-limit";
import { WorldAdvanceRequestSchema } from "@/game/world/types";
import { advanceWorldHours, getWorldSnapshot } from "@/server/game/world";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOriginLocalRequest(request)) {
    return Response.json({ error: "This mutation requires a same-origin local request." }, { status: 403 });
  }
  const rateLimitResponse = apiRateLimitResponse("POST /api/world/advance");
  if (rateLimitResponse) return rateLimitResponse;
  let body: unknown;
  try {
    body = await request.json() as unknown;
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = WorldAdvanceRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({
      error: "Hours must be a whole number between 1 and 24.",
    }, { status: 400 });
  }

  try {
    advanceWorldHours(parsed.data.hours);
    return Response.json({ world: getWorldSnapshot() }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      { error: "The world simulation could not be advanced." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
