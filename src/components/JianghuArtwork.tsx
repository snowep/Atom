"use client";

import { Box, Typography } from "@mui/material";
import { places, type Place } from "@/jianghu/engine";

const sceneImages: Partial<Record<Place, string>> = {};

const sceneTones: Record<Place, [string, string, string]> = {
  village: ["#263b46", "#536c70", "#17252b"],
  forest: ["#1b3932", "#426354", "#12241f"],
  valley: ["#334653", "#71817e", "#1d2b30"],
  sect: ["#263a4b", "#596e7b", "#17252d"],
  shrine: ["#303543", "#766d69", "#1e222a"],
  market: ["#48352d", "#8a6346", "#261e1b"],
  "river-town": ["#263e49", "#658184", "#15272c"],
  "mountain-pass": ["#293943", "#64727b", "#172126"],
  "abandoned-mine": ["#282e34", "#5a5c59", "#171b1e"],
  "hidden-grove": ["#1e3a32", "#56735d", "#14251f"],
};

export default function JianghuArtwork({ place, height = 190 }: { place: Place; height?: number }) {
  const [top, middle, bottom] = sceneTones[place];
  const image = sceneImages[place];

  return (
    <Box
      role="img"
      aria-label={`Scene artwork slot for ${places[place].name}`}
      sx={{
        position: "relative",
        height,
        overflow: "hidden",
        borderRadius: 2,
        isolation: "isolate",
        background: `radial-gradient(ellipse at 76% 20%, rgba(231,211,166,.24), transparent 18%), linear-gradient(155deg, ${top} 0%, ${middle} 54%, ${bottom} 100%)`,
        ...(image ? { backgroundImage: `linear-gradient(180deg, rgba(8,12,16,.04), rgba(8,12,16,.56)), url("${image}")`, backgroundSize: "cover", backgroundPosition: "center" } : {}),
        "&::before": {
          content: '""',
          position: "absolute",
          inset: "22% -8% -42%",
          zIndex: -1,
          background: "linear-gradient(145deg, transparent 22%, rgba(8,14,17,.46) 22.2% 48%, transparent 48.2%), linear-gradient(35deg, transparent 35%, rgba(9,17,19,.52) 35.2% 68%, transparent 68.2%)",
          clipPath: "polygon(0 38%, 17% 12%, 32% 39%, 52% 0, 72% 34%, 88% 9%, 100% 40%, 100% 100%, 0 100%)",
        },
        "&::after": {
          content: '""',
          position: "absolute",
          inset: "auto 0 0",
          height: "55%",
          background: "linear-gradient(transparent, rgba(8,12,14,.76))",
          pointerEvents: "none",
        },
      }}
    >
      <Box sx={{ position: "absolute", zIndex: 1, left: { xs: 16, md: 24 }, bottom: { xs: 14, md: 18 } }}>
        <Typography variant="overline" sx={{ color: "rgba(245,239,225,.68)", letterSpacing: ".18em", fontSize: 10 }}>
          {places[place].region}
        </Typography>
        <Typography sx={{ color: "#f5f1e8", fontSize: { xs: 17, md: 21 }, fontWeight: 700, letterSpacing: "-.025em" }}>
          {places[place].name}
        </Typography>
      </Box>
      {!image && (
        <Typography sx={{ position: "absolute", zIndex: 1, top: 14, right: 16, color: "rgba(245,239,225,.36)", fontSize: 9, letterSpacing: ".18em" }}>
          SCENE IMAGE SLOT
        </Typography>
      )}
    </Box>
  );
}
