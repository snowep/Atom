import { buildInfo, type BuildInfo } from "@/lib/build-info";

type GithubCommitResponse = { sha?: unknown };
type GithubWorkflowRun = {
  head_sha?: unknown;
  event?: unknown;
  status?: unknown;
  conclusion?: unknown;
  html_url?: unknown;
};
type GithubWorkflowRunsResponse = { workflow_runs?: unknown };
type GithubVersionResponse = { content?: unknown; encoding?: unknown };

export type UpdateCheckResult = {
  state: "current" | "available" | "source-ahead" | "unavailable" | "not-applicable";
  message: string;
  installedVersion: string;
  latestCommit?: string;
  availableVersion?: string;
  changelogUrl?: string;
  compareUrl?: string;
  buildUrl?: string;
};

const GITHUB_HEADERS = {
  Accept: "application/vnd.github+json",
  "User-Agent": "Atom-Update-Notification",
};

function isCommitSha(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{40}$/i.test(value);
}

function normalizeVersion(value: string): string | null {
  const normalized = value.trim().replace(/^v/i, "");
  return /^\d+\.\d+\.\d+\.\d+$/.test(normalized) ? "v" + normalized : null;
}

function decodeVersionManifest(payload: GithubVersionResponse): string | undefined {
  if (payload.encoding !== "base64" || typeof payload.content !== "string") return undefined;
  try {
    const parsed = JSON.parse(Buffer.from(payload.content, "base64").toString("utf8")) as { version?: unknown };
    return typeof parsed.version === "string" ? normalizeVersion(parsed.version) ?? undefined : undefined;
  } catch {
    return undefined;
  }
}

function isSuccessfulMainBuild(value: unknown, commit: string): value is GithubWorkflowRun {
  if (!value || typeof value !== "object") return false;
  const run = value as GithubWorkflowRun;
  return run.head_sha === commit &&
    run.event === "push" &&
    run.status === "completed" &&
    run.conclusion === "success" &&
    typeof run.html_url === "string" &&
    run.html_url.startsWith("https://github.com/snowep/Atom/actions/runs/");
}

export async function checkForUpdates(
  fetcher: typeof fetch = fetch,
  installed: BuildInfo = buildInfo,
): Promise<UpdateCheckResult> {
  const common = { installedVersion: installed.version };

  if (!isCommitSha(installed.commit)) {
    return {
      state: "not-applicable",
      message: "This development build has no source commit to compare. Update notifications remain available in installed builds.",
      ...common,
    };
  }

  try {
    const response = await fetcher(
      "https://api.github.com/repos/snowep/Atom/commits/main",
      { headers: GITHUB_HEADERS, cache: "no-store", signal: AbortSignal.timeout(5000) },
    );

    if (!response.ok) {
      return {
        state: "unavailable",
        message: "GitHub could not be checked. Gameplay remains available.",
        ...common,
      };
    }

    const payload = (await response.json()) as GithubCommitResponse;
    if (!isCommitSha(payload.sha)) {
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

    const compareUrl =
      "https://github.com/snowep/Atom/compare/" +
      encodeURIComponent(installed.commit) +
      "..." +
      encodeURIComponent(payload.sha);

    const [runsResponse, versionResponse] = await Promise.all([
      fetcher(
        "https://api.github.com/repos/snowep/Atom/actions/workflows/470206230/runs?head_sha=" +
          encodeURIComponent(payload.sha) +
          "&event=push&per_page=5",
        { headers: GITHUB_HEADERS, cache: "no-store", signal: AbortSignal.timeout(5000) },
      ),
      fetcher(
        "https://api.github.com/repos/snowep/Atom/contents/atom-version.json?ref=main",
        { headers: GITHUB_HEADERS, cache: "no-store", signal: AbortSignal.timeout(5000) },
      ),
    ]);

    let availableVersion: string | undefined;
    if (versionResponse.ok) {
      availableVersion = decodeVersionManifest((await versionResponse.json()) as GithubVersionResponse);
    }

    if (runsResponse.ok) {
      const runPayload = (await runsResponse.json()) as GithubWorkflowRunsResponse;
      const runs = Array.isArray(runPayload.workflow_runs) ? runPayload.workflow_runs : [];
      const successfulRun = runs.find((run) => isSuccessfulMainBuild(run, String(payload.sha)));
      if (successfulRun && typeof successfulRun.html_url === "string") {
        return {
          state: "available",
          message: availableVersion
            ? "A validated Atom " + availableVersion + " Windows build is available. Open the build workflow and download its installer artifact to update manually."
            : "A validated Atom Windows build is available. Open the build workflow and download its installer artifact to update manually.",
          latestCommit: payload.sha,
          ...(availableVersion ? { availableVersion } : {}),
          changelogUrl: "https://github.com/snowep/Atom/blob/main/CHANGELOG.md",
          compareUrl,
          buildUrl: successfulRun.html_url,
          ...common,
        };
      }
    }

    return {
      state: "source-ahead",
      message: "A newer main-branch commit exists, but its Windows installer has not passed the required CI gate. No installable update is available yet.",
      latestCommit: payload.sha,
      ...(availableVersion ? { availableVersion } : {}),
      changelogUrl: "https://github.com/snowep/Atom/blob/main/CHANGELOG.md",
      compareUrl,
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
