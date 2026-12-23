"use client";

import { useEffect, useRef } from "react";
import { Box } from "@mui/material";
import { LOADING_SCENE_HEIGHT, LOADING_SCENE_WIDTH, paintLoadingScene } from "@/jianghu/pixel/loadingScene";

export default function JianghuLoadingArtwork() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!context) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let lastPaint = 0;
    const render = (now: number) => {
      if (now - lastPaint >= 100) {
        paintLoadingScene(context, now / 1000);
        lastPaint = now;
      }
      frame = window.requestAnimationFrame(render);
    };

    paintLoadingScene(context, 0);
    if (!reduceMotion) frame = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <Box
      aria-hidden="true"
      sx={{
        width: "100%",
        maxWidth: 720,
        aspectRatio: "16 / 9",
        overflow: "hidden",
        border: "1px solid rgba(210, 195, 158, .2)",
        borderRadius: 2,
        backgroundColor: "#263d43",
        boxShadow: "0 18px 54px rgba(0,0,0,.3)",
      }}
    >
      <canvas
        ref={canvasRef}
        width={LOADING_SCENE_WIDTH}
        height={LOADING_SCENE_HEIGHT}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          imageRendering: "pixelated",
        }}
      />
    </Box>
  );
}
