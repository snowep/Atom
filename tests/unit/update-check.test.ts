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
const buildUrl = "https://github.com/snowep/Atom/actions/runs/123456789";
const artifactDigest = "sha256:" + "a".repeat(64);

function jsonResponse(value: unknown): Response {
  return new Response(JSON.stringify(value), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

function versionResponse(version: string): Response {
  return jsonResponse({
    encoding: "base64",
    content: Buffer.from(JSON.stringify({ version })).toString("base64"),
  });
}

function successfulRunResponse(): Response {
  return jsonResponse({
    workflow_runs: [{
      id: 123456789,
      head_sha: latestCommit,
      event: "push",
      status: "completed",
      conclusion: "success",
      html_url: buildUrl,
    }],
  });
}

function artifactResponse(overrides: Record<string, unknown> = {}): Response {
  return jsonResponse({
    artifacts: [{
      id: 987654,
      name: "atom-windows-installer",
      expired: false,
      size_in_bytes: 51_000_000,
      digest: artifactDigest,
      ...overrides,
    }],
  });
}

describe("verified update discovery", () => {
  it("does not contact GitHub for an unstamped development build", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await checkForUpdates(fetcher, {
      ...installed,
      branch: "feat/client-installer-updater",
      commit: "development",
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

  it("offers direct update only when the exact main build passed and has a valid installer artifact digest", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ sha: latestCommit }))
      .mockResolvedValueOnce(successfulRunResponse())
      .mockResolvedValueOnce(versionResponse("0.3.0.0"))
      .mockResolvedValueOnce(artifactResponse());

    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("available");
    expect(result.availableVersion).toBe("v0.3.0.0");
    expect(result.latestCommit).toBe(latestCommit);
    expect(result.installer).toEqual({
      artifactId: 987654,
      workflowRunId: 123456789,
      sha256: "a".repeat(64),
      sizeInBytes: 51_000_000,
      fileName: "Atom-Setup-v0.3.0.0.exe",
    });
    expect(result.changelogUrl).toContain("/CHANGELOG.md");
    expect(result.buildUrl).toBe(buildUrl);
    expect(fetcher).toHaveBeenCalledTimes(4);
    expect(String(fetcher.mock.calls[3]?.[0])).toContain("/actions/runs/123456789/artifacts");
  });

  it("does not offer an expired artifact", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ sha: latestCommit }))
      .mockResolvedValueOnce(successfulRunResponse())
      .mockResolvedValueOnce(versionResponse("0.3.0.0"))
      .mockResolvedValueOnce(artifactResponse({ expired: true }));
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("source-ahead");
    expect(result.installer).toBeUndefined();
  });

  it("does not offer an artifact with a missing or malformed SHA-256 digest", async () => {
    for (const digest of [undefined, "md5:" + "a".repeat(32), "sha256:bad"]) {
      const fetcher = vi.fn<typeof fetch>()
        .mockResolvedValueOnce(jsonResponse({ sha: latestCommit }))
        .mockResolvedValueOnce(successfulRunResponse())
        .mockResolvedValueOnce(versionResponse("0.3.0.0"))
        .mockResolvedValueOnce(artifactResponse({ digest }));
      const result = await checkForUpdates(fetcher, installed);
      expect(result.state).toBe("source-ahead");
      expect(result.installer).toBeUndefined();
    }
  });

  it("does not call a newer source commit installable while its CI is pending", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ sha: latestCommit }))
      .mockResolvedValueOnce(jsonResponse({
        workflow_runs: [{
          id: 123456789,
          head_sha: latestCommit,
          event: "push",
          status: "in_progress",
          conclusion: null,
          html_url: buildUrl,
        }],
      }))
      .mockResolvedValueOnce(versionResponse("0.3.0.0"));
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("source-ahead");
    expect(result.installer).toBeUndefined();
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it("does not call a failed main CI run installable", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ sha: latestCommit }))
      .mockResolvedValueOnce(jsonResponse({
        workflow_runs: [{
          id: 123456789,
          head_sha: latestCommit,
          event: "push",
          status: "completed",
          conclusion: "failure",
          html_url: buildUrl,
        }],
      }))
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
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("unavailable");
  });
});
