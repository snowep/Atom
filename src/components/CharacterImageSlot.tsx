"use client";

import { Box, Typography } from "@mui/material";
import type { CharacterParts } from "@/jianghu/character-assets";

type Props = {
  parts?: CharacterParts;
  size?: number;
  height?: number;
  label?: string;
  view?: "half" | "full" | "heads" | "atlas";
  imageSrc?: string | null;
};

export default function CharacterAssetCanvas({
  parts,
  size = 190,
  height: fixedHeight,
  label = "Jianghu character artwork",
  view = "half",
  imageSrc = null,
}: Props) {
  void parts;
  const isFull = view === "full";
  const frameHeight = fixedHeight ?? (isFull ? size * 1.25 : size * 0.88);
  const frameWidth = fixedHeight ? fixedHeight * (isFull ? 0.8 : 1.12) : size;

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
        background: "linear-gradient(155deg, #242a30 0%, #171c21 58%, #202326 100%)",
        border: "1px solid rgba(255,255,255,.08)",
      }}
    >
      {imageSrc ? (
        <Box
          component="img"
          src={imageSrc}
          alt={label}
          draggable={false}
          sx={{\n            width: "100%",\n            height: "100%",\n            objectFit: isFull ? "contain" : "cover",\n            objectPosition: isFull ? "center bottom" : "center top",\n          }}
        />
      ) : (
        <Box sx={{ px: 2, textAlign: "center" }}>
          <Box
            aria-hidden="true"
            sx={{
              width: isFull ? 54 : 46,
              height: isFull ? 54 : 46,
              mx: "auto",
              mb: 1.5,
              borderRadius: "50%",
              bgcolor: "rgba(255,255,255,.055)",
              border: "1px solid rgba(255,255,255,.12)",
              boxShadow: "0 0 0 12px rgba(255,255,255,.018)",
            }}
          />
          <Typography variant="overline" sx={{ color: "rgba(235,239,242,.55)", letterSpacing: ".16em" }}>
            ARTWORK SLOT
          </Typography>
          <Typography component="span" variant="caption" sx={{ display: "block", color: "rgba(235,239,242,.38)" }}>
            Image asset pending
          </Typography>
        </Box>
      )}
    </Box>
  );
}
