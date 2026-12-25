"use client";

import { useEffect, useRef } from "react";
import { D20_FACES, D20_FACE_VALUES, D20_VERTICES, cross3, dot3, faceCenter, faceIndexForValue, keptDieIndex, normalize, type D20RollMode, type Vec3 } from "@/jianghu/d20-geometry";

type Props = { values: number[]; kept: number; mode?: D20RollMode; success: boolean; animate: boolean; duration?: number };
const WIDTH = 340;
const HEIGHT = 176;
const FRONT: Vec3 = [0, 0, 1];

function rotate(v: Vec3, axis: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle), s = Math.sin(angle), d = dot3(axis, v) * (1 - c), x = cross3(axis, v);
  return [
    v[0] * c + x[0] * s + axis[0] * d,
    v[1] * c + x[1] * s + axis[1] * d,
    v[2] * c + x[2] * s + axis[2] * d,
  ];
}

function alignFaceToFront(v: Vec3, faceIndex: number): Vec3 {
  const normal = faceCenter(faceIndex);
  const axisRaw = cross3(normal, FRONT);
  const axisLength = Math.hypot(...axisRaw);
  if (axisLength < 1e-8) return dot3(normal, FRONT) > 0 ? v : rotate(v, [1, 0, 0], Math.PI);
  const axis = normalize(axisRaw);
  const angle = Math.acos(Math.max(-1, Math.min(1, dot3(normal, FRONT))));
  return rotate(v, axis, angle);
}

function seededAxis(value: number, index: number): Vec3 {
  const seed = (value * 73856093 + (index + 1) * 19349663) >>> 0;
  const component = (shift: number) => (((seed >>> shift) & 1023) / 511.5) - 1;
  return normalize([component(0), component(10), component(20)]);
}

export default function D20Stage({ values, kept, mode = "normal", success, animate, duration = 1400 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const valuesKey = values.join(",");
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || values.length === 0) return;

    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    canvas.width = Math.round(WIDTH * dpr);
    canvas.height = Math.round(HEIGHT * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    const dieValues = valuesKey.split(",").map(Number);
    const keptIndex = keptDieIndex(dieValues, kept, mode);
    const axes = dieValues.map(seededAxis);
    const faces = D20_FACES.map((face, index) => ({ face, index, normal: faceCenter(index) }));
    const start = performance.now();
    let frame = 0;
    let cancelled = false;

    const draw = (now: number) => {
      if (cancelled) return;
      const progress = animate ? Math.max(0, Math.min(1, (now - start) / duration)) : 1;
      const ease = 1 - Math.pow(1 - progress, 3);
      context.clearRect(0, 0, WIDTH, HEIGHT);
      dieValues.forEach((rolledValue, dieIndex) => {
        const radius = dieValues.length > 1 ? 43 : 57;
        const x = WIDTH * (dieIndex + 1) / (dieValues.length + 1);
        const lift = animate ? Math.sin(progress * Math.PI * 4) * (1 - progress) * 28 : 0;
        const y = HEIGHT - radius - 18 - Math.max(0, lift);
        const targetFace = faceIndexForValue(rolledValue);
        const axis = axes[dieIndex];
        const angle = (1 - ease) * Math.PI * (8 + dieIndex * 2);
        const transform = (point: Vec3) => rotate(alignFaceToFront(point, targetFace), axis, angle);
        const projected = faces.map((item) => ({ ...item, center: transform(item.normal) }))
          .sort((a, b) => a.center[2] - b.center[2]);

        context.fillStyle = "rgba(0,0,0,.28)";
        context.beginPath();
        context.ellipse(x, HEIGHT - 10, radius * (1 - Math.max(0, lift) / 100), 7, 0, 0, Math.PI * 2);
        context.fill();

        for (const item of projected) {
          if (item.center[2] <= 0.015) continue;
          const points = item.face.map((vertexIndex) => transform(D20_VERTICES[vertexIndex]));
          const light = Math.max(0, dot3(normalize(item.center), normalize([-0.4, 0.65, 0.8])));
          context.beginPath();
          points.forEach((point, pointIndex) => {
            const px = x + point[0] * radius;
            const py = y - point[1] * radius;
            if (pointIndex === 0) context.moveTo(px, py); else context.lineTo(px, py);
          });
          context.closePath();
          const isKeptFace = item.index === targetFace && dieIndex === keptIndex && progress >= 1;
          const hue = isKeptFace ? (success ? 132 : 5) : 38;
          context.fillStyle = `hsl(${hue} 48% ${18 + light * 35}%)`;
          context.fill();
          context.strokeStyle = "rgba(245,225,190,.8)";
          context.lineWidth = 1.15;
          context.stroke();

          if (item.center[2] < 0.34) continue;
          const labelPoint = transform(item.normal);
          const alpha = item.index === targetFace ? 1 : Math.min(0.86, 0.28 + item.center[2] * 0.5);
          context.fillStyle = `rgba(255,248,232,${alpha})`;
          context.font = `700 ${Math.max(8, radius * 0.19 * item.center[2])}px Georgia, serif`;
          context.textAlign = "center";
          context.textBaseline = "middle";
          context.fillText(String(D20_FACE_VALUES[item.index]), x + labelPoint[0] * radius * 0.78, y - labelPoint[1] * radius * 0.78);
        }
      });
      if (animate && progress < 1) frame = requestAnimationFrame(draw);
    };

    if (animate) frame = requestAnimationFrame(draw);
    else draw(start);
    return () => {
      cancelled = true;
      if (frame) cancelAnimationFrame(frame);
    };
  }, [valuesKey, values.length, kept, mode, success, animate, duration]);

  return <canvas ref={canvasRef} aria-hidden="true" data-testid="d20-canvas" data-animated={animate ? "true" : "false"}
    style={{ width: "100%", maxWidth: WIDTH, aspectRatio: `${WIDTH} / ${HEIGHT}`, display: "block", margin: "0 auto" }} />;
}
