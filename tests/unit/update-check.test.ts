import { describe, expect, it, vi } from "vitest";
import { checkForUpdates } from "../../src/server/updates/check";
import type { BuildInfo } from "../../src/lib/build-info";

const installed: BuildInfo = {
  version: "v0.2.1.0",
  branch: "main",
  commit: "1111111111111111111111111111111111111111",
  builtAt: null,
};
const releaseCommit = "2222222222222222222222222222222222222222";
const newerMainCommit = "3333333333333333333333333333333333333333";
const version = "v0.3.0.1";
const buildUrl = "https://github.com/snowep/Atom/actions/runs/123456789";
const digest = "a".repeat(64);
const fileName = "Atom-Setup-v0.3.0.1.exe";

function jsonResponse(value: unknown, status = 200, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}
function mainResponse(sha = newerMainCommit): Response {
  return jsonResponse({ sha });
}
function successfulRunResponse(sourceCommit = releaseCommit): Response {
  return jsonResponse({ workflow_runs: [{
    id: 123456789,
    head_sha: sourceCommit,
    event: "push",
    head_branch: "main",
    status: "completed",
    conclusion: "success",
    html_url: buildUrl,
  }] });
}
function installerManifest(overrides: Record<string, unknown> = {}) {
  return {
    version,
    sourceCommit: releaseCommit,
    fileName,
    sha256: digest,
    sizeInBytes: 51_000_000,
    ...overrides,
  };
}
function availableResponses(manifest = installerManifest()): Response[] {
  return [mainResponse(), jsonResponse(manifest), successfulRunResponse()];
}

describe("verified update discovery", () => {
  it("does not contact GitHub for an unstamped development build", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await checkForUpdates(fetcher, {
      ...installed, branch: "feat/client-installer-updater", commit: "development",
    });
    expect(result.state).toBe("not-applicable");
    expect(result.message).toContain("valid source commit");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("does not hide a published installer when main has advanced past its source commit", async () => {
    const fetcher = vi.fn<typeof fetch>();
    for (const response of availableResponses()) fetcher.mockResolvedValueOnce(response);
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("available");
    expect(result.availableVersion).toBe(version);
    expect(result.latestCommit).toBe(newerMainCommit);
    expect(result.installer).toEqual({
      sourceCommit: releaseCommit,
      sha256: digest,
      sizeInBytes: 51_000_000,
      fileName,
      downloadUrl: "https://raw.githubusercontent.com/snowep/Atom/installer-downloads/" + fileName + "?source=" + releaseCommit,
    });
    expect(result.buildUrl).toBe(buildUrl);
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(String(fetcher.mock.calls[2]?.[0])).toContain("head_sha=" + releaseCommit);
  });

  it("uses the manifest version as the release baseline rather than the latest main commit", async () => {
    const sameVersionManifest = installerManifest({
      version: installed.version,
      sourceCommit: releaseCommit,
      fileName: "Atom-Setup-" + installed.version + ".exe",
    });
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(mainResponse())
      .mockResolvedValueOnce(jsonResponse(sameVersionManifest));
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("current");
    expect(result.message).toContain(installed.version);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("does not offer an update without a successful CI run for the manifest source commit", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(mainResponse())
      .mockResolvedValueOnce(jsonResponse(installerManifest()))
      .mockResolvedValueOnce(jsonResponse({ workflow_runs: [{
        id: 123456789, head_sha: releaseCommit, event: "push", head_branch: "main", status: "in_progress",
        conclusion: null, html_url: buildUrl,
      }] }));
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("source-ahead");
    expect(result.installer).toBeUndefined();
    expect(result.message).toContain("no completed successful");
  });

  it.each([
    ["invalid source commit", { sourceCommit: "not-a-sha" }],
    ["invalid version", { version: "latest", fileName: "Atom-Setup-latest.exe" }],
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
    expect(result.message).toContain("manifest is invalid");
  });

  it("reports a missing published installer manifest while leaving gameplay available", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(mainResponse())
      .mockResolvedValueOnce(new Response("not found", { status: 404 }));
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("source-ahead");
    expect(result.message).toContain("does not exist yet");
    expect(result.message).toContain("Gameplay remains available");
  });

  it("reports CI API rate limiting instead of offering an unverified installer", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(mainResponse())
      .mockResolvedValueOnce(jsonResponse(installerManifest()))
      .mockResolvedValueOnce(new Response("rate limited", {
        status: 403,
        headers: { "x-ratelimit-remaining": "0" },
      }));
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("source-ahead");
    expect(result.message).toContain("rate limit");
  });

  it("keeps gameplay available when GitHub is unreachable", async () => {
    const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new Error("offline"));
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("unavailable");
    expect(result.message).toContain("offline");
    expect(result.message).toContain("Gameplay remains available");
  });

  it("can still discover an already-published release when the main-branch lookup is unavailable", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("rate limited", { status: 403 }))
      .mockResolvedValueOnce(jsonResponse(installerManifest()))
      .mockResolvedValueOnce(successfulRunResponse());
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("available");
    expect(result.installer?.sourceCommit).toBe(releaseCommit);
    expect(result.latestCommit).toBeUndefined();
  });
});
