"use client";

import { useEffect, useState } from "react";
import { Alert, Box, Button, Chip, Divider, FormControl, Grid, InputLabel, MenuItem, Paper, Select, Stack as MuiStack, Typography as MuiTypography } from "@mui/material";
import type { ComponentProps } from "react";
import { cosmeticCatalog, equipCosmetic, purchaseCosmetic, type AppearanceSlot, type Save } from "@/jianghu/engine";
import CharacterImageSlot from "@/components/CharacterImageSlot";
import { characterPartOptions, type CharacterPartSlot } from "@/jianghu/character-assets";
import { CHARACTER_RASTER_ASSET_MANIFEST } from "@/jianghu/character-raster-assets";
import { CULTIVATION_REALMS, FACTIONS, PLAYER_CLASSES, PROFESSIONS, SECTS, getAvailableClasses, getAvailableProfessions } from "@/jianghu/player-content";
import { playerContentProfileFromSave } from "@/jianghu/player-content-profile";

type ResponsiveValue = string | Record<string, string>;
function Stack({ justifyContent, alignItems, sx, ...props }: ComponentProps<typeof MuiStack> & { justifyContent?: ResponsiveValue; alignItems?: ResponsiveValue }) {
  return <MuiStack {...props} sx={{ ...(sx as object), ...(justifyContent ? { justifyContent } : {}), ...(alignItems ? { alignItems } : {}) }} />;
}
function Typography({ fontWeight, sx, ...props }: ComponentProps<typeof MuiTypography> & { fontWeight?: number }) {
  return <MuiTypography {...props} sx={{ ...(sx as object), ...(fontWeight !== undefined ? { fontWeight } : {}) }} />;
}

const slots: { id: AppearanceSlot; label: string; note: string }[] = [
  { id: "outfit", label: "Outfits", note: "Robes and travel clothing" },
  { id: "hair", label: "Hair", note: "Traditional and wandering styles" },
  { id: "accessory", label: "Accessories", note: "Hats, pendants, and keepsakes" },
  { id: "weapon", label: "Weapon finishes", note: "Appearance only; no combat modifiers" },
  { id: "title", label: "Titles", note: "The name shown beneath your character" },
  { id: "emote", label: "Emotes", note: "Your preferred social expression" },
];

export function CharacterPortrait({ save, size = 190 }: { save: Save; size?: number }) {
  return <CharacterImageSlot parts={save.appearance.parts} size={size} label={`Jianghu half-body portrait of ${save.name}`} view="half" />;
}

type UpdaterStatus = { available: boolean; currentVersion: string; targetVersion: string; checkedAt: string; applying: boolean; error?: string; blockedReason?: string };

export default function CharacterStudio({ save, onSaveChange, disabled = false }: { save: Save; onSaveChange: (save: Save) => void; disabled?: boolean }) {
  const [updaterStatus, setUpdaterStatus] = useState<UpdaterStatus | null>(null);
  const [updaterBusy, setUpdaterBusy] = useState(false);
  const [updaterMessage, setUpdaterMessage] = useState("");
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch("/api/local-updater", { cache: "no-store" });
        if (!response.ok) return;
        const status = await response.json() as UpdaterStatus;
        if (active) setUpdaterStatus(status);
      } catch {
        if (active) setUpdaterMessage("The local updater is not available in this session.");
      }
    };
    void refresh();
    const interval = window.setInterval(() => void refresh(), 4000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);
  const requestUpdaterAction = async (action: "check" | "apply") => {
    setUpdaterBusy(true);
    setUpdaterMessage(action === "check" ? "Checking GitHub for a release…" : "Sending update request to the local updater…");
    try {
      const response = await fetch("/api/local-updater", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error ?? "The updater request failed.");
      setUpdaterMessage(result.message ?? "Updater request accepted.");
    } catch (error) {
      setUpdaterMessage(error instanceof Error ? error.message : "The updater request failed.");
    } finally { setUpdaterBusy(false); }
  };
  const equipped = save.appearance.equipped;
  const title = cosmeticCatalog[equipped.title]?.name ?? "Wanderer";
  const playerClass = PLAYER_CLASSES.find((item) => item.id === save.classId);
  const professionNames = save.professionIds.map((id) => PROFESSIONS.find((item) => item.id === id)?.name).filter(Boolean);
  const sect = SECTS.find((item) => item.id === save.sectId);
  const faction = FACTIONS.find((item) => item.id === save.factionId);
  const realm = CULTIVATION_REALMS.find((item) => item.id === save.cultivationRealmId);
  const unlockProfile = playerContentProfileFromSave(save);
  const availableClasses = getAvailableClasses(unlockProfile);
  const availableProfessions = getAvailableProfessions(unlockProfile);
  const change = (id: string) => {
    const result = save.appearance.unlocked.includes(id) ? equipCosmetic(save, id) : purchaseCosmetic(save, id);
    if (result.ok) onSaveChange(result.save);
  };
  const editablePartSlots = characterPartOptions.flatMap((slot) => {
    if (["outfit", "hair", "accessory", "weapon"].includes(slot.id)) return [];
    const options = slot.options.filter((option) => Boolean(CHARACTER_RASTER_ASSET_MANIFEST[slot.id]?.[option.id]));
    return options.length > 1 && options.some((option) => option.id === save.appearance.parts[slot.id])
      ? [{ ...slot, options }]
      : [];
  });
  const changePart = (slot: CharacterPartSlot, id: string) => {
    const next = structuredClone(save);
    next.appearance.parts[slot] = id;
    onSaveChange(next);
  };

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="overline" color="primary.main">PLAYER IDENTITY</Typography>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "stretch", sm: "center" }} spacing={1.5}>
          <Box><Typography variant="h4" sx={{ mt: .5 }}>Character Creation</Typography><Typography color="text.secondary" sx={{ mt: .75 }}>Define your martial appearance and identity.</Typography></Box>
          <Button variant="outlined" size="small" disabled={updaterBusy} onClick={() => void requestUpdaterAction("check")}>{updaterBusy ? "Working…" : "Check for Updates"}</Button>
        </Stack>
      </Box>
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
          <Box><Typography variant="overline" color="primary.main">CANONICAL CHARACTER LOOK</Typography><Typography variant="h6">JH-PROTAGONIST-001</Typography></Box>
          <Chip size="small" variant="outlined" label="Design locked" color="success" />
        </Stack>
        <Grid container spacing={2} sx={{ alignItems: "center" }}>
          <Grid size={{ xs: 12, sm: 4 }}><CharacterImageSlot parts={save.appearance.parts} height={300} label={`Canonical full-body character reference for ${save.name}`} view="full" /></Grid>
          <Grid size={{ xs: 12, sm: 8 }}>
            <Typography variant="subtitle1" fontWeight={700}>The wandering martial artist</Typography>
            <Typography color="text.secondary" variant="body2" sx={{ mt: 0.5 }}>22-year-old East Asian man · lean athletic build · long black half-tied hair · calm, observant expression.</Typography>
            <Typography color="text.secondary" variant="body2" sx={{ mt: 1 }}>Ivory inner robe, charcoal travel robe, muted dark-red sash and black cloth boots. Premium wuxia manhwa linework with restrained Chinese ink-painting influence.</Typography>
            <Alert severity="info" variant="outlined" sx={{ mt: 1.5 }}>The visual specification is locked. Final modular artwork will replace the temporary preview when the asset pack is ready.</Alert>
          </Grid>
        </Grid>
      </Paper>
      {updaterStatus && <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
          <Box><Typography variant="subtitle2">Local updater</Typography><Typography variant="caption" color="text.secondary">Installed v{updaterStatus.currentVersion}{updaterStatus.available ? ` · Available v${updaterStatus.targetVersion}` : " · No update reported"}</Typography></Box>
          {updaterStatus.available && !updaterStatus.blockedReason && <Button size="small" variant="contained" disabled={updaterBusy || updaterStatus.applying} onClick={() => void requestUpdaterAction("apply")}>Install v{updaterStatus.targetVersion}</Button>}
        </Stack>
        {updaterStatus.blockedReason && <Alert severity="warning" sx={{ mt: 1 }}>{updaterStatus.blockedReason}</Alert>}
        {updaterStatus.error && <Alert severity="error" sx={{ mt: 1 }}>{updaterStatus.error}</Alert>}
        {updaterStatus.applying && <Alert severity="info" sx={{ mt: 1 }}>The update is being applied by the local updater.</Alert>}
      </Paper>}
      {updaterMessage && <Alert severity={updaterMessage.toLowerCase().includes("failed") || updaterMessage.toLowerCase().includes("not available") ? "warning" : "info"}>{updaterMessage}</Alert>}
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
        <Typography variant="overline" color="primary.main">Jianghu identity</Typography>
        <Grid container spacing={2} sx={{ mt: 0.25 }}>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Typography variant="caption" color="text.secondary">CLASS</Typography><Typography fontWeight={700}>{playerClass?.name ?? "Unassigned"}</Typography></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Typography variant="caption" color="text.secondary">PROFESSIONS</Typography><Typography fontWeight={700}>{professionNames.join(", ") || "None"}</Typography></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Typography variant="caption" color="text.secondary">SECT</Typography><Typography fontWeight={700}>{sect?.name ?? "Unaffiliated"}{save.sectRank ? " · " + save.sectRank : ""}</Typography></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Typography variant="caption" color="text.secondary">FACTION</Typography><Typography fontWeight={700}>{faction?.name ?? "Independent Jianghu"}</Typography><Typography variant="caption" color="text.secondary">Reputation {save.factionReputation[save.factionId] ?? 0}</Typography></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Typography variant="caption" color="text.secondary">CULTIVATION</Typography><Typography fontWeight={700}>{realm?.name ?? save.realm} · Stage {save.cultivationStage}</Typography></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Typography variant="caption" color="text.secondary">HERB KNOWLEDGE</Typography><Typography fontWeight={700}>{save.knownHerbs.length} discovered</Typography></Grid>
        </Grid>
      </Paper>
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
        <Typography variant="overline" color="primary.main">Paths currently available</Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>Unlocks are evaluated from saved quests, NPC trust, skills, cultivation, faction reputation and discovered herbs.</Typography>
        <Typography variant="subtitle2" sx={{ mt: 1.5, mb: 0.75 }}>Classes</Typography>
        <MuiStack direction="row" spacing={0.75} sx={{ flexWrap: "wrap" }}>
          {availableClasses.map((item) => <Chip key={item.id} size="small" variant="outlined" color={item.rarity === "legendary" ? "warning" : "default"} label={item.name} />)}
        </MuiStack>
        <Typography variant="subtitle2" sx={{ mt: 1.5, mb: 0.75 }}>Professions</Typography>
        <MuiStack direction="row" spacing={0.75} sx={{ flexWrap: "wrap" }}>
          {availableProfessions.map((item) => <Chip key={item.id} size="small" variant="outlined" color={item.rarity === "legendary" ? "warning" : "default"} label={item.name} />)}
        </MuiStack>
      </Paper>
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, textAlign: "center", height: "100%" }}>
            <CharacterImageSlot parts={save.appearance.parts} height={500} label={`Full-body image slot for ${save.name}`} view="full" />
            <Alert severity="info" variant="outlined" sx={{ mt: 1.5, textAlign: "left" }}>
              Character artwork will appear here when image assets are supplied.
            </Alert>
            <Typography variant="h5" sx={{ mt: 2 }}>{save.name}</Typography>
            <Chip label={title} color="primary" variant="outlined" sx={{ mt: 1 }}/>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{save.realm} · Level {save.level}</Typography>
            <Divider sx={{ my: 2 }}/>
            <Stack direction="row" justifyContent="space-between"><Typography variant="caption" color="text.secondary">Available coins</Typography><Typography fontWeight={700}>{save.coins}</Typography></Stack>
            <Stack direction="row" justifyContent="space-between" sx={{ mt: 1 }}><Typography variant="caption" color="text.secondary">Unlocked cosmetics</Typography><Typography fontWeight={700}>{save.appearance.unlocked.length}</Typography></Stack>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 7 }}>
          <Stack spacing={2}>
            {editablePartSlots.length > 0 && (
              <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
                <Typography variant="h6">Character details</Typography>
                <Typography variant="caption" color="text.secondary">Body, facial features and compatible equipment layers.</Typography>
                <Grid container spacing={1.5} sx={{ mt: 0.5 }}>
                  {editablePartSlots.map((slot) => (
                    <Grid key={slot.id} size={{ xs: 12, sm: 6 }}>
                      <FormControl fullWidth size="small">
                        <InputLabel id={`character-part-${slot.id}`}>{slot.label}</InputLabel>
                        <Select
                          labelId={`character-part-${slot.id}`}
                          label={slot.label}
                          value={save.appearance.parts[slot.id]}
                          disabled={disabled}
                          onChange={(event) => changePart(slot.id, event.target.value)}
                        >
                          {slot.options.map((option) => (
                            <MenuItem key={option.id} value={option.id}>{option.name}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                  ))}
                </Grid>
              </Paper>
            )}
            <Typography variant="overline" color="text.secondary">APPEARANCE</Typography>
            {slots.map((slot) => (
              <Paper key={slot.id} variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
                <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 1.5 }}>
                  <Box><Typography variant="h6">{slot.label}</Typography><Typography variant="caption" color="text.secondary">{slot.note}</Typography></Box>
                  <Chip size="small" variant="outlined" label={cosmeticCatalog[equipped[slot.id]]?.name ?? "Default"}/>
                </Stack>
                <Grid container spacing={1}>
                  {Object.entries(cosmeticCatalog).filter(([, item]) => item.slot === slot.id).map(([id, item]) => {
                    const owned = save.appearance.unlocked.includes(id);
                    const active = equipped[slot.id] === id;
                    return (
                      <Grid key={id} size={{ xs: 12, sm: 6 }}>
                        <Paper variant="outlined" sx={{ p: 1.5, height: "100%", borderColor: active ? "primary.main" : "divider", bgcolor: active ? "rgba(198,161,106,.08)" : "background.paper" }}>
                          <Stack direction="row" spacing={1.25} alignItems="center">
                            <Box sx={{ width: 34, height: 34, flex: "0 0 auto", borderRadius: 1, border: "1px solid rgba(255,255,255,.16)", background: `linear-gradient(145deg, ${item.accent}, ${item.tone})` }}/>
                            <Box sx={{ minWidth: 0, flex: 1 }}>
                              <Typography fontWeight={700}>{item.name}</Typography>
                              <Typography variant="caption" color="text.secondary">{item.description}</Typography>
                            </Box>
                          </Stack>
                          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1.25 }}>
                            <Typography variant="caption" color="text.secondary">{owned ? "Owned" : `${item.price} coins`}</Typography>
                            <Button size="small" disabled={disabled || active || (!owned && save.coins < item.price)} onClick={() => change(id)}>{active ? "Equipped" : owned ? `Equip ${item.name}` : `Unlock ${item.name}`}</Button>
                          </Stack>
                        </Paper>
                      </Grid>
                    );
                  })}
                </Grid>
              </Paper>
            ))}
          </Stack>
        </Grid>
      </Grid>
      {disabled && <Alert severity="info" variant="outlined">Appearance editing is paused while a shared campaign is active.</Alert>}
    </Stack>
  );
}
