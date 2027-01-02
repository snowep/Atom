import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { WORLD_ID } from "@/game/world/types";
import { getDatabase } from "@/server/db";
import { worldResources } from "@/server/db/schema";
import { ensureWorld } from "@/server/game/world";
import { isSameOriginLocalRequest } from "@/server/http/request-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RequestSchema = z.object({
  resourceId: z.enum(["wild-herb", "spirit-bamboo", "iron-sand", "mountain-ginseng", "river-fish"]),
  quantity: z.number().int().min(0).max(30),
}).strict();

/**
 * Browser-suite fixture endpoint. It is unavailable in normal game runs and
 * only resets a bounded seeded resource node for deterministic E2E scenarios.
 */
export async function POST(request: Request) {
  if (process.env.ATOM_E2E_TEST_MODE !== "1") {
    return Response.json({ error: "Not found." }, { status: 404 });
  }
  if (!isSameOriginLocalRequest(request)) {
    return Response.json({ error: "This test fixture requires a same-origin local request." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json() as unknown;
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Resource fixture request is invalid." }, { status: 400 });
  }

  try {
    const db = getDatabase();
    ensureWorld(db);
    const resource = db.select().from(worldResources).where(and(
      eq(worldResources.worldId, WORLD_ID),
      eq(worldResources.resourceId, parsed.data.resourceId),
    )).get();
    if (!resource) return Response.json({ error: "Resource node was not found." }, { status: 404 });

    const quantity = Math.min(parsed.data.quantity, resource.capacity);
    db.update(worldResources).set({ quantity, updatedAt: new Date() })
      .where(eq(worldResources.id, resource.id)).run();
    return Response.json({ resourceId: resource.resourceId, quantity }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ error: "The test resource fixture could not be prepared." }, { status: 500 });
  }
}
