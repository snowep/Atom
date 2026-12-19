import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { execFile as execFileCallback } from "node:child_process";
import { promisify } from "node:util";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

const execFile = promisify(execFileCallback);

export async function GET() {
  let version = "0.1.0";
  let revision =
    process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ??
    process.env.GITHUB_SHA?.slice(0, 7) ??
    "local";

  try {
    const packageJson = JSON.parse(
      await readFile(join(process.cwd(), "package.json"), "utf8"),
    ) as { version?: string };
    version = packageJson.version ?? version;
  } catch {
    // Keep the safe fallback when package metadata is unavailable.
  }

  try {
    const { stdout } = await execFile("git", ["rev-parse", "--short", "HEAD"], {
      cwd: process.cwd(),
      windowsHide: true,
    });
    revision = stdout.trim();
  } catch {
    // Production deployments may not include the Git working tree.
  }

  return NextResponse.json(
    { version, revision },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    },
  );
}
