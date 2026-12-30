import { getActiveEncounter } from "@/server/game/encounters";
import { isSameOriginLocalRequest } from "@/server/http/request-security";
import { apiRateLimitResponse } from "@/server/http/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { EquipmentItemIdSchema } from "@/game/items/catalog";
import { EconomyError, sellMarketItem } from "@/server/game/economy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RequestSchema = z.object({
  characterId: z.string().uuid(),
  actionId: z.string().uuid(),
  itemId: EquipmentItemIdSchema,
  quantity: z.number().int().min(1).max(99).default(1),
}).strict();

export async function POST(request: Request) {
  if (!isSameOriginLocalRequest(request)) {
    return NextResponse.json({ error: "Game actions require a same-origin local request." }, { status: 403 });
  }
  const rateLimitResponse = apiRateLimitResponse("POST /api/economy/sell");
  if (rateLimitResponse) return rateLimitResponse;
  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
  const parsed = RequestSchema.safeParse(body);
  if (parsed.success && getActiveEncounter(parsed.data.characterId)?.status === "active") {
    return NextResponse.json({ error: "This action is unavailable during an active encounter." }, { status: 409 });
  }
  if (!parsed.success) return NextResponse.json({ error: "Market transaction request is invalid." }, { status: 400 });
  try {
    return NextResponse.json({ economy: sellMarketItem(parsed.data) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof EconomyError) return NextResponse.json({ error: error.message }, { status: error.status });
    if (error instanceof z.ZodError || error instanceof RangeError) return NextResponse.json({ error: "Market transaction request is invalid." }, { status: 400 });
    return NextResponse.json({ error: "Market transaction could not be completed." }, { status: 500 });
  }
}
