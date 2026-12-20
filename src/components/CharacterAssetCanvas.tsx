"use client";

import { useEffect, useMemo, useRef } from "react";
import { Box } from "@mui/material";
import type { CharacterParts } from "@/jianghu/character-assets";
import { resolveCharacterSvgLayers } from "@/jianghu/character-svg-assets";

type Props = {
  parts: CharacterParts;
  size?: number;
  height?: number;
  label?: string;
  view?: "half" | "full" | "heads" | "atlas";
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
};

const OUTPUT_WIDTH = 1280;
const OUTPUT_HEIGHT = 1600;
const HALF_BODY_HEIGHT = 560;

export default function CharacterAssetCanvas({
  parts,
  size = 190,
  height: fixedHeight,
  label = "Jianghu character",
  view = "half",
  onCanvasReady,
}: Props) {
  const exportCanvasRef = useRef<HTMLCanvasElement>(null);
  const layers = useMemo(() => resolveCharacterSvgLayers(parts), [parts]);
  const signature = layers.map((layer) => layer.src).join("|");
  const isFull = view === "full";
  const sourceHeight = isFull ? CHARACTER_HEIGHT : HALF_BODY_HEIGHT;
  const frameHeight = fixedHeight ?? size * (sourceHeight / CHARACTER_WIDTH);
  const frameWidth = fixedHeight ? fixedHeight * (CHARACTER_WIDTH / sourceHeight) : size;

  useEffect(() => {
    const canvas = exportCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || layers.length === 0) {
      onCanvasReady?.(null);
      return;
    }

    let cancelled = false;
    const images = layers.map((layer) => {
      const image = new Image();
      image.src = layer.src;
      return image;
    });

    onCanvasReady?.(null);
    Promise.all(images.map((image) => new Promise<void>((resolve, reject) => {
      if (image.complete && image.naturalWidth > 0) {
        resolve();
        return;
      }
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Character SVG layer failed to load"));
    }))).then(() => {
      if (cancelled) return;
      canvas.width = OUTPUT_WIDTH;
      canvas.height = isFull ? OUTPUT_HEIGHT : OUTPUT_WIDTH * (HALF_BODY_HEIGHT / CHARACTER_WIDTH);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      for (const image of images) {
        context.drawImage(
          image,
          0,
          0,
          CHARACTER_WIDTH,
          sourceHeight,
          0,
          0,
          OUTPUT_WIDTH,
          canvas.height,
        );
      }
      onCanvasReady?.(canvas);
    }).catch(() => {
      if (!cancelled) onCanvasReady?.(null);
    });

    return () => {
      cancelled = true;
      onCanvasReady?.(null);
    };
  }, [signature, layers, isFull, sourceHeight, onCanvasReady]);

  return (
    <Box
      role="img"
      aria-label={label}
      sx={{
        position: "relative",
        width: frameWidth,
        height: frameHeight,
        mx: "auto",
        overflow: "hidden",
        borderRadius: 2,
        border: "1px solid rgba(194,161,107,.3)",
        background: "linear-gradient(155deg, #242629 0%, #17191b 58%, #20201f 100%)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,.045), 0 10px 26px rgba(0,0,0,.22)",
      }}
    >
      {layers.map((layer) => (
        <Box
          key={layer.slot}
          component="img"
          src={layer.src}
          alt=""
          aria-hidden="true"
          draggable={false}
          sx={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: isFull ? 0 : "auto",
            display: "block",
            width: "100%",
            height: isFull ? "100%" : "auto",
            maxWidth: "none",
            userSelect: "none",
            pointerEvents: "none",
          }}
        />
      ))}
      <canvas
        ref={exportCanvasRef}
        width={OUTPUT_WIDTH}
        height={OUTPUT_HEIGHT}
        aria-hidden="true"
        style={{ display: "none" }}
      />
    </Box>
  );
}

const CHARACTER_WIDTH = 640;
const CHARACTER_HEIGHT = 800;
