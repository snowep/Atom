"use client";

import { useEffect, useRef } from "react";
import { Box } from "@mui/material";
import type { CharacterParts } from "@/jianghu/character-assets";
import { paintPixelCharacter, PIXEL_CHARACTER_HEIGHT, PIXEL_CHARACTER_WIDTH, type PixelCharacterPose } from "@/jianghu/pixel/pixelCharacterAssets";

type Props = {
  parts?: Partial<CharacterParts>;
  pose?: PixelCharacterPose;
  label: string;
};

export default function PixelCharacterCanvas({ parts, pose = "standing", label }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const signature = Object.entries(parts ?? {}).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => key + ":" + value).join("|");

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, PIXEL_CHARACTER_WIDTH, PIXEL_CHARACTER_HEIGHT);
    paintPixelCharacter(context, { parts, pose, includeBackdrop: true });
  }, [parts, pose, signature]);

  return (
    <Box
      component="canvas"
      ref={canvasRef}
      width={PIXEL_CHARACTER_WIDTH}
      height={PIXEL_CHARACTER_HEIGHT}
      role="img"
      aria-label={label}
      sx={{ display: "block", width: "100%", height: "100%", objectFit: "contain", imageRendering: "pixelated" }}
    />
  );
}