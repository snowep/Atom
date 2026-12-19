"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Button, Stack } from "@mui/material";

type VersionResponse = {
  version?: string;
  latestMainSha?: string | null;
  mainRelation?: "ahead" | "behind" | "identical" | "diverged" | "unknown";
  commitsBehind?: number;
  githubCheckAvailable?: boolean;
};

async function fetchVersionStatus(): Promise<VersionResponse | null> {
  try {
    const response = await fetch("/api/version", {
      cache: "no-store",
      headers: { "Cache-Control": "no-cache" },
    });
    if (!response.ok) return null;
    return (await response.json()) as VersionResponse;
  } catch {
    return null;
  }
}

export default function GitHubUpdateNotifier() {
  const currentVersion = useRef<string | null>(null);
  const requestInFlight = useRef(false);
  const [checking, setChecking] = useState(false);
  const [deployedUpdateAvailable, setDeployedUpdateAvailable] = useState(false);
  const [mainStatus, setMainStatus] = useState<{
    sha: string;
    relation: NonNullable<VersionResponse["mainRelation"]>;
    commitsBehind: number;
  } | null>(null);
  const [checkFailed, setCheckFailed] = useState(false);

  const checkForUpdate = useCallback(async () => {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setChecking(true);
    try {
      const status = await fetchVersionStatus();
      if (!status) {
        setCheckFailed(true);
        return;
      }
      setCheckFailed(!status.githubCheckAvailable);
      if (status.githubCheckAvailable && status.latestMainSha) {
        const relation = status.mainRelation ?? "unknown";
        setMainStatus(
          relation === "identical" || relation === "unknown" || status.version === "development"
            ? null
            : {
                sha: status.latestMainSha,
                relation,
                commitsBehind: status.commitsBehind ?? 0,
              },
        );
      } else {
        setMainStatus(null);
      }
      if (status.version && status.version !== "development") {
        if (currentVersion.current === null) {
          currentVersion.current = status.version;
        } else if (status.version !== currentVersion.current) {
          currentVersion.current = status.version;
          setDeployedUpdateAvailable(true);
        }
      }
    } finally {
      requestInFlight.current = false;
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void checkForUpdate();
    const interval = window.setInterval(() => void checkForUpdate(), 5 * 60 * 1000);
    const onFocus = () => void checkForUpdate();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [checkForUpdate]);

  return (
    <Stack spacing={1} sx={{
      position: "fixed", right: 16, bottom: 16, zIndex: 1200,
      width: { xs: "calc(100% - 32px)", sm: 390 }, alignItems: "stretch",
    }}>
      {mainStatus && (
        <Alert
          severity={mainStatus.relation === "ahead" ? "warning" : "info"}
          variant="filled"
          action={
            <Button color="inherit" size="small" component="a"
              href={`https://github.com/snowep/Atom/commit/${mainStatus.sha}`}
              target="_blank" rel="noreferrer">
              View
            </Button>
          }
        >
          {mainStatus.relation === "ahead"
            ? `GitHub main is ${mainStatus.commitsBehind} commit(s) ahead. This server needs to deploy main before the game can load it.`
            : "GitHub main and this deployed build differ. Check the source revision before updating."}
        </Alert>
      )}
      {deployedUpdateAvailable && (
        <Alert severity="success" variant="filled"
          action={<Button color="inherit" size="small" onClick={() => window.location.reload()}>Reload</Button>}>
          A newer build is deployed and ready to load.
        </Alert>
      )}
      {checkFailed && (
        <Alert severity="info" variant="outlined">
          Could not verify GitHub main right now. The game remains available; try checking again.
        </Alert>
      )}
      <Button size="small" color="inherit" variant="outlined"
        onClick={() => void checkForUpdate()} disabled={checking}
        aria-label="Check GitHub main and deployed app version"
        sx={{ alignSelf: "flex-end", bgcolor: "background.paper", borderColor: "divider", opacity: 0.9 }}>
        {checking ? "Checking GitHub…" : "Check GitHub main"}
      </Button>
    </Stack>
  );
}
