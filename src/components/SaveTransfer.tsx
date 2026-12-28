"use client";

import { useState, type ChangeEvent } from "react";
import { Alert, Button, Stack, Typography } from "@mui/material";
import { useLocale } from "@/i18n/locale";

export function SaveTransfer() {
  const { t } = useLocale();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function exportSave() {
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/save/export", { cache: "no-store" });
      if (!response.ok) throw new Error(t("Save export failed."));
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "atom-save.sqlite";
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage(t("Save exported. Keep the file somewhere separate from the Atom data folder."));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("Save export failed."));
    } finally {
      setBusy(false);
    }
  }

  async function importSave(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!window.confirm(t("Importing replaces the current Atom save. A safety backup will be created first. Continue?"))) {
      return;
    }

    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const form = new FormData();
      form.set("save", file);
      const response = await fetch("/api/save/import", { method: "POST", body: form });
      const payload = await response.json() as { error?: string; imported?: boolean };
      if (!response.ok || !payload.imported) {
        throw new Error(payload.error ?? t("Save import failed."));
      }
      setMessage(t("Save imported. Reload the application to refresh the current screen."));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("Save import failed."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack spacing={1.5}>
      <Typography color="text.secondary" variant="body2">
        {t("Export a complete SQLite save or replace the current save from a previously exported Atom file. Import validates the database and creates a rollback backup first.")}
      </Typography>
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
        <Button variant="outlined" onClick={exportSave} disabled={busy}>
          {t("Export save")}
        </Button>
        <Button component="label" variant="contained" disabled={busy}>
          {t("Import save")}
          <input
            hidden
            type="file"
            accept=".sqlite,.db,application/vnd.sqlite3,application/x-sqlite3"
            onChange={importSave}
          />
        </Button>
      </Stack>
      {message ? <Alert severity="success">{message}</Alert> : null}
      {error ? <Alert severity="error">{error}</Alert> : null}
    </Stack>
  );
}
