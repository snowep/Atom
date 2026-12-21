"use client";

import { useState } from "react";
import { Box, Typography } from "@mui/material";
import type { CharacterParts } from "@/jianghu/character-assets";
import {
  resolveCharacterRasterLayers,
  type CharacterRasterPose,
} from "@/jianghu/character-raster-assets";
import CharacterRasterStack from "@/components/CharacterRasterStack";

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

function NoAssetPortrait({ characterName, isFull, compact }: { characterName: string; isFull: boolean; compact: boolean }) {
  return (
    <Box sx={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", overflow: "hidden" }}>
      <Typography aria-hidden="true" sx={{ position: "absolute", top: isFull ? "5%" : "1%", left: "50%", transform: "translateX(-50%)", color: "rgba(229,197,143,.075)", fontFamily: "var(--atom-font-display)", fontSize: isFull ? 180 : 132, lineHeight: 1 }}>
        江
      </Typography>
      <Box aria-hidden="true" sx={{ position: "absolute", top: "12%", left: "50%", transform: "translateX(-50%)", width: isFull ? "72%" : "86%", aspectRatio: "1", borderRadius: "50%", border: "1px solid rgba(229,197,143,.22)", background: "radial-gradient(circle, rgba(196,160,106,.13), rgba(196,160,106,.025) 58%, transparent 72%)", boxShadow: "0 0 0 14px rgba(229,197,143,.018), 0 0 0 34px rgba(229,197,143,.012)" }} />
      <Box aria-hidden="true" sx={{ position: "relative", width: isFull ? "78%" : "88%", height: isFull ? "76%" : "78%", mb: isFull ? "12%" : "13%" }}>
        <Box sx={{ position: "absolute", zIndex: 2, top: "4%", left: "50%", transform: "translateX(-50%)", width: "44%", height: "27%", borderRadius: "48% 48% 44% 44%", background: "linear-gradient(105deg, #9c8b70 0%, #d2bd96 48%, #7b6c57 100%)", boxShadow: "inset 0 -8px 12px rgba(30,25,19,.24)" }} />
        <Box sx={{ position: "absolute", zIndex: 3, top: 0, left: "50%", transform: "translateX(-50%)", width: "52%", height: "20%", borderRadius: "54% 54% 30% 30%", background: "linear-gradient(100deg, #101916, #354039 55%, #111814)", clipPath: "polygon(0 30%, 18% 8%, 38% 14%, 50% 0, 64% 14%, 85% 7%, 100% 31%, 91% 72%, 78% 52%, 66% 67%, 50% 49%, 35% 68%, 20% 53%, 8% 80%)" }} />
        <Box sx={{ position: "absolute", zIndex: 1, top: "27%", left: "50%", transform: "translateX(-50%)", width: "100%", height: "72%", clipPath: "polygon(34% 0, 66% 0, 80% 12%, 100% 100%, 0 100%, 20% 12%)", background: "linear-gradient(105deg, #17231f 0%, #536255 34%, #c0a77c 50%, #47574b 68%, #17231f 100%)", boxShadow: "inset 0 0 28px rgba(0,0,0,.34)" }} />
        <Box sx={{ position: "absolute", zIndex: 2, top: "34%", left: "50%", transform: "translateX(-50%) rotate(12deg)", width: "9%", height: "56%", background: "linear-gradient(90deg, rgba(229,197,143,.18), rgba(229,197,143,.72), rgba(229,197,143,.16))", clipPath: "polygon(35% 0, 100% 0, 65% 100%, 0 100%)" }} />
        <Box sx={{ position: "absolute", zIndex: 4, top: "3%", left: "50%", transform: "translateX(-50%)", width: "12%", aspectRatio: "1", borderRadius: "50%", border: "2px solid rgba(229,197,143,.48)", background: "#17221d", boxShadow: "0 0 0 4px rgba(229,197,143,.08)" }} />
      </Box>
      {!compact && (
        <Box sx={{ position: "relative", zIndex: 5, width: "100%", px: 2, pb: 2.25, textAlign: "center", background: "linear-gradient(transparent, rgba(9,13,11,.78))" }}>
          <Typography variant="overline" sx={{ color: "rgba(229,197,143,.8)", letterSpacing: ".2em", fontSize: 9 }}>
            WANDERING DISCIPLE
          </Typography>
          <Typography sx={{ color: "#eeeade", fontFamily: "var(--atom-font-display)", fontSize: isFull ? 20 : 17, fontWeight: 700, lineHeight: 1.2 }}>
            {characterName || "Unnamed Disciple"}
          </Typography>
          <Typography variant="caption" sx={{ color: "rgba(238,234,222,.48)", letterSpacing: ".08em" }}>
            JIANGHU CHARACTER RECORD
          </Typography>
        </Box>
      )}
    </Box>
  );
}

export default function CharacterAssetCanvas({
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
      role="img"
      aria-label={label}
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
        background: "radial-gradient(ellipse at 50% 20%, rgba(196,160,106,.12), transparent 45%), linear-gradient(155deg, #1c2923 0%, #151c18 58%, #0f1512 100%)",
        border: "1px solid rgba(229,197,143,.15)",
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
          alt={label}
          draggable={false}
          sx={{
            width: "100%",
            height: "100%",
            objectFit: isFull ? "contain" : "cover",
            objectPosition: isFull ? "center bottom" : "center top",
          }}
        />
      ) : (
        <NoAssetPortrait characterName={characterName} isFull={isFull} compact={frameWidth <= 100} />
      )}
    </Box>
  );
}
