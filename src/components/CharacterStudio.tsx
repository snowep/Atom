import { Alert, Avatar, Box, Button, Chip, Divider, Grid, Paper, Stack as MuiStack, Typography as MuiTypography, type ComponentProps } from "@mui/material";

import { Alert, Avatar, Box, Button, Chip, Divider, Grid, Paper, Stack, Typography } from "@mui/material";
import { cosmeticCatalog, equipCosmetic, purchaseCosmetic, type AppearanceSlot, type Save } from "@/jianghu/engine";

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
  const appearance = save.appearance;
  const outfit = cosmeticCatalog[appearance.equipped.outfit];
  const hair = cosmeticCatalog[appearance.equipped.hair];
  const weapon = cosmeticCatalog[appearance.equipped.weapon];
  return (
    <Box role="img" aria-label={`Character portrait of ${save.name}`} sx={{ width: size, height: size, mx: "auto", borderRadius: 2, overflow: "hidden", border: "1px solid rgba(194,161,107,.38)", bgcolor: "#1c211f", boxShadow: "inset 0 0 35px rgba(0,0,0,.5)" }}>
      <svg viewBox="0 0 240 240" width="100%" height="100%" aria-hidden="true">
        <defs><radialGradient id="portrait-back"><stop stopColor="#56645a"/><stop offset="1" stopColor="#1b2421"/></radialGradient><linearGradient id="portrait-cloth" x1="0" y1="0" x2="1" y2="1"><stop stopColor={outfit.accent}/><stop offset="1" stopColor={outfit.tone}/></linearGradient></defs>
        <rect width="240" height="240" fill="url(#portrait-back)"/>
        <circle cx="120" cy="91" r="69" fill="#d9c49c" opacity=".08"/>
        <path d="M40 240Q48 165 88 156L120 174 152 156Q194 165 200 240Z" fill="url(#portrait-cloth)" stroke="#d8c29a" strokeOpacity=".42" strokeWidth="3"/>
        <path d="M89 153 120 185 151 153 162 240H78Z" fill={outfit.tone} stroke={outfit.accent} strokeOpacity=".7" strokeWidth="2"/>
        <path d="M91 82Q89 39 120 38Q154 38 150 82L148 133Q137 151 120 151Q102 151 92 133Z" fill="#c99d78"/>
        <path d="M88 85Q70 32 118 26Q168 28 153 90L146 70Q120 55 96 74Z" fill={hair.tone}/>
        {appearance.equipped.hair === "hair-braid" && <path d="M151 74Q185 116 154 159" fill="none" stroke={hair.tone} strokeWidth="12" strokeLinecap="round"/>}
        {appearance.equipped.hair === "hair-long" && <path d="M88 75Q65 135 86 175 M151 75Q176 132 158 176" fill="none" stroke={hair.tone} strokeWidth="13" strokeLinecap="round"/>}
        {appearance.equipped.hair === "hair-topknot" && <path d="M109 35Q106 12 122 12Q139 15 132 38Z" fill={hair.tone}/>}
        <path d="M103 102H113 M128 102H138" stroke="#342720" strokeWidth="3" strokeLinecap="round"/>
        <path d="M113 125Q120 130 128 125" fill="none" stroke="#6e4437" strokeWidth="2.5" strokeLinecap="round"/>
        <path d="M98 91Q120 82 142 91" fill="none" stroke="#211a16" strokeOpacity=".35" strokeWidth="3"/>
        {appearance.equipped.accessory === "accessory-straw-hat" && <g fill="#a58a59" stroke="#d9c49c" strokeWidth="2"><path d="M54 78Q120 45 186 78L176 86H64Z"/><path d="M87 75Q120 55 153 75" fill="none"/></g>}
        {appearance.equipped.accessory === "accessory-jade" && <path d="M120 172 112 186 120 198 128 186Z" fill="#78a58a" stroke="#d2e0bd" strokeWidth="2"/>}
        {appearance.equipped.accessory === "accessory-beads" && <path d="M101 163Q120 177 139 163" fill="none" stroke="#b28b5a" strokeWidth="6" strokeLinecap="round" strokeDasharray="3 5"/>}
        <path d="M38 229 52 178" stroke={weapon.tone} strokeWidth="5" strokeLinecap="round"/>
        <path d="M47 188 58 178" stroke={weapon.accent} strokeWidth="3" strokeLinecap="round"/>
        <path d="M72 220Q120 235 168 220" fill="none" stroke="#e1c38b" strokeOpacity=".28" strokeWidth="2"/>
      </svg>
      <Avatar sx={{ display: "none" }}>{save.name.slice(0, 1)}</Avatar>
    </Box>
  );
}

export default function CharacterStudio({ save, onSaveChange, disabled = false }: { save: Save; onSaveChange: (save: Save) => void; disabled?: boolean }) {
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
        <Typography color="text.secondary" sx={{ mt: .75 }}>Shape your Jianghu identity. Every option here is cosmetic and leaves combat statistics unchanged.</Typography>
      </Box>
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, textAlign: "center", height: "100%" }}>
            <CharacterPortrait save={save} size={210}/>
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
