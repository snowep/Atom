import { NextResponse } from "next/server";
import { and, eq, asc } from "drizzle-orm";
import { auth } from "@/../auth";
import { getCloudDatabase } from "@/lib/cloud-db";
import { campaignMembers, campaigns, cloudCharacters } from "@/lib/cloud-db/schema";
import { isMemberOnline, pickCampaignWorld } from "@/lib/campaigns/engine";
import { cosmeticCatalog, titleCatalog } from "@/jianghu/engine";
import type { Save } from "@/jianghu/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  if (!process.env.AUTH_DRIZZLE_URL) return NextResponse.json({ error: "Cloud service is not configured." }, { status: 503 });
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const { id } = await params;
    const { db } = getCloudDatabase();
    const [membership] = await db
      .select({ role: campaignMembers.role })
      .from(campaignMembers)
      .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, session.user.id)))
      .limit(1);
    if (!membership) return NextResponse.json({ error: "Campaign membership required." }, { status: 403 });

    const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, id)).limit(1);
    if (!campaign) return NextResponse.json({ error: "Campaign not found." }, { status: 404 });

    const rows = await db
      .select({
        userId: campaignMembers.userId,
        role: campaignMembers.role,
        turnOrder: campaignMembers.turnOrder,
        lastSeenAt: campaignMembers.lastSeenAt,
        characterId: cloudCharacters.id,
        characterName: cloudCharacters.name,
        characterSave: cloudCharacters.payload,
      })
      .from(campaignMembers)
      .innerJoin(cloudCharacters, eq(campaignMembers.characterId, cloudCharacters.id))
      .where(eq(campaignMembers.campaignId, id))
      .orderBy(asc(campaignMembers.turnOrder));

    const now = Date.now();
    return NextResponse.json({
      campaign: {
        id: campaign.id,
        name: campaign.name,
        scene: campaign.scene,
        stateVersion: campaign.stateVersion,
        currentTurnUserId: campaign.currentTurnUserId,
        world: pickCampaignWorld(campaign.state),
        updatedAt: campaign.updatedAt,
      },
      myRole: membership.role,
      members: rows.map((member) => {
        const character = member.characterSave as Save;
        const outfitId = character.equippedCosmetics?.outfit ?? "outfit-wanderer";
        const hairId = character.equippedCosmetics?.hairstyle ?? "hair-topknot";
        return {
        userId: member.userId,
        role: member.role,
        turnOrder: member.turnOrder,
        characterId: member.characterId,
        characterName: member.characterName,
        characterTitle: titleCatalog[character.titleId ?? "wanderer"]?.name ?? "Wandering Disciple",
        appearance: `${cosmeticCatalog[outfitId]?.name ?? "Road-Worn Traveler"} · ${cosmeticCatalog[hairId]?.name ?? "Bound Topknot"}`,
        online: isMemberOnline(member.lastSeenAt, now),
        lastSeenAt: member.lastSeenAt,
      }; }),
    });
  } catch {
    return NextResponse.json({ error: "Campaign could not be loaded." }, { status: 503 });
  }
}
