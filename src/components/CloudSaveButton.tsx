"use client";

import { useEffect, useState } from "react";
import { Button, CircularProgress, Tooltip } from "@mui/material";
import { useSession } from "next-auth/react";
import type { Save } from "@/jianghu/engine";

type RemoteReference = { id: string; revision: number };

export default function CloudSaveButton({ enabled, save }: { enabled: boolean; save: Save }) {
  if (!enabled) return null;
  return <ConfiguredCloudSaveButton save={save} />;
}

function ConfiguredCloudSaveButton({ save }: { save: Save }) {
  const { data } = useSession();
  const [remote, setRemote] = useState<RemoteReference | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!data?.user?.id) return;
    let active = true;
    void fetch("/api/cloud/characters", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return null;
        return await response.json() as { characters: Array<{ id: string; name: string; revision: number }> };
      })
      .then((result) => {
        if (!active || !result) return;
        const existing = result.characters.find((character) => character.name === save.name);
        if (existing) setRemote({ id: existing.id, revision: existing.revision });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [data?.user?.id, save.name]);

  if (!data?.user) return null;

  const sync = async () => {
    setBusy(true);
    setMessage("");
    try {
      const response = remote
        ? await fetch(`/api/cloud/characters/${remote.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ save, expectedRevision: remote.revision }),
          })
        : await fetch("/api/cloud/characters", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ save }),
          });
      const result = await response.json() as { id?: string; revision?: number; error?: string };
      if (!response.ok || !result.id || !result.revision) {
        setMessage(result.error ?? "Cloud save failed.");
        return;
      }
      const next = { id: result.id, revision: result.revision };
      setRemote(next);
      setMessage("Cloud save synchronized.");
    } catch {
      setMessage("Cloud service unavailable. Your local save is unchanged.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Tooltip title={message || "Save this character to your account"}>
      <span>
        <Button size="small" variant="outlined" disabled={busy} onClick={() => void sync()}>
          {busy ? <CircularProgress size={16} /> : remote ? "Sync cloud" : "Upload save"}
        </Button>
      </span>
    </Tooltip>
  );
}
