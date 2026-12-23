"use client";

import { useEffect, useRef } from "react";
import { Box } from "@mui/material";
import { paintPixelItem, type PixelItemKind } from "@/jianghu/pixel/pixelItemAssets";

export default function PixelItemIcon({ kind, size = 36 }: { kind: PixelItemKind; size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (context) paintPixelItem(context, kind);
  }, [kind]);

  return (
    <Box
      component="canvas"
      ref={canvasRef}
      width={32}
      height={32}
      role="img"
      aria-label={kind}
      sx={{ display: "block", width: size, height: size, flex: "0 0 auto", imageRendering: "pixelated" }}
    />
  );
}