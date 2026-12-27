import { describe, expect, it, vi } from "vitest";
import { checkForUpdates } from "../../src/server/updates/check";
import type { BuildInfo } from "../../src/lib/build-info";

const installed: BuildInfo = {
  version: "0.1.0.0",
  branch: "main",
  commit: "1111111111111111111111111111111111111111",
  builtAt: null,
};

describe("update notification policy", () => {
  it("does not contact GitHub for development branches", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await checkForUpdates(fetcher, {
      ...installed,
      branch: "chore/m0-foundation",
    });
    expect(result.state).toBe("not-applicable");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("reports current when main matches the installed commit", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ sha: installed.commit }), { status: 200 }),
    );
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("current");
    expect(result.latestCommit).toBe(installed.commit);
  });

  it("notifies about a newer commit without downloading or installing it", async () => {
    const latest = "2222222222222222222222222222222222222222";
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ sha: latest }), { status: 200 }),
    );
    const result = await checkForUpdates(fetcher, installed);
    expect(result.state).toBe("available");
    expect(result.latestCommit).toBe(latest);
    expect(result.compareUrl).toContain(installed.commit);
    expect(result.compareUrl).toContain(latest);
    expect(fetcher).toHaveBeenCalledTimes(1);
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
