import { getActiveEncounter } from "@/server/game/encounters";
import { apiRateLimitResponse } from "@/server/http/rate-limit";
import { isSameOriginLocalRequest } from "@/server/http/request-security";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  applyCharacterDamage,
  getCharacterHealth,
  healCharacter,
  listCharacterHealthEvents,
  takeLongRest,
  recoverAfterDefeat,
  takeShortRest,
  CharacterCannotRestError,
  CharacterUnsafeRestLocationError,
  LongRestCooldownError,
  CharacterHealthNotFoundError,
  InsufficientHitDiceError,
} from "@/server/game/health";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };
const IdSchema = z.string().uuid();
const HealthActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("damage"),
    amount: z.number().int().min(1).max(100_000),
    source: z.string().trim().min(1).max(100).optional(),
  }).strict(),
  z.object({
    action: z.literal("healing"),
    amount: z.number().int().min(1).max(100_000),
    source: z.string().trim().min(1).max(100).optional(),
  }).strict(),
  z.object({
    action: z.literal("short-rest"),
    hitDiceToSpend: z.number().int().min(1).max(20),
  }).strict(),
  z.object({
    action: z.literal("long-rest"),
  }).strict(),
  z.object({
    action: z.literal("defeat-recovery"),
  }).strict(),
]);

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!IdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "A valid character ID is required." }, { status: 400 });
  }
  try {
    return NextResponse.json({
      health: getCharacterHealth(id),
      events: listCharacterHealthEvents(id),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof CharacterHealthNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json({ error: "Unable to load character health." }, { status: 503 });
  }
}

export async function POST(request: Request, context: RouteContext) {
  if (!isSameOriginLocalRequest(request)) {
    return NextResponse.json({ error: "Health changes require a same-origin local request." }, { status: 403 });
  }
  const rateLimitResponse = apiRateLimitResponse("POST /api/characters/:id/health");
  if (rateLimitResponse) return rateLimitResponse;
  const { id } = await context.params;
  if (!IdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "A valid character ID is required." }, { status: 400 });
  }
  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }

  const parsed = HealthActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Health action is invalid.", issues: parsed.error.issues }, { status: 400 });
  }
  if (parsed.data.action.endsWith("rest") || parsed.data.action === "short-rest") {
    if (getActiveEncounter(id)?.status === "active") {
      return NextResponse.json({ error: "Resting is unavailable during an active encounter." }, { status: 409 });
    }
  }

  if ((parsed.data.action === "damage" || parsed.data.action === "healing") && process.env.ATOM_ENABLE_DEVELOPER_TOOLS !== "1") {
    return NextResponse.json({ error: "Manual damage and healing are available only in developer mode." }, { status: 403 });
  }

  try {
    const result = parsed.data.action === "damage"
      ? applyCharacterDamage(id, parsed.data.amount, parsed.data.source ?? null)
      : parsed.data.action === "healing"
        ? healCharacter(id, parsed.data.amount, parsed.data.source ?? null)
        : parsed.data.action === "short-rest"
          ? takeShortRest(id, parsed.data.hitDiceToSpend)
          : parsed.data.action === "long-rest"
            ? takeLongRest(id)
            : recoverAfterDefeat(id);

    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof CharacterHealthNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof InsufficientHitDiceError || error instanceof CharacterCannotRestError
      || error instanceof CharacterUnsafeRestLocationError || error instanceof LongRestCooldownError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof RangeError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Health action could not be resolved." }, { status: 500 });
  }
}
