import { buildInfo, type BuildInfo } from "@/lib/build-info";

type GithubCommitResponse = { sha?: unknown };

export type UpdateCheckResult = {
  state: "current" | "available" | "unavailable" | "not-applicable";
  message: string;
  installedVersion: string;
  latestCommit?: string;
  compareUrl?: string;
};

export async function checkForUpdates(
  fetcher: typeof fetch = fetch,
  installed: BuildInfo = buildInfo,
): Promise<UpdateCheckResult> {
  const common = { installedVersion: installed.version };

  if (installed.branch !== "main" || installed.commit === "development") {
    return {
      state: "not-applicable",
      message: "Update notifications are enabled for installed builds produced from main.",
      ...common,
    };
  }

  try {
    const response = await fetcher(
      "https://api.github.com/repos/snowep/Atom/commits/main",
      {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "Atom-Update-Notification",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      },
    );

    if (!response.ok) {
      return {
        state: "unavailable",
        message: "GitHub could not be checked. Gameplay remains available.",
        ...common,
      };
    }

    const payload = (await response.json()) as GithubCommitResponse;
    if (typeof payload.sha !== "string" || !/^[a-f0-9]{40}$/i.test(payload.sha)) {
      return {
        state: "unavailable",
        message: "GitHub returned invalid version metadata. Gameplay remains available.",
        ...common,
      };
    }

    if (payload.sha === installed.commit) {
      return {
        state: "current",
        message: "Atom is using the latest checked main-branch commit.",
        latestCommit: payload.sha,
        ...common,
      };
    }

    return {
      state: "available",
      message: "A newer main-branch commit is available. Review the changes and choose whether to update manually.",
      latestCommit: payload.sha,
      compareUrl:
        "https://github.com/snowep/Atom/compare/" +
        encodeURIComponent(installed.commit) +
        "..." +
        encodeURIComponent(payload.sha),
      ...common,
    };
  } catch {
    return {
      state: "unavailable",
      message: "GitHub could not be reached. Gameplay remains available.",
      ...common,
    };
  }
}
