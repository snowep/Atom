"use client";

import Box from "@mui/material/Box";
import type { CharacterRasterLayer } from "@/jianghu/character-raster-assets";

type Props = {
  layers: readonly CharacterRasterLayer[];
  view: "half" | "full" | "heads" | "atlas";
  onLayerError: () => void;
};

export default function CharacterRasterStack({ layers, view, onLayerError }: Props) {
  const isFullBody = view === "full";

  return (
    <Box aria-hidden="true" sx={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {layers.map((layer) => (
        <Box
          key={layer.slot}
          component="img"
          src={layer.src}
          alt=""
          aria-hidden="true"
          draggable={false}
          onError={onLayerError}
          sx={{
            position: "absolute",
            inset: 0,
            display: "block",
            width: "100%",
            height: "100%",
            objectFit: isFullBody ? "contain" : "cover",
            objectPosition: isFullBody ? "center bottom" : "center top",
            pointerEvents: "none",
            userSelect: "none",
          }}
        />
      ))}
    </Box>
  );
}
