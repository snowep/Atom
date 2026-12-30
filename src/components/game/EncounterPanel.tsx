"use client";

import { useEffect, useRef, useState } from "react";
import { Alert, Button, Card, CardContent, Chip, Divider, LinearProgress, Stack, Typography } from "@mui/material";
import type { EncounterSnapshot } from "@/server/game/encounters";

type Props = { characterId: string; locationId: string; onRefresh: () => void };
type ResponseBody = { encounter?: EncounterSnapshot | null; error?: string };
type RecoveryResponse = { currencyPenalty?: number; error?: string };

export function EncounterPanel({ characterId, locationId, onRefresh }: Props) {
  const [encounter, setEncounter] = useState<EncounterSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const interactionStarted = useRef(false);

  async function send(path: string, body: Record<string, string>) {
    interactionStarted.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json() as ResponseBody;
      if (!response.ok || !result.encounter) throw new Error(result.error ?? "Encounter action failed.");
      setEncounter(result.encounter);
      onRefresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Encounter action failed.");
    } finally {
      setBusy(false);
    }
  }

  async function recoverFromDefeat() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/characters/" + encodeURIComponent(characterId) + "/health", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "defeat-recovery" }),
      });
      const result = await response.json() as RecoveryResponse;
      if (!response.ok) throw new Error(result.error ?? "Defeat recovery failed.");
      setEncounter(null);
      onRefresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Defeat recovery failed.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/encounters?characterId=" + encodeURIComponent(characterId), { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as ResponseBody;
        if (!response.ok) throw new Error(result.error ?? "Encounter state could not be loaded.");
        if (!cancelled && !interactionStarted.current) setEncounter(result.encounter ?? null);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "Encounter state could not be loaded.");
      });
    return () => { cancelled = true; };
  }, [characterId]);

  const active = encounter?.status === "active";
  const finished = encounter?.status === "victory" || encounter?.status === "defeat";

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack spacing={2}>
          <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1 }}>
            <Stack spacing={0.5}>
              <Typography variant="overline" color="text.secondary">M3 · Turn-based combat</Typography>
              <Typography variant="h5" component="h2">Encounters</Typography>
            </Stack>
            {active ? <Chip color="warning" label={"Round " + encounter.round + " · " + encounter.activeActor + " turn"} /> : null}
            {finished ? <Chip color={encounter.status === "victory" ? "success" : "error"} label={encounter.status} /> : null}
          </Stack>
          {error ? <Alert severity="error">{error}</Alert> : null}
          {!encounter && ["loc-bamboo-grove", "loc-jade-river", "loc-azure-peak"].includes(locationId) ? (
            <>
              <Typography color="text.secondary">A hostile threat has been sighted nearby. Equip a main-hand weapon before engaging.</Typography>
              <Button variant="contained" disabled={busy} onClick={() => void send("/api/encounters", { characterId })}>
                {busy ? "Preparing encounter…" : "Challenge the local threat"}
              </Button>
            </>
          ) : null}
          {!encounter && !["loc-bamboo-grove", "loc-jade-river", "loc-azure-peak"].includes(locationId) ? (
            <Typography color="text.secondary">No hostile encounter is available at this location.</Typography>
          ) : null}
          {encounter ? (
            <>
              <Stack spacing={1}>
                <Typography variant="h6">{encounter.enemy.name}</Typography>
                <Stack direction="row" sx={{ justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Opponent vitality</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{encounter.enemy.hitPoints} / {encounter.enemy.maxHitPoints}</Typography>
                </Stack>
                <LinearProgress variant="determinate" value={100 * encounter.enemy.hitPoints / encounter.enemy.maxHitPoints} color={encounter.enemy.hitPoints <= 4 ? "error" : "warning"} />
                <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                  <Chip size="small" label={"Defense " + encounter.enemy.armorClass} />
                  <Chip size="small" label={"Initiative " + encounter.initiative.enemy} />
                </Stack>
              </Stack>
              <Divider />
              <Stack spacing={1}>
                <Typography variant="h6">{encounter.player.name}</Typography>
                <Stack direction="row" sx={{ justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Your vitality</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{encounter.player.hitPoints} / {encounter.player.maxHitPoints}</Typography>
                </Stack>
                <LinearProgress variant="determinate" value={100 * encounter.player.hitPoints / encounter.player.maxHitPoints} color={encounter.player.hitPoints <= encounter.player.maxHitPoints / 3 ? "error" : "success"} />
                <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                  <Chip size="small" label={"Defense " + encounter.player.armorClass} />
                  <Chip size="small" label={encounter.player.weaponName} />
                  <Chip size="small" label={"Initiative " + encounter.initiative.player} />
                </Stack>
              </Stack>
              {active ? (
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                  <Button variant="contained" disabled={busy || encounter.activeActor !== "player" || !encounter.player.actionAvailable} onClick={() => void send("/api/encounters/attack", { characterId, actionId: crypto.randomUUID() })}>
                    Attack with {encounter.player.weaponName}
                  </Button>
                  <Button variant="outlined" disabled={busy || encounter.activeActor !== "player"} onClick={() => void send("/api/encounters/end-turn", { characterId, actionId: crypto.randomUUID() })}>
                    End turn
                  </Button>
                </Stack>
              ) : null}
              {finished ? (
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                  {encounter.status === "victory" ? <Button variant="outlined" disabled={busy} onClick={() => void send("/api/encounters", { characterId })}>Challenge another local threat</Button> : null}
                  {encounter.status === "defeat" ? <Button variant="contained" color="warning" disabled={busy} onClick={() => void recoverFromDefeat()}>Recover in Kaifeng · 10% copper penalty</Button> : null}
                </Stack>
              ) : null}
              {finished ? (
                <Alert severity={encounter.status === "victory" ? "success" : "error"}>
                  {encounter.status === "victory" ? "You won and received " + encounter.rewardCurrency + " copper and " + encounter.rewardExperience + " XP." : "You were defeated. Recover before entering another fight."}
                </Alert>
              ) : null}
              <Divider />
              <Typography variant="subtitle2">Combat log</Typography>
              <Stack spacing={0.75} sx={{ maxHeight: 260, overflowY: "auto" }}>
                {encounter.log.slice().reverse().map((entry) => (
                  <Typography key={entry.id} variant="body2" color={entry.actor === "system" ? "text.secondary" : "text.primary"}>
                    <strong>R{entry.round} · {entry.actor}:</strong> {entry.text}
                  </Typography>
                ))}
              </Stack>
            </>
          ) : null}
        </Stack>
      </CardContent>
    </Card>
  );
}
