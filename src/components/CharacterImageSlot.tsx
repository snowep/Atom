"use client";

import { useState } from "react";
import { Box } from "@mui/material";
import type { CharacterParts } from "@/jianghu/character-assets";
import { resolveCharacterRasterLayers, type CharacterRasterPose } from "@/jianghu/character-raster-assets";
import CharacterRasterStack from "@/components/CharacterRasterStack";
import PixelCharacterCanvas from "@/components/PixelCharacterCanvas";

type Props = {
  parts?: CharacterParts;
  size?: number;
  height?: number;
  label?: string;
  characterName?: string;
  view?: "half" | "full" | "heads" | "atlas";
  imageSrc?: string | null;
  pose?: CharacterRasterPose;
};

export default function CharacterImageSlot({
  parts,
  size = 190,
  height: fixedHeight,
  label = "Jianghu character portrait",
  characterName = "",
  view = "half",
  imageSrc = null,
  pose = "standing",
}: Props) {
  const isFull = view === "full";
  const frameHeight = fixedHeight ?? (isFull ? size * 1.25 : size * 0.88);
  const frameWidth = fixedHeight ? fixedHeight * (isFull ? 0.8 : 1.12) : size;
  const layers = parts ? resolveCharacterRasterLayers(parts, pose) : [];
  const rasterSignature = layers.map((layer) => layer.src).join("|");
  const [failedRasterSignature, setFailedRasterSignature] = useState<string | null>(null);
  const showRaster = layers.length > 0 && failedRasterSignature !== rasterSignature;

  return (
    <Box
      role="group"
      aria-label={label + (characterName ? ": " + characterName : "")}
      sx={{
        position: "relative",
        display: "grid",
        placeItems: "center",
        width: frameWidth,
        height: frameHeight,
        maxWidth: "100%",
        mx: "auto",
        overflow: "hidden",
        borderRadius: 2,
        background: "radial-gradient(ellipse at 50% 20%, rgba(196,160,106,.12), transparent 45%), linear-gradient(155deg, var(--atom-art-mid) 0%, var(--atom-surface) 58%, var(--atom-art-deep) 100%)",
        border: "1px solid var(--atom-art-outline)",
      }}
    >
      {showRaster ? (
        <CharacterRasterStack
          layers={layers}
          view={view}
          onLayerError={() => setFailedRasterSignature(rasterSignature)}
        />
      ) : imageSrc ? (
        <Box
          component="img"
          src={imageSrc}
          alt=""
          aria-hidden="true"
          draggable={false}
          sx={{
            width: "100%",
            height: "100%",
            objectFit: isFull ? "contain" : "cover",
            objectPosition: isFull ? "center bottom" : "center top",
          }}
        />
      ) : (
        <Box sx={{ position: "absolute", inset: 0, display: "flex", alignItems: "stretch", justifyContent: "center" }}>
          <PixelCharacterCanvas parts={parts} pose={pose === "meditation" ? "meditating" : pose} label={label} />
        </Box>
      )}
    </Box>
  );
}
