import { NextResponse } from "next/server";
import { downloadAndLaunchLatestUpdate, UpdateInstallError } from "@/server/updates/install";
import { isTrustedLoopbackRequest } from "@/server/updates/request-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isTrustedLoopbackRequest(request)) {
    return NextResponse.json(
      { error: "Installer updates can only be started by Atom on the local machine." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const result = await downloadAndLaunchLatestUpdate();
    return NextResponse.json(result, { status: 202, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof UpdateInstallError) {
      return NextResponse.json({ error: error.message }, {
        status: error.statusCode,
        headers: { "Cache-Control": "no-store" },
      });
    }
    console.error("[Atom updater] Installer update failed.", error);
    return NextResponse.json(
      { error: "Atom could not download, save, or start the verified update installer. Check the local Atom logs." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
