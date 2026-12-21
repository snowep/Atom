"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { groupReleaseNotes, summarizeReleaseNotes } from "@/lib/release-notes";
import {
  Alert, Box, Button, Chip, CircularProgress, Collapse, Dialog, DialogActions,
  DialogContent, DialogTitle, List, ListItem, ListItemText, Snackbar,
  Stack, Typography,
} from "@mui/material";

type Build = { version: string };
type Change = { category: string; title: string; description: string };
type Update = {
  available: boolean;
  currentVersion: string;
  targetVersion: string;
  changelog: Change[];
  checkedAt: string;
  applying: boolean;
  appliedVersion?: string;
  error?: string;
  blockedReason?: string;
};
const empty: Update = {
  available: false, currentVersion: "unknown", targetVersion: "unknown",
  changelog: [], checkedAt: "", applying: false,
};

export default function AppVersion() {
  const [build, setBuild] = useState<Build | null>(null);
  const [update, setUpdate] = useState<Update>(empty);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [snack, setSnack] = useState("");
  const [busy, setBusy] = useState(false);
  const notified = useRef("");
  const installed = useRef("");
  const initialized = useRef(false);
  const pendingAction = useRef<"check" | "apply" | null>(null);
  const pendingSince = useRef(0);
  const pendingTarget = useRef("");

  const refresh = useCallback(async () => {
    try {
      const [versionResponse, updateResponse] = await Promise.all([
        fetch("/api/version", { cache: "no-store" }),
        fetch("/api/update", { cache: "no-store" }),
      ]);
      if (versionResponse.ok) setBuild(await versionResponse.json() as Build);
      if (!updateResponse.ok) return;
      const next = await updateResponse.json() as Update;
      setUpdate(next);

      if (next.available && notified.current !== next.targetVersion) {
        notified.current = next.targetVersion;
        setSnack("Update available: v" + next.targetVersion);
      }
      if (!initialized.current) {
        installed.current = next.appliedVersion ?? "";
        initialized.current = true;
      } else if (next.appliedVersion && installed.current !== next.appliedVersion) {
        installed.current = next.appliedVersion;
        setSnack("Updated to v" + next.appliedVersion + ". Reload to use it.");
      }
      if (next.error && pendingAction.current) setSnack(next.error);
      if (next.applying) {
        setBusy(true);
      } else if (
        pendingAction.current === "check" &&
        Date.parse(next.checkedAt) >= pendingSince.current
      ) {
        pendingAction.current = null;
        setBusy(false);
      } else if (
        pendingAction.current === "apply" &&
        (Boolean(next.error) || next.appliedVersion === pendingTarget.current)
      ) {
        pendingAction.current = null;
        pendingTarget.current = "";
        setBusy(false);
      }
    } catch {
      // Update checks must never interrupt gameplay.
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void refresh(), 0);
    const timer = window.setInterval(() => void refresh(), 5_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [refresh]);

  const request = async (action: "check" | "apply") => {
    pendingAction.current = action;
    pendingSince.current = Date.now();
    pendingTarget.current = action === "apply" ? update.targetVersion : "";
    setBusy(true);
    try {
      const response = await fetch("/api/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Update request failed.");
      setSnack(action === "check" ? "Checking for updates…" : "Update approved. Preparing local files…");
      if (action === "apply") setDialogOpen(false);
    } catch (error) {
      pendingAction.current = null;
      pendingTarget.current = "";
      setBusy(false);
      setSnack(error instanceof Error ? error.message : "Update request failed.");
    }
  };

  const hasUpdate = update.available;
  const changeGroups = groupReleaseNotes(update.changelog);
  const changeSummary = summarizeReleaseNotes(update.changelog);
  return (
    <>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
        <Chip
          size="small"
          variant="outlined"
          label={build ? "v" + build.version : "VERSION CHECKING"}
          sx={{
            display: { xs: "none", sm: "flex" },
            height: 25,
            bgcolor: "rgba(17, 23, 19, 0.94)",
            borderColor: "divider",
            color: "text.secondary",
            fontSize: 10,
            letterSpacing: "0.04em",
          }}
        />
        <Button
          size="small"
          variant={hasUpdate ? "contained" : "outlined"}
          color={hasUpdate ? "primary" : "inherit"}
          disabled={busy || update.applying}
          onClick={() => hasUpdate ? setDialogOpen(true) : void request("check")}
          sx={{ whiteSpace: "nowrap", minWidth: 0 }}
        >
          {busy ? <CircularProgress size={14} color="inherit" sx={{ mr: 0.75 }} /> : null}
          {hasUpdate ? "Review update" : "Check updates"}
        </Button>
      </Stack>

      <Snackbar
        open={Boolean(snack)}
        autoHideDuration={hasUpdate ? null : 5_000}
        onClose={() => setSnack("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity={hasUpdate ? "info" : update.error ? "error" : "success"}
          variant="filled"
          onClose={() => setSnack("")}
          action={
            hasUpdate ? (
              <Button color="inherit" size="small" onClick={() => setDialogOpen(true)}>
                View changes
              </Button>
            ) : update.appliedVersion ? (
              <Button color="inherit" size="small" onClick={() => window.location.reload()}>
                Reload
              </Button>
            ) : undefined
          }
        >
          {snack}
        </Alert>
      </Snackbar>

      <Dialog
        open={dialogOpen}
        onClose={() => !busy && setDialogOpen(false)}
        fullWidth
        maxWidth="sm"
        aria-labelledby="update-dialog-title"
      >
        <DialogTitle>Jianghu v{update.targetVersion} is available</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1.5}>
            <Typography variant="body2" color="text.secondary">
              Installed v{update.currentVersion} · Available v{update.targetVersion}
            </Typography>
            <Typography variant="subtitle2">What this update improves</Typography>
            <Typography variant="body2" color="text.secondary">{changeSummary}</Typography>
            {changeGroups.length ? (
              <>
                <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>
                  {changeGroups.map((group) => (
                    <Chip
                      key={group.category}
                      size="small"
                      variant="outlined"
                      label={group.changes.length > 1
                        ? group.category + " · " + group.changes.length
                        : group.category}
                    />
                  ))}
                </Stack>
                <Box>
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => setDetailsExpanded((expanded) => !expanded)}
                    aria-expanded={detailsExpanded}
                    sx={{ px: 0 }}
                  >
                    {detailsExpanded ? "Hide detailed changes" : "View all " + update.changelog.length + " changes"}
                  </Button>
                  <Collapse in={detailsExpanded} unmountOnExit>
                    <Stack spacing={1.5} sx={{ pt: 1 }}>
                      {changeGroups.map((group) => (
                        <Box key={group.category}>
                          <Typography variant="overline" color="text.secondary">
                            {group.category}
                          </Typography>
                          <List dense disablePadding>
                            {group.changes.map((change, index) => (
                              <ListItem key={group.category + change.title + index} disableGutters alignItems="flex-start">
                                <ListItemText
                                  primary={<Typography variant="body2" sx={{ fontWeight: 600 }}>{change.title}</Typography>}
                                  secondary={<Typography variant="body2" color="text.secondary">{change.description}</Typography>}
                                />
                              </ListItem>
                            ))}
                          </List>
                        </Box>
                      ))}
                    </Stack>
                  </Collapse>
                </Box>
              </>
            ) : (
              <Typography variant="body2" color="text.secondary">
                No player-facing release notes are available. This update cannot be installed until its changelog is published.
              </Typography>
            )}
            {update.blockedReason ? <Alert severity="warning">{update.blockedReason}</Alert> : null}
            {update.error ? <Alert severity="error">{update.error}</Alert> : null}
            {busy || update.applying ? (
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <CircularProgress size={18} />
                <Typography variant="body2">Applying approved update. Keep the local app running.</Typography>
              </Stack>
            ) : null}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button disabled={busy || update.applying} onClick={() => setDialogOpen(false)}>Later</Button>
          <Button
            variant="contained"
            disabled={busy || update.applying || !hasUpdate || Boolean(update.blockedReason) || !update.changelog.length}
            onClick={() => void request("apply")}
          >
            Update now
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
