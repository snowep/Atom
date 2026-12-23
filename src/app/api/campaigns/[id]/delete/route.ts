import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/../auth";
import { getCloudDatabase } from "@/lib/cloud-db";
import { campaignActions, campaignInvites, campaignMembers, campaigns } from "@/lib/cloud-db/schema";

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
      // Lock and authorize against the same campaign row before removing children.
      const [campaign] = await tx.select({ id: campaigns.id }).from(campaigns).where(eq(campaigns.id, id)).for("update").limit(1);
      if (!campaign) return { ok: false as const, status: 404, error: "Campaign not found." };

      const [owner] = await tx
        .select({ role: campaignMembers.role })
        .from(campaignMembers)
        .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, session.user.id)))
        .limit(1);
      if (owner?.role !== "owner") return { ok: false as const, status: 403, error: "Only the campaign owner can delete this campaign." };

      await tx.delete(campaignActions).where(eq(campaignActions.campaignId, id));
      await tx.delete(campaignInvites).where(eq(campaignInvites.campaignId, id));
      await tx.delete(campaignMembers).where(eq(campaignMembers.campaignId, id));
      await tx.delete(campaigns).where(eq(campaigns.id, id));
      return { ok: true as const };
    });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[campaigns/delete] Request failed:", error);
    return NextResponse.json({ error: "Campaign could not be deleted." }, { status: 503 });
  }
}
