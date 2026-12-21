import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { isValidReleaseVersion } from "@/lib/release-notes";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

const stableVersionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export async function GET() {
  let version = "unknown";

  try {
    const packageJson = JSON.parse(
      await readFile(join(process.cwd(), "package.json"), "utf8"),
    ) as { version?: unknown };
    if (typeof packageJson.version === "string" && isValidReleaseVersion(packageJson.version)) {
      version = packageJson.version;
    }
  } catch {
    // Do not report a stale release number when package metadata is unavailable.
  }

  return NextResponse.json(
    { version },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    },
  );
}
