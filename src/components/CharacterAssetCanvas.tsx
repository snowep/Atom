"use client";

import { useEffect, useRef } from "react";
import { Box } from "@mui/material";
import type { CharacterParts } from "@/jianghu/character-assets";

export type CharacterSpriteView = "half" | "full" | "heads" | "atlas";

type Props = {
  parts: CharacterParts;
  size?: number;
  height?: number;
  label?: string;
  view?: CharacterSpriteView;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
};

const SPRITE_ATLAS_SRC = "/assets/characters/jianghu-sprite-atlas.svg";
const VIEWPORTS: Record<CharacterSpriteView, { viewBox: string; width: number; height: number }> = {
  // Shared character framing: UI portraits show head through belly; Character
  // Studio uses the complete sprite bounds so the figure remains head-to-toe.
  half: { viewBox: "90 250 270 440", width: 1080, height: 1760 },
  full: { viewBox: "90 0 270 1152", width: 1080, height: 4608 },
  heads: { viewBox: "0 0 1200 270", width: 2400, height: 540 },
  atlas: { viewBox: "0 0 2048 1152", width: 2048, height: 1152 },
};

export default function CharacterAssetCanvas(props: Props) {
  const {
    size = 190,
    height: fixedHeight,
    label = "Jianghu sprite character",
    view = "half",
    onCanvasReady,
  } = props;
  const svgRef = useRef<SVGSVGElement>(null);
  const exportCanvasRef = useRef<HTMLCanvasElement>(null);
  const viewport = VIEWPORTS[view];

  useEffect(() => {
    const svg = svgRef.current;
    const canvas = exportCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (!svg || !canvas || !context) return;

    canvas.width = viewport.width;
    canvas.height = viewport.height;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    onCanvasReady?.(null);

    const markup = new XMLSerializer().serializeToString(svg);
    const objectUrl = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml;charset=utf-8" }));
    const image = new Image();
    let cancelled = false;

    image.onload = () => {
      if (!cancelled) {
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        onCanvasReady?.(canvas);
      }
      URL.revokeObjectURL(objectUrl);
    };
    image.onerror = () => URL.revokeObjectURL(objectUrl);
    image.src = objectUrl;

    return () => {
      cancelled = true;
      onCanvasReady?.(null);
      URL.revokeObjectURL(objectUrl);
    };
  }, [onCanvasReady, viewport.height, viewport.width, viewport.viewBox]);

  const height = fixedHeight ?? size * (viewport.height / viewport.width);
  const width = fixedHeight ? height * (viewport.width / viewport.height) : size;

  return (
    <Box
      sx={{
        position: "relative",
        width,
        height,
        mx: "auto",
        overflow: "hidden",
        borderRadius: 2,
        border: "1px solid rgba(194,161,107,.3)",
        background: "linear-gradient(155deg, #242629 0%, #17191b 58%, #20201f 100%)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,.045), 0 10px 26px rgba(0,0,0,.22)",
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
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          imageRendering: "auto",
          shapeRendering: "geometricPrecision",
          filter: "saturate(.94) contrast(1.015)",
        }}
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
