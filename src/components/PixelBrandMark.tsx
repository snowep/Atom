"use client";

import { useEffect, useRef } from "react";
import { Box } from "@mui/material";
import { paintJianghuBrandMark, PIXEL_BRAND_SIZE } from "@/jianghu/pixel/pixelBrandAssets";

export default function PixelBrandMark({ size = 40 }: { size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (context) paintJianghuBrandMark(context);
  }, []);

  return (
    <Box
      component="canvas"
      ref={canvasRef}
      width={PIXEL_BRAND_SIZE}
      height={PIXEL_BRAND_SIZE}
      role="img"
      aria-label="Jianghu emblem"
      sx={{ display: "block", width: size, height: size, flex: "0 0 auto", imageRendering: "pixelated" }}
    />
  );
}