"use client";

import { useCallback, useRef, useState, type ComponentProps } from "react";
import { Alert, Box, Button, Chip, Divider, Grid, Paper, Stack as MuiStack, Typography as MuiTypography } from "@mui/material";
import { cosmeticCatalog, equipCosmetic, purchaseCosmetic, type AppearanceSlot, type Save } from "@/jianghu/engine";
import CharacterAssetCanvas, { type CharacterSpriteView } from "@/components/CharacterAssetCanvas";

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
  return <CharacterAssetCanvas parts={save.appearance.parts} size={size} label={`Jianghu sprite portrait of ${save.name}`} />;
}

export default function CharacterStudio({ save, onSaveChange, disabled = false }: { save: Save; onSaveChange: (save: Save) => void; disabled?: boolean }) {
  const portraitCanvas = useRef<HTMLCanvasElement | null>(null);
  const [spriteView, setSpriteView] = useState<CharacterSpriteView>("front");
  const setPortraitCanvas = useCallback((canvas: HTMLCanvasElement | null) => { portraitCanvas.current = canvas; }, []);
  const exportPortrait = () => {
    const canvas = portraitCanvas.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${save.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") || "jianghu-character"}-${spriteView}.png`;
      anchor.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  };
  const equipped = save.appearance.equipped;
  const title = cosmeticCatalog[equipped.title]?.name ?? "Wanderer";
  const change = (id: string) => {
    const result = save.appearance.unlocked.includes(id) ? equipCosmetic(save, id) : purchaseCosmetic(save, id);
    if (result.ok) onSaveChange(result.save);
  };

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="overline" color="primary.main">PLAYER IDENTITY</Typography>
        <Typography variant="h4" sx={{ mt: .5 }}>Character Studio</Typography>
        <Typography color="text.secondary" sx={{ mt: .75 }}>
          Build your Jianghu identity from the supplied transparent sprite atlas. The atlas is the source artwork for character previews and exports.
        </Typography>
      </Box>
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, textAlign: "center", height: "100%" }}>
            <CharacterAssetCanvas
              parts={save.appearance.parts}
              size={210}
              label={`Sprite atlas character view of ${save.name}`}
              view={spriteView}
              onCanvasReady={setPortraitCanvas}
            />
            <Stack direction="row" spacing={0.75} justifyContent="center" sx={{ mt: 1.5, flexWrap: "wrap" }}>
              {([
                ["front", "Front"],
                ["heads", "Head studies"],
                ["atlas", "Full atlas"],
              ] as const).map(([view, label]) => (
                <Button
                  key={view}
                  size="small"
                  variant={spriteView === view ? "contained" : "outlined"}
                  aria-pressed={spriteView === view}
                  onClick={() => setSpriteView(view)}
                  disabled={disabled || spriteView === view}
                >
                  {label}
                </Button>
              ))}
            </Stack>
            <Button fullWidth size="small" variant="outlined" sx={{ mt: 1.5 }} onClick={exportPortrait} disabled={disabled}>Export sprite PNG</Button>
            <Typography variant="h5" sx={{ mt: 2 }}>{save.name}</Typography>
            <Chip label={title} color="primary" variant="outlined" sx={{ mt: 1 }}/>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{save.realm} · Level {save.level}</Typography>
            <Divider sx={{ my: 2 }}/>
            <Stack direction="row" justifyContent="space-between"><Typography variant="caption" color="text.secondary">Available coins</Typography><Typography fontWeight={700}>{save.coins}</Typography></Stack>
            <Stack direction="row" justifyContent="space-between" sx={{ mt: 1 }}><Typography variant="caption" color="text.secondary">Unlocked cosmetics</Typography><Typography fontWeight={700}>{save.appearance.unlocked.length}</Typography></Stack>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={2}>
            <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
              <Typography variant="h6">Character sprite atlas</Typography>
              <Typography variant="caption" color="text.secondary">
                Original 2048 × 1152 transparent SVG. The sheet contains the supplied full-body poses, face and expression studies, hair, clothing, limbs, and weapon pieces. It is retained as vector artwork for crisp scaling.
              </Typography>
              <Box
                component="img"
                src="/assets/characters/jianghu-sprite-atlas.svg"
                alt="Jianghu character sprite atlas showing separate character poses and modular art pieces"
                sx={{ display: "block", width: "100%", height: "auto", mt: 1.5, borderRadius: 1, bgcolor: "#17191b" }}
              />
            </Paper>
            <Typography variant="overline" color="text.secondary">WARDROBE COLLECTION</Typography>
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
                        <Paper variant="outlined" sx={{ p: 1.5, height: "100%", borderColor: active ? "primary.main" : "divider", bgcolor: active ? "rgba(194,161,107,.07)" : "background.paper" }}>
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
