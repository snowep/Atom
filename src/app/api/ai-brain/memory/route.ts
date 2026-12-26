import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { npcNarrativeRegistry } from "@/jianghu/narrative-registry";
import { buildNpcMemoryContext, detectPlayerPromise } from "@/jianghu/npc-memory";
import { appendNpcMemoryEvent, loadNpcMemoryEvents } from "@/lib/db/npc-memory-repository";
import type { NpcId, Place } from "@/jianghu/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const validPlaces = new Set<Place>(["village","forest","valley","sect","shrine","market","river-town","mountain-pass","abandoned-mine","hidden-grove"]);

function isLoopbackHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/^\\[|\\]$/g, "");
  return normalized === "localhost" || normalized === "127.0.0.1" || normalized === "::1";
}

function isLoopbackRequest(request: Request): boolean {
  return isLoopbackHostname(new URL(request.url).hostname);
}

function hasSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const originUrl = new URL(origin);
    const requestUrl = new URL(request.url);
    if (originUrl.origin === requestUrl.origin) return true;
    // Local dev/test servers may use localhost and 127.0.0.1 interchangeably.
    // Treat only same-scheme, same-port loopback aliases as equivalent.
    return isLoopbackHostname(originUrl.hostname)
      && isLoopbackHostname(requestUrl.hostname)
      && originUrl.protocol === requestUrl.protocol
      && originUrl.port === requestUrl.port;
  } catch {
    return false;
  }
}

// Memory rows are keyed by NPC, not player. Keep this API local-only until the
// database schema and every query are scoped to a stable player identity.
export async function POST(request: Request) {
  if (!isLoopbackRequest(request)) return NextResponse.json({ error: "NPC memory is available only in the local game." }, { status: 403 });
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Cross-site request." }, { status: 403 });

  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return NextResponse.json({ error: "Invalid memory event." }, { status: 400 }); }

  const npcId = body.npcId;
  const playerMessage = body.playerMessage;
  const npcReply = body.npcReply;
  const place = body.place;
  const day = body.day;
  const trustDelta = body.trustDelta;
  const affinityDelta = body.affinityDelta;
  const requestedSourceEventId = body.sourceEventId;

  if (typeof npcId !== "string" || !Object.hasOwn(npcNarrativeRegistry, npcId)
    || typeof playerMessage !== "string" || playerMessage.trim().length < 1 || playerMessage.length > 240
    || typeof npcReply !== "string" || npcReply.trim().length < 1 || npcReply.length > 1200
    || (requestedSourceEventId !== undefined && (typeof requestedSourceEventId !== "string"
      || !/^[A-Za-z0-9._:-]{8,128}$/.test(requestedSourceEventId)))
    || typeof place !== "string" || !validPlaces.has(place as Place)
    || !Number.isSafeInteger(day) || (day as number) < 1
    || !Number.isSafeInteger(trustDelta) || Math.abs(trustDelta as number) > 20
    || !Number.isSafeInteger(affinityDelta) || Math.abs(affinityDelta as number) > 20) {
    return NextResponse.json({ error: "Invalid NPC memory fields." }, { status: 400 });
  }

  // Reuse a client key on retries. The repository's unique constraint makes all
  // event kinds for this conversation idempotent without losing exact message text.
  const sourceEventId = typeof requestedSourceEventId === "string" ? requestedSourceEventId : randomUUID();
  const common = {
    npcId: npcId as NpcId,
    scope: "personally-witnessed" as const,
    day: day as number,
    place,
    playerText: playerMessage.trim(),
    npcText: npcReply.trim(),
    trustDelta: trustDelta as number,
    affinityDelta: affinityDelta as number,
    sourceEventId,
  };
  const conversation = appendNpcMemoryEvent({
    ...common,
    kind: "conversation",
    summary: `Heard the player say: "${playerMessage.trim()}". Replied: "${npcReply.trim()}".`.slice(0, 1500),
  });
  if (conversation.playerText !== playerMessage.trim()
    || conversation.npcText !== npcReply.trim()
    || conversation.day !== day
    || conversation.place !== place
    || conversation.trustDelta !== trustDelta
    || conversation.affinityDelta !== affinityDelta) {
    return NextResponse.json({ error: "This memory event ID was already used for a different conversation." }, { status: 409 });
  }

  const promise = detectPlayerPromise(playerMessage);
  if (promise) {
    appendNpcMemoryEvent({
      ...common,
      kind: "promise-made",
      summary: `The player made a commitment: "${promise}".`,
      trustDelta: 0,
      affinityDelta: 0,
      promiseStatus: "open",
    });
  }

  if (trustDelta !== 0 || affinityDelta !== 0) {
    appendNpcMemoryEvent({
      ...common,
      kind: "relationship-change",
      summary: `This interaction changed trust by ${trustDelta} and affinity by ${affinityDelta}.`,
      trustDelta: 0,
      affinityDelta: 0,
    });
  }

  const context = buildNpcMemoryContext(loadNpcMemoryEvents(npcId as string));
  return NextResponse.json({
    stored: true,
    sourceEventId,
    memoryCount: context.witnessedEvents.length,
    openPromises: context.promises.filter((item) => item.status === "open").length,
    ...context,
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request) {
  if (!isLoopbackRequest(request)) return NextResponse.json({ error: "NPC memory is available only in the local game." }, { status: 403 });
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Cross-site request." }, { status: 403 });
  const { searchParams } = new URL(request.url);
  const npcId = searchParams.get("npcId");
  if (!npcId || !Object.hasOwn(npcNarrativeRegistry, npcId)) {
    return NextResponse.json({ error: "Unknown NPC." }, { status: 400 });
  }
  return NextResponse.json(buildNpcMemoryContext(loadNpcMemoryEvents(npcId)), {
    headers: { "Cache-Control": "no-store" },
  });
}
