import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  downloadAndLaunchLatestUpdate,
  saveVerifiedInstaller,
  UpdateInstallError,
  validateWindowsAuthenticodeState,
} from "../../src/server/updates/install";
import type { BuildInfo } from "../../src/lib/build-info";

const installed: BuildInfo = {
  version: "v0.2.1.0",
  branch: "main",
  commit: "1111111111111111111111111111111111111111",
  builtAt: null,
};
const latestCommit = "3333333333333333333333333333333333333333";
const releaseCommit = "2222222222222222222222222222222222222222";
const version = "v0.3.0.1";
const fileName = "Atom-Setup-v0.3.0.1.exe";
const installer = Buffer.from("MZ-ATOM-WINDOWS-INSTALLER-BYTES");
const sha256 = createHash("sha256").update(installer).digest("hex");
const downloadUrl = "https://raw.githubusercontent.com/snowep/Atom/installer-downloads/" + fileName + "?source=" + releaseCommit;
const buildUrl = "https://github.com/snowep/Atom/actions/runs/123456789";

function jsonResponse(value: unknown): Response {
  return new Response(JSON.stringify(value), { status: 200, headers: { "Content-Type": "application/json" } });
}
function updateResponses(digest = sha256, sizeInBytes = installer.length): Response[] {
  return [
    jsonResponse({ sha: latestCommit }),
    jsonResponse({
      version,
      sourceCommit: releaseCommit,
      fileName,
      sha256: digest,
      sizeInBytes,
    }),
    jsonResponse({ workflow_runs: [{
      id: 123456789, head_sha: releaseCommit, event: "push", head_branch: "main", status: "completed",
      conclusion: "success", html_url: buildUrl,
    }] }),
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

  it("downloads, verifies, saves to Downloads and launches the interactive installer", async () => {
    const fetcher = vi.fn<typeof fetch>();
    for (const response of updateResponses()) fetcher.mockResolvedValueOnce(response);
    const downloadPath = "C:\\Users\\Test\\Downloads\\Atom\\Atom-Setup-v0.3.0.1.exe";
    const saveInstaller = vi.fn(async () => downloadPath);
    const launchInstaller = vi.fn(async () => undefined);
    const verifyAuthenticode = vi.fn(async (installerPath: string, expectedThumbprint?: string | null) => {
      expect(await readFile(installerPath)).toEqual(installer);
      expect(expectedThumbprint).toBe("A".repeat(40));
    });
    const pinnedInstalled = { ...installed, signingCertificateThumbprint: "A".repeat(40) };

    const result = await downloadAndLaunchLatestUpdate({
      fetcher, installed: pinnedInstalled, platform: "win32", saveInstaller, launchInstaller, verifyAuthenticode,
    });

    expect(result).toMatchObject({
      version,
      fileName,
      sha256,
      sizeInBytes: installer.length,
      downloadPath,
    });
    expect(result.message).toContain(downloadPath);
    expect(saveInstaller).toHaveBeenCalledWith(installer, fileName);
    expect(launchInstaller).toHaveBeenCalledWith(downloadPath);
    expect(verifyAuthenticode).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledTimes(4);
    expect(String(fetcher.mock.calls[3]?.[0])).toBe(downloadUrl);
  });


  it("rejects an installer with an invalid or unexpected Authenticode signer before saving", async () => {
    const fetcher = vi.fn<typeof fetch>();
    for (const response of updateResponses()) fetcher.mockResolvedValueOnce(response);
    const saveInstaller = vi.fn(async () => "unused.exe");
    const launchInstaller = vi.fn(async () => undefined);
    const verifyAuthenticode = vi.fn(async () => {
      throw new Error("The certificate is not trusted.");
    });

    await expect(downloadAndLaunchLatestUpdate({
      fetcher, installed: { ...installed, signingCertificateThumbprint: "B".repeat(40) },
      platform: "win32", saveInstaller, launchInstaller, verifyAuthenticode,
    })).rejects.toThrow("The certificate is not trusted");
    expect(verifyAuthenticode).toHaveBeenCalledTimes(1);
    expect(saveInstaller).not.toHaveBeenCalled();
    expect(launchInstaller).not.toHaveBeenCalled();
  });

  it("allows a genuinely unsigned installer when the SHA-256 manifest has already matched", () => {
    expect(() => validateWindowsAuthenticodeState("NotSigned", null)).not.toThrow();
    expect(() => validateWindowsAuthenticodeState("NotSigned", null, "A".repeat(40))).not.toThrow();
  });

  it("continues rejecting invalid signatures and unexpected signed publishers", () => {
    expect(() => validateWindowsAuthenticodeState("HashMismatch", null))
      .toThrow("invalid Authenticode signature");
    expect(() => validateWindowsAuthenticodeState("NotTrusted", "B".repeat(40)))
      .toThrow("invalid Authenticode signature");
    expect(() => validateWindowsAuthenticodeState("Valid", "B".repeat(40), "A".repeat(40)))
      .toThrow("does not match the Atom-pinned certificate");
  });

  it("downloads and launches an unsigned installer after SHA-256 verification", async () => {
    const fetcher = vi.fn<typeof fetch>();
    for (const response of updateResponses()) fetcher.mockResolvedValueOnce(response);
    const saveInstaller = vi.fn(async () => "C:\\Users\\Test\\Downloads\\Atom\\Atom-Setup-v0.3.0.1.exe");
    const launchInstaller = vi.fn(async () => undefined);
    const verifyAuthenticode = vi.fn(async (_path: string, expectedThumbprint?: string | null) => {
      expect(expectedThumbprint).toBeUndefined();
      validateWindowsAuthenticodeState("NotSigned", null, expectedThumbprint);
    });

    const result = await downloadAndLaunchLatestUpdate({
      fetcher, installed, platform: "win32", saveInstaller, launchInstaller, verifyAuthenticode,
    });

    expect(result.message).toContain("SHA-256 verified installer");
    expect(result.message).not.toContain("Authenticode verified");
    expect(saveInstaller).toHaveBeenCalledWith(installer, fileName);
    expect(launchInstaller).toHaveBeenCalledOnce();
  });

  it("saves the verified EXE atomically into a persistent Downloads directory", async () => {
    const directory = await mkdtemp(join(tmpdir(), "atom-updater-download-test-"));
    try {
      const savedPath = await saveVerifiedInstaller(installer, fileName, directory);
      expect(savedPath).toBe(join(directory, fileName));
      expect(await readFile(savedPath)).toEqual(installer);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("replaces an older installer without leaving a partial file", async () => {
    const directory = await mkdtemp(join(tmpdir(), "atom-updater-replace-test-"));
    try {
      const target = join(directory, fileName);
      const previous = Buffer.from("MZ-OLDER-VERIFIED-INSTALLER");
      await (await import("node:fs/promises")).writeFile(target, previous);
      const savedPath = await saveVerifiedInstaller(installer, fileName, directory);
      expect(savedPath).toBe(target);
      expect(await readFile(target)).toEqual(installer);
      await expect((await import("node:fs/promises")).readdir(directory)).resolves.toEqual([fileName]);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("rejects invalid installer filenames before writing to Downloads", async () => {
    await expect(saveVerifiedInstaller(installer, "../unsafe.exe", tmpdir()))
      .rejects.toMatchObject({ statusCode: 502 });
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
    responses[3] = new Response(installer, {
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
    responses[3] = new Response(notExecutable, {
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
    expect(fetcher).toHaveBeenCalledTimes(4);
  });

  it("returns the exact updater failure reason when no validated installer is available", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ sha: latestCommit }))
      .mockResolvedValueOnce(jsonResponse({
        version, sourceCommit: releaseCommit, fileName, sha256, sizeInBytes: installer.length,
      }))
      .mockResolvedValueOnce(jsonResponse({ workflow_runs: [] }));
    await expect(downloadAndLaunchLatestUpdate({ fetcher, installed, platform: "win32" }))
      .rejects.toThrow("no completed successful main-branch CI run");
  });

  it("maps install errors to stable HTTP status codes", () => {
    const error = new UpdateInstallError("integrity failed", 502);
    expect(error.statusCode).toBe(502);
    expect(error.name).toBe("UpdateInstallError");
  });
});
