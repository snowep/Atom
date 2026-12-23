import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { auth } from "@/../auth";
import { getCloudDatabase } from "@/lib/cloud-db";
import { campaignMembers, campaigns } from "@/lib/cloud-db/schema";
import { nextTurnUserId } from "@/lib/campaigns/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: RouteContext) {
  if (!process.env.AUTH_DRIZZLE_URL) return NextResponse.json({ error: "Cloud service is not configured." }, { status: 503 });
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const { id } = await params;
    const { db } = getCloudDatabase();
    const result = await db.transaction(async (tx) => {
      const [campaign] = await tx.select().from(campaigns).where(eq(campaigns.id, id)).for("update").limit(1);
      if (!campaign) return { ok: false as const, status: 404, error: "Campaign not found." };
      const [membership] = await tx
        .select()
        .from(campaignMembers)
        .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, session.user.id)))
        .limit(1);
      if (!membership) return { ok: false as const, status: 404, error: "Campaign membership not found." };
      if (membership.role === "owner") return { ok: false as const, status: 409, error: "The owner must transfer ownership or delete the campaign." };
      await tx.delete(campaignMembers).where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, session.user.id)));
      const remaining = await tx
        .select({ userId: campaignMembers.userId, role: campaignMembers.role, turnOrder: campaignMembers.turnOrder })
        .from(campaignMembers)
        .where(eq(campaignMembers.campaignId, id));
      const nextTurn = campaign.currentTurnUserId === session.user.id
        ? nextTurnUserId(remaining, session.user.id)
        : campaign.currentTurnUserId;
      const [updated] = await tx
        .update(campaigns)
        .set({
          currentTurnUserId: nextTurn,
          stateVersion: sql`${campaigns.stateVersion} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(campaigns.id, id))
        .returning({ stateVersion: campaigns.stateVersion });
      return { ok: true as const, stateVersion: updated?.stateVersion ?? campaign.stateVersion + 1, currentTurnUserId: nextTurn };
    });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result);
  } catch (error) {
    console.error("[campaigns/leave] Request failed:", error);
    return NextResponse.json({ error: "Could not leave the campaign." }, { status: 503 });
  }
}
