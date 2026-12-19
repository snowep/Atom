"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Button, Snackbar } from "@mui/material";

type VersionResponse = { version?: string };

async function fetchDeployedVersion(): Promise<string | null> {
  try {
    const response = await fetch("/api/version", {
      cache: "no-store",
      headers: { "Cache-Control": "no-cache" },
    });
    if (!response.ok) return null;
    const data = (await response.json()) as VersionResponse;
    return typeof data.version === "string" && data.version.length > 0
      ? data.version
      : null;
  } catch {
    return null;
  }
}

export default function GitHubUpdateNotifier() {
  const currentVersion = useRef<string | null>(null);
  const requestInFlight = useRef(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [checking, setChecking] = useState(false);
  const [snackbarOpen, setSnackbarOpen] = useState(false);

  const checkForUpdate = useCallback(async () => {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setChecking(true);
    try {
      const deployedVersion = await fetchDeployedVersion();
      if (deployedVersion && deployedVersion !== "development") {
        if (currentVersion.current === null) {
          currentVersion.current = deployedVersion;
        } else if (deployedVersion !== currentVersion.current) {
          setUpdateAvailable(true);
          setSnackbarOpen(true);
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

  const reload = () => {
    window.location.reload();
  };

  return (
    <>
      <Button
        size="small"
        color="inherit"
        onClick={() => void checkForUpdate()}
        disabled={checking}
        aria-label="Check for app updates"
        sx={{ position: "fixed", right: 16, bottom: 16, zIndex: 1200, opacity: 0.78, bgcolor: "background.paper", border: 1, borderColor: "divider", "&:hover": { opacity: 1 } }}
      >
        {checking ? "Checking…" : "Check updates"}
      </Button>
      <Snackbar
        open={snackbarOpen}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        onClose={(_, reason) => {
          if (reason !== "clickaway") setSnackbarOpen(false);
        }}
      >
        <Alert
          severity="info"
          variant="filled"
          onClose={() => setSnackbarOpen(false)}
          action={
            <Button color="inherit" size="small" onClick={reload}>
              Update now
            </Button>
          }
          sx={{ alignItems: "center" }}
        >
          A new ATOM version is ready.
        </Alert>
      </Snackbar>
      {updateAvailable && (
        <span className="sr-only" role="status">
          A new ATOM version is available. Reload to update.
        </span>
      )}
    </>
  );
}
