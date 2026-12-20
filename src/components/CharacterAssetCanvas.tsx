"use client";

import { useEffect, useRef } from "react";
import { Box } from "@mui/material";
import type { CharacterParts } from "@/jianghu/character-assets";

export type CharacterSpriteView = "front" | "back" | "atlas";

type Props = {
  parts: CharacterParts;
  size?: number;
  label?: string;
  view?: CharacterSpriteView;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
};

const SPRITE_ATLAS_SRC = "/assets/characters/jianghu-sprite-atlas.svg";
const VIEWPORTS: Record<CharacterSpriteView, { viewBox: string; width: number; height: number }> = {
  front: { viewBox: "0 250 460 900", width: 920, height: 1800 },
  back: { viewBox: "850 690 400 450", width: 800, height: 900 },
  atlas: { viewBox: "0 0 2048 1152", width: 2048, height: 1152 },
};

export default function CharacterAssetCanvas({
  parts: _parts,
  size = 190,
  label = "Jianghu sprite character",
  view = "front",
  onCanvasReady,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const exportCanvasRef = useRef<HTMLCanvasElement>(null);
  const viewport = VIEWPORTS[view];

  useEffect(() => {
    const canvas = exportCanvasRef.current;
    if (!canvas) return;
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    onCanvasReady?.(canvas);
    return () => onCanvasReady?.(null);
  }, [onCanvasReady, viewport.height, viewport.width]);

  useEffect(() => {
    const svg = svgRef.current;
    const canvas = exportCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (!svg || !canvas || !context) return;

    const markup = new XMLSerializer().serializeToString(svg);
    const objectUrl = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml;charset=utf-8" }));
    const image = new Image();
    let cancelled = false;

    image.onload = () => {
      if (!cancelled) {
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
      }
      URL.revokeObjectURL(objectUrl);
    };
    image.onerror = () => URL.revokeObjectURL(objectUrl);
    image.src = objectUrl;

    return () => {
      cancelled = true;
      URL.revokeObjectURL(objectUrl);
    };
  }, [view]);

  const height = view === "atlas" ? size * 0.5625 : view === "back" ? size * 1.125 : size * 1.9;

  return (
    <Box
      sx={{
        position: "relative",
        width: size,
        height,
        mx: "auto",
        overflow: "hidden",
        borderRadius: 2,
        border: "1px solid rgba(194,161,107,.38)",
        bgcolor: "#17191b",
        boxShadow: "0 12px 35px rgba(0,0,0,.28)",
      }}
    >
      <svg
        ref={svgRef}
        viewBox={viewport.viewBox}
        role="img"
        aria-label={label}
        xmlns="http://www.w3.org/2000/svg"
        width={viewport.width}
        height={viewport.height}
        style={{ display: "block", width: "100%", height: "100%" }}
      >
        <image
          href={SPRITE_ATLAS_SRC}
          x="0"
          y="0"
          width="2048"
          height="1152"
          preserveAspectRatio="none"
        />
      </svg>
      <canvas
        ref={exportCanvasRef}
        width={viewport.width}
        height={viewport.height}
        aria-hidden="true"
        style={{ display: "none" }}
      />
    </Box>
  );
}
