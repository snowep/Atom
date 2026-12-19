"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Button, Chip, Snackbar, Stack, Typography } from "@mui/material";

type BuildInfo = { version: string; revision: string };

export default function AppVersion() {
  const [build, setBuild] = useState<BuildInfo | null>(null);
  const [update, setUpdate] = useState<BuildInfo | null>(null);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const baseline = useRef<BuildInfo | null>(null);

  const checkVersion = useCallback(async () => {
    try {
      const response = await fetch("/api/version", { cache: "no-store" });
      if (!response.ok) return;
      const next = (await response.json()) as BuildInfo;
      const previous = baseline.current;

      if (
        previous &&
        (previous.version !== next.version ||
          previous.revision !== next.revision)
      ) {
        setUpdate(next);
        setSnackbarOpen(true);
      }

      baseline.current = next;
      setBuild(next);
    } catch {
      // Version checks must never interrupt gameplay.
    }
  }, []);

  useEffect(() => {
    void checkVersion();
    const interval = window.setInterval(() => void checkVersion(), 20_000);
    return () => window.clearInterval(interval);
  }, [checkVersion]);

  return (
    <>
      <Stack
        direction="row"
        spacing={0.75}
        alignItems="center"
        sx={{
          position: "fixed",
          zIndex: (theme) => theme.zIndex.snackbar - 1,
          left: 12,
          bottom: 12,
          pointerEvents: "none",
        }}
      >
        <Chip
          size="small"
          variant="outlined"
          label={
            build
              ? `v${build.version} · ${build.revision}`
              : "VERSION CHECKING"
          }
          sx={{
            height: 25,
            bgcolor: "rgba(17, 23, 19, 0.94)",
            borderColor: "divider",
            color: "text.secondary",
            fontSize: 10,
            letterSpacing: "0.04em",
          }}
        />
        <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10 }}>
          LOCAL BUILD
        </Typography>
      </Stack>
      <Snackbar
        open={snackbarOpen}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity="info"
          variant="filled"
          onClose={() => setSnackbarOpen(false)}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => window.location.reload()}
            >
              Reload
            </Button>
          }
          sx={{ alignItems: "center" }}
        >
          Update available: v{update?.version} ({update?.revision})
        </Alert>
      </Snackbar>
    </>
  );
}
