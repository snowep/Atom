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
  state: "current" | "available" | "unavailable" | "not-applicable";
  message: string;
  compareUrl?: string;
};

export function UpdateChecker() {
  const [result, setResult] = useState<UpdateResult | null>(null);
  const [loading, setLoading] = useState(false);

  const check = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/updates/check", { cache: "no-store" });
      if (!response.ok) throw new Error("Update check failed.");
      setResult((await response.json()) as UpdateResult);
    } catch {
      setResult({
        state: "unavailable",
        message: "GitHub could not be checked. Gameplay remains available.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void check();
  }, [check]);

  const severity =
    result?.state === "available"
      ? "info"
      : result?.state === "unavailable"
        ? "warning"
        : "success";

  return (
    <Stack spacing={2} alignItems="flex-start">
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
            {result.state === "available" && result.compareUrl ? (
              <Link href={result.compareUrl} target="_blank" rel="noreferrer">
                View changes on GitHub
              </Link>
            ) : null}
          </Stack>
        </Alert>
      ) : null}
    </Stack>
  );
}
