"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Button,
  CircularProgress,
  Link,
  Stack,
  Typography,
} from "@mui/material";

type UpdateResult = {
  state: "current" | "available" | "source-ahead" | "unavailable" | "not-applicable";
  message: string;
  installedVersion?: string;
  availableVersion?: string;
  changelogUrl?: string;
  compareUrl?: string;
  buildUrl?: string;
};

async function requestUpdateStatus(): Promise<UpdateResult> {
  const response = await fetch("/api/updates/check", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Update check request failed.");
  }
  return (await response.json()) as UpdateResult;
}

function unavailableResult(): UpdateResult {
  return {
    state: "unavailable",
    message: "GitHub could not be checked. Gameplay remains available.",
  };
}

export function UpdateChecker() {
  const [result, setResult] = useState<UpdateResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    const performInitialCheck = async () => {
      try {
        const updateResult = await requestUpdateStatus();
        if (active) setResult(updateResult);
      } catch {
        if (active) setResult(unavailableResult());
      }
    };

    void performInitialCheck();
    return () => {
      active = false;
    };
  }, []);

  const check = useCallback(async () => {
    setLoading(true);
    try {
      setResult(await requestUpdateStatus());
    } catch {
      setResult(unavailableResult());
    } finally {
      setLoading(false);
    }
  }, []);

  const severity =
    result?.state === "available"
      ? "info"
      : result?.state === "unavailable" || result?.state === "source-ahead"
        ? "warning"
        : "success";

  return (
    <Stack spacing={2} sx={{ alignItems: "flex-start" }}>
      <Button
        variant="outlined"
        onClick={() => void check()}
        disabled={loading}
        startIcon={loading ? <CircularProgress size={16} /> : undefined}
      >
        {loading ? "Checking..." : "Check for updates"}
      </Button>
      {result ? (
        <Alert severity={severity} sx={{ width: "100%" }}>
          <Stack spacing={0.5}>
            <Typography variant="body2">{result.message}</Typography>
            {result.state === "available" && result.availableVersion ? (
              <Typography variant="caption" color="text.secondary">
                Installed: {result.installedVersion ?? "unknown"} · Available: {result.availableVersion}
              </Typography>
            ) : null}
            {result.state === "available" && result.buildUrl ? (
              <Link href={result.buildUrl} target="_blank" rel="noreferrer">
                Open validated build and download installer artifact
              </Link>
            ) : null}
            {result.changelogUrl ? (
              <Link href={result.changelogUrl} target="_blank" rel="noreferrer">
                View changelog
              </Link>
            ) : null}
            {result.compareUrl ? (
              <Link href={result.compareUrl} target="_blank" rel="noreferrer">
                View source changes on GitHub
              </Link>
            ) : null}
          </Stack>
        </Alert>
      ) : null}
    </Stack>
  );
}
