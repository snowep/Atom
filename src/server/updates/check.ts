import { buildInfo, type BuildInfo } from "@/lib/build-info";

type GithubCommitResponse = { sha?: unknown };
type GithubWorkflowRun = {
  id?: unknown;
  head_sha?: unknown;
  event?: unknown;
  status?: unknown;
  conclusion?: unknown;
  html_url?: unknown;
};
type GithubWorkflowRunsResponse = { workflow_runs?: unknown };
type GithubVersionResponse = { content?: unknown; encoding?: unknown };
type InstallerManifest = {
  version?: unknown;
  sourceCommit?: unknown;
  fileName?: unknown;
  sha256?: unknown;
  sizeInBytes?: unknown;
};

export type InstallerArtifact = {
  sourceCommit: string;
  sha256: string;
  sizeInBytes: number;
  fileName: string;
  downloadUrl: string;
};

export type UpdateCheckResult = {
  state: "current" | "available" | "source-ahead" | "unavailable" | "not-applicable";
  message: string;
  installedVersion: string;
  installedCommit: string;
  latestCommit?: string;
  availableVersion?: string;
  changelogUrl?: string;
  compareUrl?: string;
  buildUrl?: string;
  installer?: InstallerArtifact;
};

const GITHUB_HEADERS = {
  Accept: "application/vnd.github+json",
  "User-Agent": "Atom-Update-Notification",
};
const GITHUB_REQUEST_TIMEOUT_MS = 20_000;
const MANIFEST_REQUEST_TIMEOUT_MS = 30_000;
const MAX_INSTALLER_BYTES = 100_000_000;
const RAW_BASE = "https://raw.githubusercontent.com/snowep/Atom/installer-downloads";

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
  return typeof run.id === "number" &&
    Number.isSafeInteger(run.id) &&
    run.id > 0 &&
    run.head_sha === commit &&
    run.event === "push" &&
    run.status === "completed" &&
    run.conclusion === "success" &&
    typeof run.html_url === "string" &&
    run.html_url.startsWith("https://github.com/snowep/Atom/actions/runs/");
}

function describeHttpFailure(label: string, response: Response): string {
  if (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0") {
    return label + " was blocked by GitHub's unauthenticated API rate limit.";
  }
  return label + " returned HTTP " + response.status + ".";
}

function validateInstallerManifest(
  value: unknown,
  expectedCommit: string,
  expectedVersion: string,
): InstallerArtifact | undefined {
  if (!value || typeof value !== "object") return undefined;
  const manifest = value as InstallerManifest;
  const expectedFileName = "Atom-Setup-" + expectedVersion + ".exe";
  if (manifest.version !== expectedVersion ||
      manifest.sourceCommit !== expectedCommit ||
      manifest.fileName !== expectedFileName ||
      typeof manifest.sha256 !== "string" ||
      !/^[a-f0-9]{64}$/i.test(manifest.sha256) ||
      typeof manifest.sizeInBytes !== "number" ||
      !Number.isSafeInteger(manifest.sizeInBytes) ||
      manifest.sizeInBytes <= 0 ||
      manifest.sizeInBytes > MAX_INSTALLER_BYTES) {
    return undefined;
  }

  return {
    sourceCommit: expectedCommit,
    sha256: manifest.sha256.toLowerCase(),
    sizeInBytes: manifest.sizeInBytes,
    fileName: expectedFileName,
    downloadUrl: RAW_BASE + "/" + expectedFileName + "?source=" + expectedCommit,
  };
}

export async function checkForUpdates(
  fetcher: typeof fetch = fetch,
  installed: BuildInfo = buildInfo,
): Promise<UpdateCheckResult> {
  const common = {
    installedVersion: installed.version,
    installedCommit: installed.commit,
  };

  if (!isCommitSha(installed.commit)) {
    return {
      state: "not-applicable",
      message: "This installation does not contain a valid source commit, so Atom cannot identify its update baseline. Reinstall using an official Atom installer.",
      ...common,
    };
  }

  try {
    const response = await fetcher(
      "https://api.github.com/repos/snowep/Atom/commits/main",
      {
        headers: GITHUB_HEADERS,
        cache: "no-store",
        signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
      },
    );

    if (!response.ok) {
      return {
        state: "unavailable",
        message: describeHttpFailure("GitHub's main-branch lookup", response) + " Gameplay remains available.",
        ...common,
      };
    }

    const payload = (await response.json()) as GithubCommitResponse;
    if (!isCommitSha(payload.sha)) {
      return {
        state: "unavailable",
        message: "GitHub returned invalid main-branch commit metadata. Gameplay remains available.",
        ...common,
      };
    }

    const latestCommit = payload.sha;
    if (latestCommit === installed.commit) {
      return {
        state: "current",
        message: "Atom is using the latest checked main-branch commit.",
        latestCommit,
        ...common,
      };
    }

    const compareUrl =
      "https://github.com/snowep/Atom/compare/" +
      encodeURIComponent(installed.commit) +
      "..." +
      encodeURIComponent(latestCommit);

    const [runsResponse, versionResponse] = await Promise.all([
      fetcher(
        "https://api.github.com/repos/snowep/Atom/actions/workflows/470206230/runs?head_sha=" +
          encodeURIComponent(latestCommit) +
          "&event=push&per_page=5",
        {
          headers: GITHUB_HEADERS,
          cache: "no-store",
          signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
        },
      ),
      fetcher(
        "https://api.github.com/repos/snowep/Atom/contents/atom-version.json?ref=main",
        {
          headers: GITHUB_HEADERS,
          cache: "no-store",
          signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
        },
      ),
    ]);

    const lookupProblems: string[] = [];
    if (!runsResponse.ok) lookupProblems.push(describeHttpFailure("GitHub's CI lookup", runsResponse));
    if (!versionResponse.ok) lookupProblems.push(describeHttpFailure("GitHub's version lookup", versionResponse));

    let availableVersion: string | undefined;
    if (versionResponse.ok) {
      availableVersion = decodeVersionManifest((await versionResponse.json()) as GithubVersionResponse);
      if (!availableVersion) lookupProblems.push("GitHub's atom-version.json did not contain a valid four-part version.");
    }

    let successfulRun: GithubWorkflowRun | undefined;
    if (runsResponse.ok) {
      const runPayload = (await runsResponse.json()) as GithubWorkflowRunsResponse;
      const runs = Array.isArray(runPayload.workflow_runs) ? runPayload.workflow_runs : [];
      successfulRun = runs.find((run) => isSuccessfulMainBuild(run, latestCommit));
      if (!successfulRun) {
        lookupProblems.push("No completed successful main-branch CI run was found for the latest commit.");
      }
    }

    let installer: InstallerArtifact | undefined;
    if (successfulRun && availableVersion) {
      const manifestResponse = await fetcher(
        RAW_BASE + "/installer-manifest.json?source=" + latestCommit,
        {
          cache: "no-store",
          signal: AbortSignal.timeout(MANIFEST_REQUEST_TIMEOUT_MS),
        },
      );
      if (manifestResponse.ok) {
        installer = validateInstallerManifest(
          await manifestResponse.json(),
          latestCommit,
          availableVersion,
        );
        if (!installer) lookupProblems.push("The public installer manifest does not match the latest commit and version.");
      } else {
        lookupProblems.push("The public installer manifest returned HTTP " + manifestResponse.status + ".");
      }
    }

    if (successfulRun && availableVersion && installer) {
      return {
        state: "available",
        message: "Atom " + availableVersion + " is ready to download and install.",
        latestCommit,
        availableVersion,
        installer,
        changelogUrl: "https://github.com/snowep/Atom/blob/main/CHANGELOG.md",
        compareUrl,
        buildUrl: successfulRun.html_url as string,
        ...common,
      };
    }

    const detail = lookupProblems.length > 0
      ? " " + lookupProblems.join(" ")
      : "";
    return {
      state: "source-ahead",
      message: "A newer main-branch commit exists, but a verified installer is not available yet." + detail,
      latestCommit,
      ...(availableVersion ? { availableVersion } : {}),
      changelogUrl: "https://github.com/snowep/Atom/blob/main/CHANGELOG.md",
      compareUrl,
      ...common,
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "request failed";
    const timedOut = reason.toLowerCase().includes("timeout") || reason.toLowerCase().includes("timed out");
    return {
      state: "unavailable",
      message: timedOut
        ? "The GitHub update check timed out. Check the internet connection and try again. Gameplay remains available."
        : "GitHub could not be reached (" + reason + "). Gameplay remains available.",
      ...common,
    };
  }
}
