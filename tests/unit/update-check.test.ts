import { describe, expect, it, vi } from "vitest";
import { checkForUpdates } from "../../src/server/updates/check";
import type { BuildInfo } from "../../src/lib/build-info";

const installed: BuildInfo = {
  version: "v0.2.0.0",
  branch: "main",
  commit: "1111111111111111111111111111111111111111",
  builtAt: null,
};
const latestCommit = "2222222222222222222222222222222222222222";
const version = "v0.3.0.0";
const buildUrl = "https://github.com/snowep/Atom/actions/runs/123456789";
const digest = "a".repeat(64);
const fileName = "Atom-Setup-v0.3.0.0.exe";

function jsonResponse(value: unknown): Response {
  return new Response(JSON.stringify(value), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
function versionResponse(value: string): Response {
  return jsonResponse({
    encoding: "base64",
    content: Buffer.from(JSON.stringify({ version: value })).toString("base64"),
  });
}
function successfulRunResponse(): Response {
  return jsonResponse({ workflow_runs: [{
    id: 123456789,
    head_sha: latestCommit,
    event: "push",
    status: "completed",
    conclusion: "success",
    html_url: buildUrl,
  }] });
}
function installerManifest(overrides: Record<string, unknown> = {}) {
  return {
    version,
    sourceCommit: latestCommit,
    fileName,
    sha256: digest,
    sizeInBytes: 51_000_000,
    ...overrides,
  };
}
function availableResponses(manifest = installerManifest()): Response[] {
  return [
    jsonResponse({ sha: latestCommit }),
    successfulRunResponse(),
    versionResponse("0.3.0.0"),
    jsonResponse(manifest),
  ];
}

describe("verified update discovery", () => {
  it("does not contact GitHub for an unstamped development build", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await checkForUpdates(fetcher, {
      ...installed, branch: "feat/client-installer-updater", commit: "development",
    });
    expect(result.state).toBe("not-applicable");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("allows an installed feature-branch build with a real source SHA to check main", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ sha: installed.commit }));
    const result = await checkForUpdates(fetcher, { ...installed, branch: "chore/m0-foundation" });
    expect(result.state).toBe("current");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("reports current when main matches the installed commit", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ sha: installed.commit }));
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("current");
    expect(result.latestCommit).toBe(installed.commit);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("offers only the public installer whose manifest matches the exact successful main build", async () => {
    const fetcher = vi.fn<typeof fetch>();
    for (const response of availableResponses()) fetcher.mockResolvedValueOnce(response);
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("available");
    expect(result.availableVersion).toBe(version);
    expect(result.latestCommit).toBe(latestCommit);
    expect(result.installer).toEqual({
      sourceCommit: latestCommit,
      sha256: digest,
      sizeInBytes: 51_000_000,
      fileName,
      downloadUrl: "https://raw.githubusercontent.com/snowep/Atom/installer-downloads/" + fileName + "?source=" + latestCommit,
    });
    expect(result.buildUrl).toBe(buildUrl);
    expect(fetcher).toHaveBeenCalledTimes(4);
    expect(String(fetcher.mock.calls[3]?.[0])).toContain("installer-manifest.json");
  });

  it.each([
    ["wrong source commit", { sourceCommit: "3".repeat(40) }],
    ["wrong version", { version: "v0.9.9.9" }],
    ["wrong file name", { fileName: "other.exe" }],
    ["malformed digest", { sha256: "sha256:bad" }],
    ["zero size", { sizeInBytes: 0 }],
    ["oversized installer", { sizeInBytes: 100_000_001 }],
  ])("does not offer a manifest with %s", async (_label, overrides) => {
    const fetcher = vi.fn<typeof fetch>();
    for (const response of availableResponses(installerManifest(overrides))) fetcher.mockResolvedValueOnce(response);
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("source-ahead");
    expect(result.installer).toBeUndefined();
  });

  it("does not offer an installer when the public manifest is missing", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const responses = availableResponses();
    responses[3] = new Response("not found", { status: 404 });
    for (const response of responses) fetcher.mockResolvedValueOnce(response);
    expect((await checkForUpdates(fetcher, installed)).state).toBe("source-ahead");
  });

  it("does not offer an update while the exact main CI run is pending", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ sha: latestCommit }))
      .mockResolvedValueOnce(jsonResponse({ workflow_runs: [{
        id: 123456789, head_sha: latestCommit, event: "push", status: "in_progress",
        conclusion: null, html_url: buildUrl,
      }] }))
      .mockResolvedValueOnce(versionResponse("0.3.0.0"));
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("source-ahead");
    expect(result.installer).toBeUndefined();
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it("does not offer an update after a failed main CI run", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ sha: latestCommit }))
      .mockResolvedValueOnce(jsonResponse({ workflow_runs: [{
        id: 123456789, head_sha: latestCommit, event: "push", status: "completed",
        conclusion: "failure", html_url: buildUrl,
      }] }))
      .mockResolvedValueOnce(versionResponse("0.3.0.0"));
    expect((await checkForUpdates(fetcher, installed)).state).toBe("source-ahead");
  });

  it("keeps gameplay available when GitHub is unreachable", async () => {
    const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new Error("offline"));
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("unavailable");
    expect(result.message).toContain("Gameplay remains available");
  });

  it("does not accept malformed GitHub commit metadata", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ sha: "not-a-commit" }));
    expect((await checkForUpdates(fetcher, installed)).state).toBe("unavailable");
  });
});
