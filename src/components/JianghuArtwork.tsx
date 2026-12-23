"use client";

import { useEffect, useRef } from "react";
import { Box, Typography } from "@mui/material";
import { places, type Place } from "@/jianghu/engine";
import { LANDSCAPE_HEIGHT, LANDSCAPE_WIDTH, paintDetailedLandscape } from "@/jianghu/pixel/pixelLandscapeAssets";

export default function JianghuArtwork({ place, height = 190 }: { place: Place; height?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (context) paintDetailedLandscape(context, place);
  }, [place]);

  return (
    <Box
      role="img"
      aria-label={`Stylized ink-wash landscape of ${places[place].name}, ${places[place].region}`}
      sx={{ position: "relative", height, minHeight: 132, overflow: "hidden", borderRadius: 2, backgroundColor: "var(--atom-art-ink)" }}
    >
      <canvas
        ref={ref}
        width={LANDSCAPE_WIDTH}
        height={LANDSCAPE_HEIGHT}
        aria-hidden="true"
        style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center bottom", imageRendering: "pixelated", display: "block" }}
      />
      <Box sx={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(8,12,14,.72) 0%, transparent 48%)" }} />
      <Box sx={{ position: "absolute", left: { xs: 16, md: 24 }, bottom: { xs: 14, md: 18 }, textShadow: "0 1px 3px #000" }}>
        <Typography variant="overline" sx={{ color: "text.secondary", letterSpacing: ".18em", fontSize: 10 }}>
          {places[place].region}
        </Typography>
        <Typography sx={{ color: "var(--atom-art-paper)", fontFamily: "var(--atom-font-display)", fontSize: { xs: 19, md: 25 }, fontWeight: 700, lineHeight: 1.1 }}>
          {places[place].name}
        </Typography>
      </Box>
    </Box>
  );
}
