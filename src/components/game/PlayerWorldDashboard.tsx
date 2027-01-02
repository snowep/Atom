"use client";

import { useEffect, useState } from "react";
import {
  Alert, Button, Card, CardContent, Chip, Divider, FormControl, InputLabel,
  MenuItem, Select, Stack, TextField, Typography,
} from "@mui/material";
import type { CharacterRecord } from "@/game/character/types";
import { EncounterPanel } from "@/components/game/EncounterPanel";
import { EconomyPanel } from "@/components/game/EconomyPanel";
import type { PlayerWorldSnapshot } from "@/server/game/player-world";
import { useLocale } from "@/i18n/locale";

type Props = { characters: CharacterRecord[]; initialSnapshot: PlayerWorldSnapshot };
type ApiResponse = { snapshot?: PlayerWorldSnapshot; reply?: string; error?: string };
type ConnectionState = "connecting" | "live" | "reconnecting";

export function PlayerWorldDashboard({ characters, initialSnapshot }: Props) {
  const { t } = useLocale();
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [characterId, setCharacterId] = useState(initialSnapshot.player.characterId);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [reply, setReply] = useState("");
  const [dialogueDrafts, setDialogueDrafts] = useState<Record<string, string>>({});
  const [connectionState, setConnectionState] = useState<ConnectionState>("connecting");

  useEffect(() => {
    const source = new EventSource("/api/player-world/stream?characterId=" + encodeURIComponent(characterId));
    source.onopen = () => setConnectionState("live");
    source.onerror = () => setConnectionState("reconnecting");
    source.addEventListener("player-world-update", (event) => {
      try {
        const payload = JSON.parse((event as MessageEvent<string>).data) as ApiResponse;
        if (payload.snapshot) {
          setSnapshot(payload.snapshot);
          setConnectionState("live");
        }
      } catch {
        setConnectionState("reconnecting");
      }
    });
    source.addEventListener("stream-error", () => setConnectionState("reconnecting"));
    return () => source.close();
  }, [characterId]);

  async function request(path: string, body?: Record<string, unknown>): Promise<boolean> {
    setBusy(path);
    setError("");
    let succeeded = false;
    try {
      const response = await fetch(path, body ? {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, characterId }),
      } : { cache: "no-store" });
      const result = await response.json() as ApiResponse;
      if (!response.ok || !result.snapshot) throw new Error(result.error ?? t("The action could not be completed."));
      setSnapshot(result.snapshot);
      if (result.reply) setReply(result.reply);
      succeeded = true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("The action could not be completed."));
    } finally {
      setBusy("");
    }
    return succeeded;
  }

  async function sendDialogue(npcId: string) {
    const text = (dialogueDrafts[npcId] ?? "").trim();
    if (!text) return;
    const succeeded = await request("/api/player-world/dialogue", { npcId, text });
    if (succeeded) setDialogueDrafts((current) => ({ ...current, [npcId]: "" }));
  }

  async function selectCharacter(nextId: string) {
    setBusy("character");
    setError("");
    setReply("");
    setDialogueDrafts({});
    try {
      const response = await fetch("/api/player-world?characterId=" + encodeURIComponent(nextId), { cache: "no-store" });
      const result = await response.json() as ApiResponse;
      if (!response.ok || !result.snapshot) throw new Error(result.error ?? t("Character world state could not be loaded."));
      setSnapshot(result.snapshot);
      setCharacterId(nextId);
      setConnectionState("connecting");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("Character world state could not be loaded."));
    } finally {
      setBusy("");
    }
  }

  const currentLocation = snapshot.locations.find((location) => location.id === snapshot.player.locationId);
  const connectionLabel = connectionState === "live"
    ? t("World live")
    : connectionState === "connecting" ? t("Connecting…") : t("Reconnecting…");

  return (
    <Stack spacing={3}>
      <Card variant="outlined">
        <CardContent>
          <Stack spacing={2}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
              <Stack spacing={0.5}>
                <Typography variant="overline" color="text.secondary">{t("M3 · First playable")}</Typography>
                <Typography variant="h4" component="h1">{snapshot.player.locationName}</Typography>
                <Typography color="text.secondary">{snapshot.player.characterName} · {snapshot.world.clockLabel}</Typography>
              </Stack>
              <FormControl size="small" sx={{ minWidth: 220 }}>
                <InputLabel id="play-character-label">{t("Character")}</InputLabel>
                <Select labelId="play-character-label" label="Character" value={characterId} disabled={Boolean(busy)} onChange={(event) => void selectCharacter(event.target.value)}>
                  {characters.map((character) => <MenuItem key={character.id} value={character.id}>{character.name}</MenuItem>)}
                </Select>
              </FormControl>
            </Stack>
            <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
              <Chip label={snapshot.player.currency + " " + t("copper")} color="warning" variant="outlined" />
              <Chip label={t("Day") + " " + (Math.floor(snapshot.world.clockHour / 24) + 1)} />
              <Chip label={snapshot.npcs.length + " " + t("people nearby")} />
              <Chip label={snapshot.quests.filter((quest) => quest.status === "active").length + " " + t("active quests")} />
              <Chip size="small" color={connectionState === "live" ? "success" : "default"} variant="outlined" label={connectionLabel} />
            </Stack>
            {currentLocation ? <Typography color="text.secondary">{currentLocation.description}</Typography> : null}
            {connectionState === "reconnecting" ? (
              <Alert severity="warning">{t("Live world updates are reconnecting. Your last loaded state remains available.")}</Alert>
            ) : null}
            {busy ? <Alert severity="info">{t("Saving your action and refreshing the world state…")}</Alert> : null}
            {error ? <Alert severity="error">{error}</Alert> : null}
            {reply ? <Alert severity="info">{reply}</Alert> : null}
          </Stack>
        </CardContent>
      </Card>

      <Stack spacing={2}>
        <Typography variant="h5" component="h2">{t("Travel")}</Typography>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} useFlexGap sx={{ flexWrap: "wrap" }}>
          {snapshot.locations.filter((location) => location.connected).map((location) => (
            <Card key={location.id} variant="outlined" sx={{ flex: "1 1 220px" }}>
              <CardContent>
                <Stack spacing={1}>
                  <Typography variant="h6">{location.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{location.region} · {location.category}</Typography>
                  <Typography variant="body2">{location.description}</Typography>
                  <Button variant="outlined" disabled={Boolean(busy)} onClick={() => void request("/api/player-world/travel", { destinationId: location.id })}>
                    {t("Travel · 2 hours")}
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          ))}
          {snapshot.locations.every((location) => !location.connected) ? <Typography color="text.secondary">{t("No connected routes.")}</Typography> : null}
        </Stack>
      </Stack>

      <Stack spacing={2}>
        <Typography variant="h5" component="h2">{t("People nearby")}</Typography>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} useFlexGap sx={{ flexWrap: "wrap" }}>
          {snapshot.npcs.map((npc) => (
            <Card key={npc.id} variant="outlined" sx={{ flex: "1 1 260px" }}>
              <CardContent>
                <Stack spacing={1}>
                  <Typography variant="h6">{npc.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{npc.profession} · {npc.activity}</Typography>
                  <Stack direction="row" spacing={1}>
                    <Chip size="small" label={t("Affinity") + " " + npc.affinity} />
                    <Chip size="small" label={t("Trust") + " " + npc.trust} />
                  </Stack>
                  {npc.dialogueHistory.length > 0 ? (
                    <Stack spacing={1} sx={{ maxHeight: 260, overflowY: "auto", py: 0.5 }}>
                      {npc.dialogueHistory.slice(-8).map((turn) => (
                        <Stack key={turn.createdAt + ":" + turn.nodeId} spacing={0.25}>
                          <Typography variant="caption" color="text.secondary">{snapshot.player.characterName}</Typography>
                          <Typography variant="body2">{turn.playerInput}</Typography>
                          <Typography variant="caption" color="text.secondary">{npc.name}</Typography>
                          <Typography variant="body2">{turn.npcResponse}</Typography>
                        </Stack>
                      ))}
                    </Stack>
                  ) : null}
                  <TextField
                    size="small"
                    fullWidth
                    multiline
                    maxRows={3}
                    label={t("Say something")}
                    placeholder={t("Write to this character…")}
                    value={dialogueDrafts[npc.id] ?? ""}
                    disabled={Boolean(busy)}
                    onChange={(event) => setDialogueDrafts((current) => ({ ...current, [npc.id]: event.target.value }))}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        void sendDialogue(npc.id);
                      }
                    }}
                  />
                  <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                    <Chip
                      size="small"
                      clickable
                      label={t("What work do you have?")}
                      onClick={() => setDialogueDrafts((current) => ({ ...current, [npc.id]: t("What work do you have?") }))}
                    />
                    <Chip
                      size="small"
                      clickable
                      label={t("Tell me about yourself")}
                      onClick={() => setDialogueDrafts((current) => ({ ...current, [npc.id]: t("Who are you?") }))}
                    />
                    <Chip
                      size="small"
                      clickable
                      label={t("What is happening nearby?")}
                      onClick={() => setDialogueDrafts((current) => ({ ...current, [npc.id]: t("What is happening nearby?") }))}
                    />
                  </Stack>
                  <Button
                    variant="contained"
                    disabled={Boolean(busy) || !(dialogueDrafts[npc.id] ?? "").trim()}
                    onClick={() => void sendDialogue(npc.id)}
                  >
                    {t("Send")}
                  </Button>
                  <Divider />
                  {npc.dialogueOptions.map((option) => (
                    <Button key={option.id} variant="outlined" disabled={Boolean(busy)} onClick={() => void request("/api/player-world/interact", { npcId: npc.id, choiceId: option.id })}>
                      {option.label}
                    </Button>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          ))}
          {snapshot.npcs.length === 0 ? <Typography color="text.secondary">{t("No one is nearby. Try another location.")}</Typography> : null}
        </Stack>
      </Stack>

      <Stack spacing={2}>
        <Typography variant="h5" component="h2">{t("Gathering")}</Typography>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} useFlexGap sx={{ flexWrap: "wrap" }}>
          {(currentLocation?.resources ?? []).map((resource) => (
            <Card key={resource.resourceId} variant="outlined" sx={{ flex: "1 1 220px" }}>
              <CardContent>
                <Stack spacing={1}>
                  <Typography variant="h6">{resource.resourceId.replace(/-/g, " ")}</Typography>
                  <Typography color="text.secondary" variant="body2">{t("Available:")} {resource.quantity} / {resource.capacity}</Typography>
                  <Button variant="contained" disabled={Boolean(busy) || resource.quantity < 1} onClick={() => void request("/api/player-world/gather", { resourceId: resource.resourceId, quantity: 1 })}>
                    {t("Gather 1 · 1 hour")}
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          ))}
          {(currentLocation?.resources.length ?? 0) === 0 ? <Typography color="text.secondary">{t("No gatherable resource nodes here.")}</Typography> : null}
        </Stack>
      </Stack>

      <Stack spacing={2}>
        <Typography variant="h5" component="h2">{t("Quests")}</Typography>
        {snapshot.quests.map((quest) => (
          <Card key={quest.id} variant="outlined">
            <CardContent>
              <Stack spacing={1}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
                  <Typography variant="h6">{quest.title}</Typography>
                  <Chip label={quest.status} color={quest.status === "completed" ? "success" : "default"} />
                  <Chip label={t("Definition v") + quest.version} size="small" variant="outlined" />
                </Stack>
                <Typography>{quest.description}</Typography>
                <Typography variant="body2" color="text.secondary">{t("Objective:")} {quest.objectiveType} · {t("Progress:")} {quest.progress} / {quest.goal} · {t("Reward:")} {quest.rewardCurrency} {t("copper")} · {quest.rewardExperience} XP</Typography>
                {quest.failureReason ? <Typography variant="caption" color="error">{t("Failed:")} {quest.failureReason === "deadline-expired" ? t("deadline expired") : quest.failureReason}</Typography> : null}
              </Stack>
            </CardContent>
          </Card>
        ))}
        {snapshot.quests.length === 0 ? <Typography color="text.secondary">{t("No quests accepted. Speak with Li Xue in Kaifeng to find work.")}</Typography> : null}
      </Stack>

      <Stack spacing={2}>
        <Typography variant="h5" component="h2">{t("Inventory")}</Typography>
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
          {snapshot.inventory.items.map((item) => <Chip key={item.id} label={item.item.name + " × " + item.quantity} variant="outlined" />)}
          {snapshot.inventory.items.length === 0 ? <Typography color="text.secondary">{t("Your inventory is empty.")}</Typography> : null}
        </Stack>
      </Stack>

      <EconomyPanel key={characterId + ":" + snapshot.player.locationId} characterId={characterId} locationId={snapshot.player.locationId} onRefresh={() => void request("/api/player-world?characterId=" + encodeURIComponent(characterId))} />
      <EncounterPanel key={characterId} characterId={characterId} locationId={snapshot.player.locationId} onRefresh={() => void request("/api/player-world?characterId=" + encodeURIComponent(characterId))} />
    </Stack>
  );
}
