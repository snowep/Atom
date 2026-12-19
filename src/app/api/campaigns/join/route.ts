import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { auth } from "@/../auth";
import { getCloudDatabase } from "@/lib/cloud-db";
import { cloudCharacters, campaignInvites, campaignMembers, campaigns } from "@/lib/cloud-db/schema";
import { mergeCampaignSave } from "@/lib/campaigns/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    return `{${Object.keys(object).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(object[key])}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

function checksum(value: unknown): string {
  return createHash("sha256").update(stableStringify(value)).digest("hex");
}

export async function POST(request: Request) {
  if (!process.env.AUTH_DRIZZLE_URL) return NextResponse.json({ error: "Cloud service is not configured." }, { status: 503 });
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const body = await request.json() as { code?: string; characterId?: string };
    if (!body.code || !body.characterId) return NextResponse.json({ error: "Invitation code and cloud character are required." }, { status: 400 });
    const { db } = getCloudDatabase();
    const result = await db.transaction(async (tx) => {
      const [invite] = await tx.select().from(campaignInvites).where(eq(campaignInvites.code, body.code!)).for("update").limit(1);
      if (!invite || invite.usesRemaining < 1 || invite.expiresAt.getTime() <= Date.now()) {
        return { ok: false as const, status: 404, error: "Invitation is invalid, expired, or exhausted." };
      }
      const [campaign] = await tx.select().from(campaigns).where(eq(campaigns.id, invite.campaignId)).for("update").limit(1);
      if (!campaign) return { ok: false as const, status: 404, error: "Campaign not found." };
      const [existing] = await tx
        .select({ userId: campaignMembers.userId })
        .from(campaignMembers)
        .where(and(eq(campaignMembers.campaignId, campaign.id), eq(campaignMembers.userId, session.user.id)))
        .limit(1);
      if (existing) return { ok: false as const, status: 409, error: "You are already a member of this campaign." };
      const [character] = await tx
        .select()
        .from(cloudCharacters)
        .where(and(eq(cloudCharacters.id, body.characterId!), eq(cloudCharacters.userId, session.user.id)))
        .limit(1);
      if (!character) return { ok: false as const, status: 404, error: "Cloud character not found." };
      if (checksum(character.payload) !== character.checksum) {
        return { ok: false as const, status: 500, error: "Cloud character integrity check failed." };
      }
      const joinedSave = mergeCampaignSave(character.payload, campaign.state);
      const [savedCharacter] = await tx
        .update(cloudCharacters)
        .set({
          payload: joinedSave,
          checksum: checksum(joinedSave),
          revision: sql`${cloudCharacters.revision} + 1`,
          updatedAt: new Date(),
        })
        .where(and(eq(cloudCharacters.id, character.id), eq(cloudCharacters.userId, session.user.id), eq(cloudCharacters.revision, character.revision)))
        .returning({ id: cloudCharacters.id });
      if (!savedCharacter) return { ok: false as const, status: 409, error: "Character save changed while joining. Retry with the latest revision." };
      const [order] = await tx
        .select({ maxOrder: sql<number>`coalesce(max(${campaignMembers.turnOrder}), 0)` })
        .from(campaignMembers)
        .where(eq(campaignMembers.campaignId, campaign.id));
      const turnOrder = (order?.maxOrder ?? 0) + 1;
      await tx.insert(campaignMembers).values({
        campaignId: campaign.id,
        userId: session.user.id,
        characterId: character.id,
        role: invite.role,
        turnOrder,
        lastSeenAt: new Date(),
      });
      await tx.update(campaignInvites)
        .set({ usesRemaining: sql`${campaignInvites.usesRemaining} - 1` })
        .where(and(eq(campaignInvites.code, invite.code), gt(campaignInvites.usesRemaining, 0)));
      const [updatedCampaign] = await tx
        .update(campaigns)
        .set({ stateVersion: sql`${campaigns.stateVersion} + 1`, updatedAt: new Date() })
        .where(eq(campaigns.id, campaign.id))
        .returning({ stateVersion: campaigns.stateVersion });
      if (!updatedCampaign) return { ok: false as const, status: 500, error: "Campaign version could not be advanced." };
      return { ok: true as const, campaignId: campaign.id, role: invite.role, stateVersion: updatedCampaign.stateVersion };
    });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Campaign invitation could not be redeemed." }, { status: 503 });
  }
}
