export const dynamic = "force-dynamic";
export const revalidate = 0;

const repository = "snowep/Atom";
const mainCommitUrl = `https://api.github.com/repos/${repository}/commits/main`;

type GitHubCommitResponse = {
  sha?: string;
};

type GitHubCompareResponse = {
  status?: "ahead" | "behind" | "identical" | "diverged";
  ahead_by?: number;
  head_commit?: { sha?: string };
};

async function githubRequest<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function GET() {
  const version =
    process.env.VERCEL_GIT_COMMIT_SHA ??
    process.env.GITHUB_SHA ??
    process.env.ATOM_BUILD_SHA ??
    "development";

  let latestMainSha: string | null = null;
  let mainRelation: "ahead" | "behind" | "identical" | "diverged" | "unknown" =
    "unknown";
  let commitsBehind = 0;

  if (/^[0-9a-f]{40}$/i.test(version)) {
    const comparison = await githubRequest<GitHubCompareResponse>(
      `https://api.github.com/repos/${repository}/compare/${version}...main`,
    );

    if (comparison?.head_commit?.sha) {
      latestMainSha = comparison.head_commit.sha;
      mainRelation = comparison.status ?? "unknown";
      commitsBehind = comparison.ahead_by ?? 0;
    }
  } else {
    const latest = await githubRequest<GitHubCommitResponse>(mainCommitUrl);
    latestMainSha = latest?.sha ?? null;
  }

  return Response.json(
    {
      version,
      latestMainSha,
      mainRelation,
      commitsBehind,
      githubCheckAvailable: latestMainSha !== null,
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    },
  );
}
