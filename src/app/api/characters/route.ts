import { isSameOriginLocalRequest } from "@/server/http/request-security";
import { apiRateLimitResponse } from "@/server/http/rate-limit";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { CharacterCreateInputSchema } from "@/game/character/types";
import { createCharacter, listCharacters } from "@/server/game/characters";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(
      { characters: listCharacters() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Unable to load saved characters." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isSameOriginLocalRequest(request)) {
    return Response.json({ error: "This mutation requires a same-origin local request." }, { status: 403 });
  }
  const rateLimitResponse = apiRateLimitResponse("POST /api/characters");
  if (rateLimitResponse) return rateLimitResponse;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = CharacterCreateInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Character data is invalid.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const character = createCharacter(parsed.data);
    return NextResponse.json({ character }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: "Character data is invalid.", issues: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Unable to save the character." }, { status: 500 });
  }
}
