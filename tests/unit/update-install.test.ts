import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { downloadAndLaunchLatestUpdate, UpdateInstallError } from "../../src/server/updates/install";
import type { BuildInfo } from "../../src/lib/build-info";

const installed: BuildInfo = {
  version: "v0.2.0.0",
  branch: "main",
  commit: "1111111111111111111111111111111111111111",
  builtAt: null,
};
const latestCommit = "2222222222222222222222222222222222222222";
const version = "v0.3.0.0";
const installerZip = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x10, 0x20, 0x30, 0x40, 0x50]);
const sha256 = createHash("sha256").update(installerZip).digest("hex");
const buildUrl = "https://github.com/snowep/Atom/actions/runs/123456789";

function jsonResponse(value: unknown): Response {
  return new Response(JSON.stringify(value), { status: 200, headers: { "Content-Type": "application/json" } });
}

function updateResponses(digest = "sha256:" + sha256): Response[] {
  return [
    jsonResponse({ sha: latestCommit }),
    jsonResponse({
      workflow_runs: [{
        id: 123456789,
        head_sha: latestCommit,
        event: "push",
        status: "completed",
        conclusion: "success",
        html_url: buildUrl,
      }],
    }),
    jsonResponse({
      encoding: "base64",
      content: Buffer.from(JSON.stringify({ version: "0.3.0.0" })).toString("base64"),
    }),
    jsonResponse({
      artifacts: [{
        id: 987654,
        name: "atom-windows-installer",
        expired: false,
        size_in_bytes: installerZip.length,
        digest,
      }],
    }),
    new Response(installerZip, {
      status: 200,
      headers: { "Content-Length": String(installerZip.length) },
    }),
  ];
}

describe("direct installer update", () => {
  it("rejects install attempts outside the packaged Windows client", async () => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(downloadAndLaunchLatestUpdate({
      fetcher, installed, platform: "linux",
    })).rejects.toMatchObject({ statusCode: 501 });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("downloads, verifies, extracts and launches the exact successful main artifact", async () => {
    const fetcher = vi.fn<typeof fetch>();
    for (const response of updateResponses()) fetcher.mockResolvedValueOnce(response);
    const extractInstaller = vi.fn(async () => "C:\\Temp\\Atom-Setup-v0.3.0.0.exe");
    const launchInstaller = vi.fn(async () => undefined);

    const result = await downloadAndLaunchLatestUpdate({
      fetcher, installed, platform: "win32", extractInstaller, launchInstaller,
    });

    expect(result).toMatchObject({
      version,
      fileName: "Atom-Setup-v0.3.0.0.exe",
      sha256,
      sizeInBytes: installerZip.length,
    });
    expect(extractInstaller).toHaveBeenCalledWith(installerZip, version);
    expect(launchInstaller).toHaveBeenCalledWith("C:\\Temp\\Atom-Setup-v0.3.0.0.exe");
    expect(fetcher).toHaveBeenCalledTimes(5);
    expect(String(fetcher.mock.calls[4]?.[0])).toContain("/actions/artifacts/987654/zip");
  });

  it("rejects a tampered artifact before extraction or launch", async () => {
    const fetcher = vi.fn<typeof fetch>();
    for (const response of updateResponses("sha256:" + "f".repeat(64))) fetcher.mockResolvedValueOnce(response);
    const extractInstaller = vi.fn(async () => "unused.exe");
    const launchInstaller = vi.fn(async () => undefined);

    await expect(downloadAndLaunchLatestUpdate({
      fetcher, installed, platform: "win32", extractInstaller, launchInstaller,
    })).rejects.toThrow("integrity verification failed");
    expect(extractInstaller).not.toHaveBeenCalled();
    expect(launchInstaller).not.toHaveBeenCalled();
  });

  it("rejects an archive whose size differs from GitHub's metadata", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const responses = updateResponses();
    responses[3] = jsonResponse({
      artifacts: [{
        id: 987654,
        name: "atom-windows-installer",
        expired: false,
        size_in_bytes: installerZip.length + 1,
        digest: "sha256:" + sha256,
      }],
    });
    for (const response of responses) fetcher.mockResolvedValueOnce(response);

    await expect(downloadAndLaunchLatestUpdate({
      fetcher, installed, platform: "win32",
      extractInstaller: vi.fn(async () => "unused.exe"),
      launchInstaller: vi.fn(async () => undefined),
    })).rejects.toThrow("size does not match");
  });

  it("rejects a missing validated installer and never downloads an arbitrary artifact", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ sha: latestCommit }))
      .mockResolvedValueOnce(jsonResponse({ workflow_runs: [{
        id: 123456789,
        head_sha: latestCommit,
        event: "push",
        status: "completed",
        conclusion: "success",
        html_url: buildUrl,
      }] }))
      .mockResolvedValueOnce(jsonResponse({
        encoding: "base64",
        content: Buffer.from(JSON.stringify({ version: "0.3.0.0" })).toString("base64"),
      }))
      .mockResolvedValueOnce(jsonResponse({ artifacts: [] }));

    await expect(downloadAndLaunchLatestUpdate({
      fetcher, installed, platform: "win32",
      extractInstaller: vi.fn(async () => "unused.exe"),
      launchInstaller: vi.fn(async () => undefined),
    })).rejects.toMatchObject({ statusCode: 409 });
    expect(fetcher).toHaveBeenCalledTimes(4);
  });

  it("exposes typed install errors for API status mapping", () => {
    const error = new UpdateInstallError("integrity failed", 502);
    expect(error.statusCode).toBe(502);
    expect(error.name).toBe("UpdateInstallError");
  });
});
