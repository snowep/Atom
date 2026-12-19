"use client";

import { Box, Paper, Typography } from "@mui/material";
import { cosmeticCatalog, titleCatalog } from "@/jianghu/engine";
import type { Save } from "@/jianghu/engine";

export default function CharacterPortrait({ save }: { save: Save }) {
  const outfit = save.equippedCosmetics.outfit;
  const hair = save.equippedCosmetics.hairstyle;
  const robe = outfit === "outfit-azure" ? "#405b78" : outfit === "outfit-moonlit" ? "#a9a99d" : "#76513a";
  const trim = outfit === "outfit-moonlit" ? "#d4cda9" : "#c5a36b";
  const hairColor = hair === "hair-long" ? "#211b18" : hair === "hair-braid" ? "#493326" : "#2d241f";
  const weaponColor = save.equippedCosmetics.weapon === "weapon-jade-inlay" ? "#8da995" : save.equippedCosmetics.weapon === "weapon-moonsteel" ? "#c6c8c2" : "#76543a";
  const background = save.origin === "sect-disciple" ? "#28333a" : save.origin === "village-born" ? "#3a3024" : "#252a2b";
  const stance = save.martialPath === "swift-step" ? "M105 205 72 270 130 278 168 214" : save.martialPath === "iron-body" ? "M90 210 72 280 172 280 150 210" : "M100 210 82 278 160 278 148 210";
  return (
    <Paper variant="outlined" sx={{ overflow: "hidden", borderColor: "rgba(194,161,107,.34)", bgcolor: "#1c1915" }}>
      <Box sx={{ position: "relative", height: 236, bgcolor: background }}>
        <Box component="svg" viewBox="0 0 240 300" role="img" aria-label={`Portrait of ${save.name}, ${titleCatalog[save.titleId].name}`} sx={{ width: "100%", height: "100%" }}>
          <rect width="240" height="300" fill={background} />
          <path d="M0 225 65 135 115 185 180 105 240 200V300H0Z" fill="#171b1a" opacity=".75" />
          <circle cx="120" cy="92" r="66" fill="none" stroke="#b99a67" strokeOpacity=".42" strokeWidth="2" />
          <circle cx="120" cy="92" r="53" fill="none" stroke="#b99a67" strokeOpacity=".18" />
          <path d={stance} fill={robe} stroke={trim} strokeWidth="3" strokeLinejoin="round" />
          <path d="M86 203q34-30 68 0l22 97H64Z" fill={robe} stroke={trim} strokeWidth="3" />
          <path d="M95 204 120 248 145 204" fill="none" stroke={trim} strokeWidth="3" />
          <path d="M78 220 54 273l20 8 36-52M162 220l24 53-20 8-36-52" fill={robe} stroke={trim} strokeWidth="3" />
          <path d="M177 223 211 116" stroke={weaponColor} strokeWidth="7" strokeLinecap="round"/><path d="M166 220 188 228" stroke={trim} strokeWidth="7" strokeLinecap="round"/><path d="m211 116-4-18 12 10Z" fill={weaponColor}/>
          <path d="M88 80q-4-52 32-52 38 0 38 53l-9 52H97Z" fill={hairColor} />
          <ellipse cx="120" cy="100" rx="39" ry="48" fill="#b98e6e" stroke="#5e4435" strokeWidth="2" />
          <path d="M82 91q-8-55 39-59 48 3 40 61-16-20-32-23-21 20-47 21Z" fill={hairColor} />
          {hair === "hair-long" && <path d="M87 93q-14 35-5 93l20-18 2-65m47-10q17 35 8 93l-20-18-2-65" fill={hairColor} />}
          {hair === "hair-braid" && <path d="M151 65q27 44 13 113l-11-4q8-68-15-99" fill={hairColor} stroke="#211b18" strokeWidth="3" />}
          <path d="M103 105h10m14 0h10m-29 23q12 8 24 0" fill="none" stroke="#4a342a" strokeWidth="2.5" strokeLinecap="round" />
          {save.equippedCosmetics.accessory === "accessory-jade-hairpin" && <path d="M94 58 148 48" stroke="#86a89b" strokeWidth="5" strokeLinecap="round" />}
          {save.equippedCosmetics.accessory === "accessory-fox-charm" && <path d="M120 246v22m-10-12 10 12 10-12" fill="none" stroke="#d0a45c" strokeWidth="4" />}
          {save.equippedCosmetics.accessory === "accessory-travel-mask" && <path d="M85 112q35 24 70 0l-8 25q-27 16-54 0Z" fill="#272421" stroke={trim} strokeWidth="2" />}
          <path d="M22 18h196M22 282h196" stroke="#b99a67" strokeOpacity=".38" />
        </Box>
      </Box>
      <Box sx={{ px: 2, py: 1.5, borderTop: "1px solid rgba(194,161,107,.2)" }}>
        <Typography variant="subtitle1" sx={{ fontFamily: "Georgia, serif", fontWeight: 700 }}>{save.name}</Typography>
        <Typography variant="caption" color="primary.main">{titleCatalog[save.titleId].name}</Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>{cosmeticCatalog[outfit].name} · {cosmeticCatalog[hair].name}</Typography>
      </Box>
    </Paper>
  );
}
