import { buildInfo, type BuildInfo } from "@/lib/build-info";

type GithubCommitResponse = { sha?: unknown };
type GithubWorkflowRun = {
  id?: unknown;
  head_sha?: unknown;
  event?: unknown;
  head_branch?: unknown;
  status?: unknown;
  conclusion?: unknown;
  html_url?: unknown;
};
type GithubWorkflowRunsResponse = { workflow_runs?: unknown };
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
const CHANGELOG_URL = "https://github.com/snowep/Atom/blob/main/CHANGELOG.md";

function isCommitSha(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{40}$/i.test(value);
}

function normalizeVersion(value: string): string | null {
  const normalized = value.trim().replace(/^v/i, "");
  return /^\d+\.\d+\.\d+\.\d+$/.test(normalized) ? "v" + normalized : null;
}

function compareVersions(left: string, right: string): number {
  const leftParts = left.slice(1).split(".").map(Number);
  const rightParts = right.slice(1).split(".").map(Number);
  for (let index = 0; index < 4; index += 1) {
    if (leftParts[index] !== rightParts[index]) return leftParts[index] - rightParts[index];
  }
  return 0;
}

function isSuccessfulMainBuild(value: unknown, commit: string): value is GithubWorkflowRun {
  if (!value || typeof value !== "object") return false;
  const run = value as GithubWorkflowRun;
  return typeof run.id === "number" &&
    Number.isSafeInteger(run.id) &&
    run.id > 0 &&
    run.head_sha === commit &&
    run.event === "push" &&
    run.head_branch === "main" &&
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

function validateInstallerManifest(value: unknown): { version: string; installer: InstallerArtifact } | undefined {
  if (!value || typeof value !== "object") return undefined;
  const manifest = value as InstallerManifest;
  const version = typeof manifest.version === "string" ? normalizeVersion(manifest.version) : null;
  if (!version || !isCommitSha(manifest.sourceCommit)) return undefined;

  const expectedFileName = "Atom-Setup-" + version + ".exe";
  if (manifest.fileName !== expectedFileName ||
      typeof manifest.sha256 !== "string" ||
      !/^[a-f0-9]{64}$/i.test(manifest.sha256) ||
      typeof manifest.sizeInBytes !== "number" ||
      !Number.isSafeInteger(manifest.sizeInBytes) ||
      manifest.sizeInBytes <= 0 ||
      manifest.sizeInBytes > MAX_INSTALLER_BYTES) {
    return undefined;
  }

  return {
    version,
    installer: {
      sourceCommit: manifest.sourceCommit,
      sha256: manifest.sha256.toLowerCase(),
      sizeInBytes: manifest.sizeInBytes,
      fileName: expectedFileName,
      downloadUrl: RAW_BASE + "/" + expectedFileName + "?source=" + manifest.sourceCommit,
    },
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

  const installedVersion = normalizeVersion(installed.version);
  if (!installedVersion) {
    return {
      state: "not-applicable",
      message: "This installation does not contain a valid four-part application version. Reinstall using an official Atom installer.",
      ...common,
    };
  }

  try {
    // The downloads branch is the release catalogue. Do not require its source
    // commit to equal the newest main commit: ordinary commits after a release
    // must not make an already-published installer disappear.
    const [mainResponse, manifestResponse] = await Promise.all([
      fetcher("https://api.github.com/repos/snowep/Atom/commits/main", {
        headers: GITHUB_HEADERS,
        cache: "no-store",
        signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
      }),
      fetcher(RAW_BASE + "/installer-manifest.json", {
        cache: "no-store",
        signal: AbortSignal.timeout(MANIFEST_REQUEST_TIMEOUT_MS),
      }),
    ]);

    let latestCommit: string | undefined;
    if (mainResponse.ok) {
      const mainPayload = (await mainResponse.json()) as GithubCommitResponse;
      if (isCommitSha(mainPayload.sha)) latestCommit = mainPayload.sha;
    }

    if (!manifestResponse.ok) {
      const reason = "The published installer manifest " +
        (manifestResponse.status === 404 ? "does not exist yet." : "returned HTTP " + manifestResponse.status + ".");
      return {
        state: latestCommit && latestCommit !== installed.commit ? "source-ahead" : "unavailable",
        message: reason + " Gameplay remains available.",
        ...(latestCommit ? { latestCommit } : {}),
        ...common,
      };
    }

    const published = validateInstallerManifest(await manifestResponse.json());
    if (!published) {
      return {
        state: "source-ahead",
        message: "The published installer manifest is invalid. Gameplay remains available.",
        ...(latestCommit ? { latestCommit } : {}),
        ...common,
      };
    }

    const compareTarget = latestCommit ?? published.installer.sourceCommit;
    const compareUrl = "https://github.com/snowep/Atom/compare/" +
      encodeURIComponent(installed.commit) + "..." + encodeURIComponent(compareTarget);
    const shared = {
      ...(latestCommit ? { latestCommit } : {}),
      availableVersion: published.version,
      changelogUrl: CHANGELOG_URL,
      compareUrl,
      ...common,
    };

    if (compareVersions(published.version, installedVersion) <= 0) {
      return {
        state: "current",
        message: "Atom is up to date with the latest published installer (" + published.version + ").",
        ...shared,
      };
    }

    const sourceCommit = published.installer.sourceCommit;
    const runsResponse = await fetcher(
      "https://api.github.com/repos/snowep/Atom/actions/workflows/470206230/runs?head_sha=" +
        encodeURIComponent(sourceCommit) + "&event=push&per_page=10",
      {
        headers: GITHUB_HEADERS,
        cache: "no-store",
        signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
      },
    );

    if (!runsResponse.ok) {
      return {
        state: "source-ahead",
        message: "Atom " + published.version + " is published, but its source CI could not be verified. " +
          describeHttpFailure("GitHub's CI lookup", runsResponse),
        ...shared,
      };
    }

    const runPayload = (await runsResponse.json()) as GithubWorkflowRunsResponse;
    const runs = Array.isArray(runPayload.workflow_runs) ? runPayload.workflow_runs : [];
    const successfulRun = runs.find((run) => isSuccessfulMainBuild(run, sourceCommit));
    if (!successfulRun) {
      return {
        state: "source-ahead",
        message: "Atom " + published.version + " is published, but no completed successful main-branch CI run was found for its source commit.",
        ...shared,
      };
    }

    return {
      state: "available",
      message: "Atom " + published.version + " is ready to download and install.",
      installer: published.installer,
      buildUrl: successfulRun.html_url as string,
      ...shared,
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
