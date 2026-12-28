import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { extractWindowsInstaller } from "../src/server/updates/install";

async function main(): Promise<void> {
  const version = "v0.2.1.0";
  const sourceRoot = mkdtempSync(join(tmpdir(), "atom-update-extract-test-"));
  const sourceDirectory = join(sourceRoot, "source");
  const zipPath = join(sourceRoot, "installer-test.zip");
  const installerName = "Atom-Setup-" + version + ".exe";
  const expectedContent = Buffer.from("Atom installer extraction smoke test.");
  mkdirSync(sourceDirectory, { recursive: true });
  writeFileSync(join(sourceDirectory, installerName), expectedContent);

  try {
    const command = [
      "$ErrorActionPreference = 'Stop'",
      "Compress-Archive -LiteralPath (Join-Path $env:ATOM_TEST_SOURCE $env:ATOM_TEST_FILE) -DestinationPath $env:ATOM_TEST_ZIP -Force",
    ].join("; ");
    execFileSync("powershell.exe", [
      "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", command,
    ], {
      windowsHide: true,
      env: {
        ...process.env,
        ATOM_TEST_SOURCE: sourceDirectory,
        ATOM_TEST_FILE: installerName,
        ATOM_TEST_ZIP: zipPath,
      },
    });

    const extractedPath = await extractWindowsInstaller(readFileSync(zipPath), version);
    assert.deepEqual(readFileSync(extractedPath), expectedContent);
    rmSync(dirname(dirname(extractedPath)), { recursive: true, force: true });
    process.stdout.write("Verified Atom updater ZIP extraction and expected installer path.\n");
  } finally {
    rmSync(sourceRoot, { recursive: true, force: true });
  }
}

main().catch((error: unknown) => {
  process.stderr.write(String(error) + "\n");
  process.exitCode = 1;
});
