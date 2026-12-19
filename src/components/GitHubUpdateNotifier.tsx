"use client";

import { Alert } from "@mui/material";

export default function GitHubUpdateNotifier() {
  if (process.env.NODE_ENV !== "development") return null;

  return (
    <Alert
      severity="info"
      variant="outlined"
      sx={{
        position: "fixed",
        right: 16,
        bottom: 16,
        zIndex: 1200,
        width: { xs: "calc(100% - 32px)", sm: 390 },
        bgcolor: "background.paper",
      }}
    >
      Local GitHub updater is active. It checks main every minute and pulls automatically when the working tree is clean. See the terminal for update status.
    </Alert>
  );
}
