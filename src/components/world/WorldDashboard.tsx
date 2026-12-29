"use client";

import { useEffect, useState } from "react";
import {
  Alert, Button, Card, CardContent, Chip, Divider, Stack, Typography,
} from "@mui/material";
import type { WorldSnapshot } from "@/game/world/types";
import { useLocale } from "@/i18n/locale";

type Props = { initialWorld: WorldSnapshot };
type ApiResponse = { world?: WorldSnapshot; error?: string };
type ConnectionState = "connecting" | "live" | "reconnecting";

function formatClock(hour: number): string {
  return "Day " + (Math.floor(hour / 24) + 1) + " · " + String(hour % 24).padStart(2, "0") + ":00";
}

function formatTimestamp(value: string): string {
  return value.slice(0, 16).replace("T", " ") + " UTC";
}

export function WorldDashboard({ initialWorld }: Props) {
  const { t } = useLocale();
  const [world, setWorld] = useState(initialWorld);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [connectionState, setConnectionState] = useState<ConnectionState>("connecting");
  const npcNames = new Map(world.npcs.map((npc) => [npc.id, npc.name]));

  useEffect(() => {
    const source = new EventSource("/api/world/stream");
    source.onopen = () => setConnectionState("live");
    source.onerror = () => setConnectionState("reconnecting");
    source.addEventListener("world-update", (event) => {
      try {
        const payload = JSON.parse((event as MessageEvent<string>).data) as ApiResponse;
        if (payload.world) {
          setWorld(payload.world);
          setConnectionState("live");
        }
      } catch {
        setConnectionState("reconnecting");
      }
    });
    source.addEventListener("stream-error", () => setConnectionState("reconnecting"));
    return () => source.close();
  }, []);

  async function advanceWorld() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/world/advance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hours: 6 }),
      });
      const result = await response.json() as ApiResponse;
      if (!response.ok || !result.world) {
        throw new Error(result.error ?? "The world could not be advanced.");
      }
      setWorld(result.world);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The world could not be advanced.");
    } finally {
      setBusy(false);
    }
  }

  const connectionLabel = connectionState === "live"
    ? t("Live updates")
    : connectionState === "connecting" ? t("Connecting…") : t("Reconnecting…");

  return (
    <Stack spacing={3}>
      <Card variant="outlined">
        <CardContent>
          <Stack spacing={2}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
              <Stack spacing={0.5}>
                <Typography variant="h5" component="h2">{world.world.name}</Typography>
                <Typography color="text.secondary">
                  {world.world.clockLabel} · deterministic simulation v{world.world.simulationVersion}
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
                <Chip size="small" color={connectionState === "live" ? "success" : "default"} variant="outlined" label={connectionLabel} />
                <Button variant="contained" onClick={advanceWorld} disabled={busy}>
                  {busy ? t("Simulating…") : t("Advance 6 world hours")}
                </Button>
              </Stack>
            </Stack>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
              <Chip label={world.locations.length + " " + t("locations")} />
              <Chip label={world.npcs.length + " " + t("autonomous NPCs")} />
              <Chip label={world.factions.length + " " + t("factions")} />
              <Chip label={world.relationships.length + " " + t("relationships")} />
              <Chip label={t("Offline cap") + ": " + world.world.offlineProgressionCapHours + "h"} variant="outlined" />
            </Stack>
            <Typography variant="caption" color="text.secondary">
              {t("Last simulated")}: {formatTimestamp(world.world.lastSimulatedAt)}. {t("Atom advances up to 72 elapsed hours after restart; excess offline time is skipped to keep catch-up bounded. This view refreshes when the saved world changes.")}
            </Typography>
            {connectionState === "reconnecting" ? (
              <Alert severity="warning">{t("Live updates are reconnecting. The last loaded world state remains visible.")}</Alert>
            ) : null}
            {error ? <Alert severity="error">{error}</Alert> : null}
          </Stack>
        </CardContent>
      </Card>

      <Stack spacing={2}>
        <Typography variant="h5" component="h2">{t("Locations and resources")}</Typography>
        <Stack direction={{ xs: "column", lg: "row" }} spacing={2}>
          {world.locations.map((location) => (
            <Card key={location.id} variant="outlined" sx={{ flex: "1 1 240px" }}>
              <CardContent>
                <Stack spacing={1}>
                  <Typography variant="h6">{location.name}</Typography>
                  <Typography variant="caption" color="text.secondary">{location.category} · {location.region}</Typography>
                  <Typography variant="body2">{location.description}</Typography>
                  <Chip size="small" variant="outlined" sx={{ alignSelf: "flex-start" }} label={location.state.environment.weather + " · " + location.state.environment.temperatureC + "°C"} />
                  <Divider />
                  {location.resources.map((resource) => (
                    <Stack key={resource.resourceId} direction="row" sx={{ justifyContent: "space-between" }}>
                      <Typography variant="body2">{resource.resourceId.replace(/-/g, " ")}</Typography>
                      <Typography variant="body2" color="text.secondary">{resource.quantity}/{resource.capacity}</Typography>
                    </Stack>
                  ))}
                  {location.resources.length === 0 ? <Typography variant="body2" color="text.secondary">{t("No tracked resource nodes.")}</Typography> : null}
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      </Stack>

      <Stack spacing={2}>
        <Typography variant="h5" component="h2">{t("People living in the world")}</Typography>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} useFlexGap sx={{ flexWrap: "wrap" }}>
          {world.npcs.map((npc) => (
            <Card key={npc.id} variant="outlined" sx={{ flex: "1 1 250px" }}>
              <CardContent>
                <Stack spacing={1}>
                  <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "center" }}>
                    <Typography variant="h6">{npc.name}</Typography>
                    <Chip size="small" label={npc.profession} />
                  </Stack>
                  <Typography variant="body2" color="text.secondary">{npc.activity}</Typography>
                  <Typography variant="body2">{t("Location:")} {npc.locationName}</Typography>
                  <Typography variant="body2">{t("Goal:")} {npc.state.goal.description}</Typography>
                  <Typography variant="body2">{t("Fatigue")} {npc.state.needs.fatigue}/100 · {t("Hunger")} {npc.state.needs.hunger}/100 · {t("Qi")} {npc.state.needs.qi}/100</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {t("Profession")} {npc.state.skills.profession} · {t("Martial")} {npc.state.skills.martial} · {t("Memories")} {npc.memoryCount}
                  </Typography>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      </Stack>

      <Stack direction={{ xs: "column", lg: "row" }} spacing={2}>
        <Card variant="outlined" sx={{ flex: "1 1 320px" }}>
          <CardContent>
            <Stack spacing={1}>
              <Typography variant="h6">{t("Factions and sects")}</Typography>
              {world.factions.map((faction) => (
                <Stack key={faction.id} spacing={0.25}>
                  <Typography sx={{ fontWeight: 700 }}>{faction.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{faction.type} · {t("Influence")} {faction.state.influence} · {t("Treasury")} {faction.state.treasury}</Typography>
                  <Typography variant="caption" color="text.secondary">{faction.state.doctrine}</Typography>
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>
        <Card variant="outlined" sx={{ flex: "1 1 320px" }}>
          <CardContent>
            <Stack spacing={1}>
              <Typography variant="h6">{t("NPC relationships")}</Typography>
              {world.relationships.map((relationship, index) => (
                <Typography key={relationship.fromNpcId + ":" + relationship.toNpcId + ":" + String(index)} variant="body2">
                  {npcNames.get(relationship.fromNpcId) ?? relationship.fromNpcId} → {npcNames.get(relationship.toNpcId) ?? relationship.toNpcId}: affinity {relationship.affinity}, trust {relationship.trust}
                </Typography>
              ))}
              {world.relationships.length === 0 ? <Typography variant="body2" color="text.secondary">{t("Relationships form through shared social activity.")}</Typography> : null}
            </Stack>
          </CardContent>
        </Card>
      </Stack>

      <Card variant="outlined">
        <CardContent>
          <Stack spacing={1}>
            <Typography variant="h6">{t("Local market")}</Typography>
            {world.markets.map((market) => (
              <Stack key={market.locationId + ":" + market.itemId} direction="row" spacing={2} sx={{ justifyContent: "space-between" }}>
                <Typography variant="body2">{market.itemId.replace(/-/g, " ")} · {world.locations.find((location) => location.id === market.locationId)?.name ?? market.locationId}</Typography>
                <Typography variant="body2" sx={{ whiteSpace: "nowrap" }}>{t("Stock")} {market.stock} · {market.currentPrice} {t("coins")}</Typography>
              </Stack>
            ))}
          </Stack>
        </CardContent>
      </Card>

      <Card variant="outlined">
        <CardContent>
          <Stack spacing={1}>
            <Typography variant="h6">{t("Recent world events")}</Typography>
            {world.events.map((event) => (
              <Stack key={event.id} spacing={0.25}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                  <Typography sx={{ fontWeight: 700 }}>{event.title}</Typography>
                  <Chip size="small" variant="outlined" label={formatClock(event.clockHour)} />
                </Stack>
                <Typography variant="body2" color="text.secondary">{event.description}</Typography>
                <Divider />
              </Stack>
            ))}
            {world.events.length === 0 ? <Typography variant="body2" color="text.secondary">{t("No world events recorded yet.")}</Typography> : null}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
