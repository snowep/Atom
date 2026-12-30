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
  installedCommit?: string;
  availableVersion?: string;
  latestCommit?: string;
  changelogUrl?: string;
  compareUrl?: string;
  buildUrl?: string;
  installer?: { sourceCommit: string; sha256: string; sizeInBytes: number; fileName: string; downloadUrl: string };
};

async function requestUpdateStatus(): Promise<UpdateResult> {
  const response = await fetch("/api/updates/check", { cache: "no-store" });
  if (!response.ok) throw new Error("Update check request failed (HTTP " + response.status + ").");
  return (await response.json()) as UpdateResult;
}

function unavailableResult(): UpdateResult {
  return {
    state: "unavailable",
    message: "GitHub could not be checked. Gameplay remains available. Check the local Atom connection and try again.",
  };
}

function shortCommit(value: string | undefined): string {
  return value && /^[a-f0-9]{40}$/i.test(value) ? value.slice(0, 8) : "unknown";
}

export function UpdateChecker() {
  const [result, setResult] = useState<UpdateResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);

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
    return () => { active = false; };
  }, []);

  const check = useCallback(async () => {
    setLoading(true);
    setUpdateError(null);
    setUpdateMessage(null);
    try {
      setResult(await requestUpdateStatus());
    } catch {
      setResult(unavailableResult());
    } finally {
      setLoading(false);
    }
  }, []);

  const downloadAndUpdate = useCallback(async () => {
    setUpdating(true);
    setUpdateError(null);
    setUpdateMessage("Downloading the installer and verifying its SHA-256 integrity and Authenticode signature. The file will be saved in Downloads\\Atom.");
    try {
      const response = await fetch("/api/updates/install", { method: "POST", cache: "no-store" });
      const payload = (await response.json()) as { message?: string; error?: string; downloadPath?: string };
      if (!response.ok) throw new Error(payload.error ?? "Atom could not start the installer update (HTTP " + response.status + ").");
      setUpdateMessage(payload.message ?? (
        payload.downloadPath
          ? "The verified installer was saved to " + payload.downloadPath + " and opened."
          : "The verified Atom installer has been downloaded and opened."
      ));
    } catch (error) {
      setUpdateMessage(null);
      setUpdateError(error instanceof Error ? error.message : "Atom could not start the installer update.");
    } finally {
      setUpdating(false);
    }
  }, []);

  const severity =
    result?.state === "available"
      ? "info"
      : result?.state === "unavailable" || result?.state === "source-ahead" || result?.state === "not-applicable"
        ? "warning"
        : "success";

  return (
    <Stack spacing={2} sx={{ alignItems: "flex-start", width: "100%" }}>
      <Button
        variant="outlined"
        onClick={() => void check()}
        disabled={loading || updating}
        startIcon={loading ? <CircularProgress size={16} /> : undefined}
      >
        {loading ? "Checking..." : "Check for updates"}
      </Button>
      {result ? (
        <Alert severity={severity} sx={{ width: "100%" }}>
          <Stack spacing={0.75}>
            <Typography variant="body2">{result.message}</Typography>
            <Typography variant="caption" color="text.secondary">
              Installed: {result.installedVersion ?? "unknown"} · commit {shortCommit(result.installedCommit)}
              {result.latestCommit ? " · Latest main: " + shortCommit(result.latestCommit) : ""}
            </Typography>
            {result.state === "available" && result.availableVersion ? (
              <Typography variant="caption" color="text.secondary">
                Available version: {result.availableVersion}
              </Typography>
            ) : null}
            {result.state === "available" && result.installer ? (
              <Stack spacing={0.5} sx={{ pt: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  Installer: {result.installer.fileName} · SHA-256 manifest verified
                </Typography>
                <Button
                  variant="contained"
                  onClick={() => void downloadAndUpdate()}
                  disabled={updating || loading}
                  startIcon={updating ? <CircularProgress size={16} color="inherit" /> : undefined}
                >
                  {updating ? "Downloading & verifying..." : "Download & Update"}
                </Button>
              </Stack>
            ) : null}
            {result.state === "available" && result.buildUrl ? (
              <Link href={result.buildUrl} target="_blank" rel="noreferrer">
                View validated CI build
              </Link>
            ) : null}
            {result.changelogUrl ? (
              <Link href={result.changelogUrl} target="_blank" rel="noreferrer">View changelog</Link>
            ) : null}
            {result.compareUrl ? (
              <Link href={result.compareUrl} target="_blank" rel="noreferrer">View source changes on GitHub</Link>
            ) : null}
            {updateMessage ? <Alert severity="success">{updateMessage}</Alert> : null}
            {updateError ? <Alert severity="error">{updateError}</Alert> : null}
          </Stack>
        </Alert>
      ) : null}
    </Stack>
  );
}
