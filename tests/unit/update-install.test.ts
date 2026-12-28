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
const fileName = "Atom-Setup-v0.3.0.0.exe";
const installer = Buffer.from("MZ-ATOM-WINDOWS-INSTALLER-BYTES");
const sha256 = createHash("sha256").update(installer).digest("hex");
const downloadUrl = "https://raw.githubusercontent.com/snowep/Atom/installer-downloads/" + fileName + "?source=" + latestCommit;
const buildUrl = "https://github.com/snowep/Atom/actions/runs/123456789";

function jsonResponse(value: unknown): Response {
  return new Response(JSON.stringify(value), { status: 200, headers: { "Content-Type": "application/json" } });
}
function updateResponses(digest = sha256, sizeInBytes = installer.length): Response[] {
  return [
    jsonResponse({ sha: latestCommit }),
    jsonResponse({ workflow_runs: [{
      id: 123456789, head_sha: latestCommit, event: "push", status: "completed",
      conclusion: "success", html_url: buildUrl,
    }] }),
    jsonResponse({
      encoding: "base64",
      content: Buffer.from(JSON.stringify({ version: "0.3.0.0" })).toString("base64"),
    }),
    jsonResponse({
      version, sourceCommit: latestCommit, fileName, sha256: digest, sizeInBytes,
    }),
    new Response(installer, { status: 200, headers: { "Content-Length": String(installer.length) } }),
  ];
}

describe("direct installer update", () => {
  it("rejects install attempts outside the packaged Windows client", async () => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(downloadAndLaunchLatestUpdate({ fetcher, installed, platform: "linux" }))
      .rejects.toMatchObject({ statusCode: 501 });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("downloads the public EXE, verifies it, saves it, and launches the interactive installer", async () => {
    const fetcher = vi.fn<typeof fetch>();
    for (const response of updateResponses()) fetcher.mockResolvedValueOnce(response);
    const saveInstaller = vi.fn(async () => "C:\\Temp\\Atom-Setup-v0.3.0.0.exe");
    const launchInstaller = vi.fn(async () => undefined);

    const result = await downloadAndLaunchLatestUpdate({
      fetcher, installed, platform: "win32", saveInstaller, launchInstaller,
    });

    expect(result).toMatchObject({ version, fileName, sha256, sizeInBytes: installer.length });
    expect(saveInstaller).toHaveBeenCalledWith(installer, fileName);
    expect(launchInstaller).toHaveBeenCalledWith("C:\\Temp\\Atom-Setup-v0.3.0.0.exe");
    expect(fetcher).toHaveBeenCalledTimes(5);
    expect(String(fetcher.mock.calls[4]?.[0])).toBe(downloadUrl);
  });

  it("rejects a tampered installer before saving or launching it", async () => {
    const fetcher = vi.fn<typeof fetch>();
    for (const response of updateResponses("f".repeat(64))) fetcher.mockResolvedValueOnce(response);
    const saveInstaller = vi.fn(async () => "unused.exe");
    const launchInstaller = vi.fn(async () => undefined);
    await expect(downloadAndLaunchLatestUpdate({
      fetcher, installed, platform: "win32", saveInstaller, launchInstaller,
    })).rejects.toThrow("integrity verification failed");
    expect(saveInstaller).not.toHaveBeenCalled();
    expect(launchInstaller).not.toHaveBeenCalled();
  });

  it("rejects a response with a mismatched content length", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const responses = updateResponses();
    responses[4] = new Response(installer, {
      status: 200, headers: { "Content-Length": String(installer.length + 1) },
    });
    for (const response of responses) fetcher.mockResolvedValueOnce(response);
    await expect(downloadAndLaunchLatestUpdate({
      fetcher, installed, platform: "win32",
      saveInstaller: vi.fn(async () => "unused.exe"),
      launchInstaller: vi.fn(async () => undefined),
    })).rejects.toThrow("response size does not match");
  });

  it("rejects an invalid executable header before writing the file", async () => {
    const notExecutable = Buffer.from("PK-not-an-exe");
    const fetcher = vi.fn<typeof fetch>();
    const responses = updateResponses(createHash("sha256").update(notExecutable).digest("hex"), notExecutable.length);
    responses[4] = new Response(notExecutable, {
      status: 200, headers: { "Content-Length": String(notExecutable.length) },
    });
    for (const response of responses) fetcher.mockResolvedValueOnce(response);
    const saveInstaller = vi.fn(async () => "unused.exe");
    await expect(downloadAndLaunchLatestUpdate({
      fetcher, installed, platform: "win32", saveInstaller,
      launchInstaller: vi.fn(async () => undefined),
    })).rejects.toThrow("not a valid Windows executable");
    expect(saveInstaller).not.toHaveBeenCalled();
  });

  it("rejects installer bytes whose response length differs from the manifest", async () => {
    const fetcher = vi.fn<typeof fetch>();
    for (const response of updateResponses(sha256, installer.length + 1)) {
      fetcher.mockResolvedValueOnce(response);
    }
    await expect(downloadAndLaunchLatestUpdate({
      fetcher, installed, platform: "win32",
      saveInstaller: vi.fn(async () => "unused.exe"),
      launchInstaller: vi.fn(async () => undefined),
    })).rejects.toThrow("response size does not match");
    expect(fetcher).toHaveBeenCalledTimes(5);
  });

  it("maps install errors to stable HTTP status codes", () => {
    const error = new UpdateInstallError("integrity failed", 502);
    expect(error.statusCode).toBe(502);
    expect(error.name).toBe("UpdateInstallError");
  });
});
