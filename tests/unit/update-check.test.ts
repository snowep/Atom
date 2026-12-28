import { describe, expect, it, vi } from "vitest";
import { checkForUpdates } from "../../src/server/updates/check";
import type { BuildInfo } from "../../src/lib/build-info";

const installed: BuildInfo = {
  version: "v0.1.0.0",
  branch: "main",
  commit: "1111111111111111111111111111111111111111",
  builtAt: null,
};
const latestCommit = "2222222222222222222222222222222222222222";
const buildUrl = "https://github.com/snowep/Atom/actions/runs/123456789";

function versionResponse(version: string): Response {
  return new Response(JSON.stringify({
    encoding: "base64",
    content: Buffer.from(JSON.stringify({ version })).toString("base64"),
  }), { status: 200 });
}

describe("update notification policy", () => {
  it("does not contact GitHub for unstamped development builds", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await checkForUpdates(fetcher, { ...installed, branch: "feat/m1-character-rules-engine", commit: "development" });
    expect(result.state).toBe("not-applicable");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("allows an installed feature-branch build with a real source SHA to check main", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ sha: installed.commit }), { status: 200 }),
    );
    const result = await checkForUpdates(fetcher, { ...installed, branch: "chore/m0-foundation" });
    expect(result.state).toBe("current");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("reports current when main matches the installed commit", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ sha: installed.commit }), { status: 200 }),
    );
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("current");
    expect(result.latestCommit).toBe(installed.commit);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("offers a validated installer workflow only after the main CI gate succeeds", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ sha: latestCommit }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        workflow_runs: [{
          head_sha: latestCommit,
          event: "push",
          status: "completed",
          conclusion: "success",
          html_url: buildUrl,
        }],
      }), { status: 200 }))
      .mockResolvedValueOnce(versionResponse("0.2.0.0"));
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("available");
    expect(result.availableVersion).toBe("v0.2.0.0");
    expect(result.changelogUrl).toContain("/CHANGELOG.md");
    expect(result.latestCommit).toBe(latestCommit);
    expect(result.buildUrl).toBe(buildUrl);
    expect(result.compareUrl).toContain(installed.commit);
    expect(result.compareUrl).toContain(latestCommit);
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it("does not call a newer source commit installable while CI is pending", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ sha: latestCommit }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        workflow_runs: [{
          head_sha: latestCommit,
          event: "push",
          status: "in_progress",
          conclusion: null,
          html_url: buildUrl,
        }],
      }), { status: 200 }))
      .mockResolvedValueOnce(versionResponse("0.2.0.0"));
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("source-ahead");
    expect(result.buildUrl).toBeUndefined();
    expect(result.message).toContain("has not passed");
  });

  it("does not call a failed main CI run installable", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ sha: latestCommit }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        workflow_runs: [{
          head_sha: latestCommit,
          event: "push",
          status: "completed",
          conclusion: "failure",
          html_url: buildUrl,
        }],
      }), { status: 200 }))
      .mockResolvedValueOnce(versionResponse("0.2.0.0"));
    expect((await checkForUpdates(fetcher, installed)).state).toBe("source-ahead");
  });

  it("keeps gameplay available when GitHub is unreachable", async () => {
    const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new Error("offline"));
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("unavailable");
    expect(result.message).toContain("Gameplay remains available");
  });

  it("does not accept malformed GitHub commit metadata", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ sha: "not-a-commit" }), { status: 200 }),
    );
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("unavailable");
  });
});
