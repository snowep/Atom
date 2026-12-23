"use client";

import { useEffect, useRef } from "react";
import { Box } from "@mui/material";
import type { Place } from "@/jianghu/engine";
import { paintJianghuWorldMap, PIXEL_MAP_HEIGHT, PIXEL_MAP_WIDTH } from "@/jianghu/pixel/pixelMapAssets";

export default function PixelWorldMapCanvas({ currentPlace }: { currentPlace: Place }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (context) paintJianghuWorldMap(context, currentPlace);
  }, [currentPlace]);

  return (
    <Box
      component="canvas"
      ref={canvasRef}
      width={PIXEL_MAP_WIDTH}
      height={PIXEL_MAP_HEIGHT}
      aria-hidden="true"
      sx={{ position: "absolute", inset: 0, display: "block", width: "100%", height: "100%", imageRendering: "pixelated" }}
    />
  );
}