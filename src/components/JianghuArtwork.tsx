"use client";

import { Box, Typography } from "@mui/material";
import { places, type Place } from "@/jianghu/engine";

const sceneTones: Record<Place, [string, string, string]> = {
  village: ["#344b50", "#6b7770", "#1c2a28"],
  forest: ["#1c4035", "#52715c", "#14251f"],
  valley: ["#3b5156", "#7b8980", "#24332f"],
  sect: ["#354958", "#718087", "#1d2a30"],
  shrine: ["#3a3d49", "#81766e", "#22262a"],
  market: ["#514033", "#987452", "#2c211b"],
  "river-town": ["#2d4b52", "#6e8a84", "#192c30"],
  "mountain-pass": ["#34444c", "#758087", "#1c292d"],
  "abandoned-mine": ["#343a3c", "#6b6b62", "#202522"],
  "hidden-grove": ["#234438", "#628064", "#172820"],
};

export default function JianghuArtwork({ place, height = 190 }: { place: Place; height?: number }) {
  const [distant, middle, foreground] = sceneTones[place];

  return (
    <Box
      role="img"
      aria-label={`Stylized ink-wash landscape of ${places[place].name}, ${places[place].region}`}
      sx={{
        position: "relative",
        height,
        minHeight: 132,
        overflow: "hidden",
        borderRadius: 2,
        isolation: "isolate",
        backgroundColor: foreground,
        backgroundImage: `radial-gradient(ellipse at 76% 20%, rgba(239,221,180,.28), transparent 17%), linear-gradient(155deg, ${distant} 0%, ${middle} 54%, ${foreground} 100%)`,
        "&::before": {
          content: '""',
          position: "absolute",
          inset: "14% -8% -44%",
          zIndex: -1,
          background: "linear-gradient(145deg, transparent 22%, rgba(8,14,17,.48) 22.2% 48%, transparent 48.2%), linear-gradient(35deg, transparent 35%, rgba(9,17,19,.58) 35.2% 68%, transparent 68.2%)",
          clipPath: "polygon(0 38%, 17% 12%, 32% 39%, 52% 0, 72% 34%, 88% 9%, 100% 40%, 100% 100%, 0 100%)",
          transform: "scale(1.08)",
        },
        "&::after": {
          content: '""',
          position: "absolute",
          inset: "auto 0 0",
          height: "68%",
          background: "linear-gradient(180deg, transparent 0%, rgba(8,12,14,.12) 34%, rgba(8,12,14,.78) 100%)",
          pointerEvents: "none",
        },
      }}
    >
      <Box
        aria-hidden="true"
        sx={{
          position: "absolute",
          inset: 0,
          opacity: 0.2,
          pointerEvents: "none",
          backgroundImage: "repeating-linear-gradient(118deg, rgba(255,255,255,.035) 0 1px, transparent 1px 9px)",
          maskImage: "linear-gradient(90deg, transparent, #000 20%, #000 82%, transparent)",
        }}
      />
      <Box sx={{ position: "absolute", zIndex: 1, left: { xs: 16, md: 24 }, bottom: { xs: 14, md: 18 } }}>
        <Typography variant="overline" sx={{ color: "rgba(245,239,225,.72)", letterSpacing: ".18em", fontSize: 10 }}>
          {places[place].region}
        </Typography>
        <Typography sx={{ color: "#f5f1e8", fontFamily: "var(--atom-font-display)", fontSize: { xs: 19, md: 25 }, fontWeight: 700, letterSpacing: "-.025em", lineHeight: 1.1 }}>
          {places[place].name}
        </Typography>
      </Box>
    </Box>
  );
}
