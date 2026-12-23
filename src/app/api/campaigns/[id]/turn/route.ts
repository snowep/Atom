import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { auth } from "@/../auth";
import { getCloudDatabase } from "@/lib/cloud-db";
import { campaignMembers, campaigns } from "@/lib/cloud-db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  if (!process.env.AUTH_DRIZZLE_URL) return NextResponse.json({ error: "Cloud service is not configured." }, { status: 503 });
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const { id } = await params;
    const body = await request.json() as { userId?: string };
    if (!body.userId) return NextResponse.json({ error: "A target party member is required." }, { status: 400 });
    const { db } = getCloudDatabase();
    const result = await db.transaction(async (tx) => {
      // Serialize turn changes with all other campaign state mutations.
      const [campaign] = await tx.select().from(campaigns).where(eq(campaigns.id, id)).for("update").limit(1);
      if (!campaign) return { ok: false as const, status: 404, error: "Campaign not found." };

      const [owner] = await tx
        .select({ role: campaignMembers.role })
        .from(campaignMembers)
        .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, session.user.id)))
        .limit(1);
      if (owner?.role !== "owner") return { ok: false as const, status: 403, error: "Only the campaign owner can assign turns." };

      const [target] = await tx
        .select({ role: campaignMembers.role })
        .from(campaignMembers)
        .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, body.userId!)))
        .limit(1);
      if (!target || target.role === "spectator") return { ok: false as const, status: 404, error: "Turn owner must be an active party member." };

      const [updated] = await tx
        .update(campaigns)
        .set({ currentTurnUserId: body.userId!, stateVersion: sql`${campaigns.stateVersion} + 1`, updatedAt: new Date() })
        .where(eq(campaigns.id, id))
        .returning({ stateVersion: campaigns.stateVersion });
      if (!updated) return { ok: false as const, status: 404, error: "Campaign not found." };
      return { ok: true as const, currentTurnUserId: body.userId!, stateVersion: updated.stateVersion };
    });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result);
  } catch (error) {
    console.error("[campaigns/turn] Request failed:", error);
    return NextResponse.json({ error: "Turn ownership could not be changed." }, { status: 503 });
  }
}
