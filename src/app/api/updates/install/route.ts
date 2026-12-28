import { NextResponse } from "next/server";
import { downloadAndLaunchLatestUpdate, UpdateInstallError } from "@/server/updates/install";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isTrustedLoopbackRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const requestUrl = new URL(request.url);
    const originUrl = new URL(origin);
    const allowedHosts = new Set(["127.0.0.1", "localhost", "::1"]);
    return originUrl.origin === requestUrl.origin &&
      allowedHosts.has(originUrl.hostname.toLowerCase()) &&
      allowedHosts.has(requestUrl.hostname.toLowerCase());
  } catch {
    return false;
  }
}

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
    return NextResponse.json(
      { error: "Atom could not download or start the update installer." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
