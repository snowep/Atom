"use client";

import { useEffect, useRef } from "react";
import { Box } from "@mui/material";
import { characterPartCatalog, type CharacterParts } from "@/jianghu/character-assets";
import { resolveCharacterRasterLayers } from "@/jianghu/character-raster-assets";

type Props = { parts: CharacterParts; size?: number; label?: string; onCanvasReady?: (canvas: HTMLCanvasElement | null) => void };

function drawPortrait(ctx: CanvasRenderingContext2D, parts: CharacterParts) {
  const part = (id: string) => characterPartCatalog[id];
  const face = part(parts.face);
  const eyes = part(parts.eyes);
  const hair = part(parts.hair);
  const outfit = part(parts.outfit);
  const outerwear = part(parts.outerwear);
  const belt = part(parts.belt);
  const headwear = part(parts.headwear);
  const accessory = part(parts.accessory);
  const weapon = part(parts.weapon);
  const backdrop = part(parts.backdrop);
  const expression = parts.expression;

  const paper = "#e9e1d1";
  const ink = "#292522";
  const stroke = (width = 3) => { ctx.lineWidth = width; ctx.strokeStyle = ink; ctx.lineJoin = "round"; ctx.lineCap = "round"; };
  const fillPath = (draw: () => void, color: string | CanvasGradient | CanvasPattern, outline = true) => {
    ctx.beginPath(); draw(); ctx.fillStyle = color; ctx.fill();
    if (outline) { stroke(3); ctx.stroke(); }
  };

  ctx.clearRect(0, 0, 320, 400);
  const sky = ctx.createLinearGradient(0, 0, 0, 400);
  sky.addColorStop(0, backdrop.color);
  sky.addColorStop(1, "#18201f");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 320, 400);

  // Layered shan-shui backdrop.
  ctx.globalAlpha = .62;
  fillPath(() => { ctx.moveTo(0, 220); ctx.lineTo(64, 105); ctx.lineTo(108, 166); ctx.lineTo(170, 68); ctx.lineTo(245, 190); ctx.lineTo(290, 118); ctx.lineTo(320, 174); ctx.lineTo(320, 400); ctx.lineTo(0, 400); }, "#283638", false);
  ctx.globalAlpha = .9;
  fillPath(() => { ctx.moveTo(0, 270); ctx.quadraticCurveTo(80, 190, 138, 252); ctx.quadraticCurveTo(225, 170, 320, 250); ctx.lineTo(320, 400); ctx.lineTo(0, 400); }, "#1c2928", false);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = backdrop.accent; ctx.globalAlpha = .28; stroke(2);
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-15, 270 + i * 18); ctx.quadraticCurveTo(110, 244 + i * 12, 335, 272 + i * 16); ctx.stroke(); }
  ctx.globalAlpha = 1;
  const mist = ctx.createLinearGradient(0, 210, 0, 350);
  mist.addColorStop(0, "rgba(230,225,210,0)"); mist.addColorStop(.5, "rgba(230,225,210,.17)"); mist.addColorStop(1, "rgba(230,225,210,0)");
  ctx.fillStyle = mist; ctx.fillRect(0, 205, 320, 145);

  // Back hair and tied tail.
  const hairColor = hair.color;
  if (parts.hair === "hair-long" || parts.hair === "hair-braid") {
    fillPath(() => { ctx.moveTo(93, 95); ctx.quadraticCurveTo(55, 180, 78, 292); ctx.quadraticCurveTo(90, 315, 105, 280); ctx.lineTo(116, 135); }, hairColor);
    fillPath(() => { ctx.moveTo(216, 96); ctx.quadraticCurveTo(258, 174, 236, 286); ctx.quadraticCurveTo(222, 315, 207, 274); ctx.lineTo(199, 130); }, hairColor);
  }
  if (parts.hair === "hair-braid") {
    stroke(8); ctx.strokeStyle = hairColor; ctx.beginPath(); ctx.moveTo(220, 125); ctx.bezierCurveTo(266, 170, 224, 222, 251, 278); ctx.stroke();
    ctx.strokeStyle = hair.accent; stroke(2); for (let y = 150; y < 270; y += 19) { ctx.beginPath(); ctx.moveTo(233, y); ctx.lineTo(247, y + 8); ctx.stroke(); }
  }

  // Body silhouette and layered robes.
  const shoulder = parts.build === "build-broad" ? 34 : parts.build === "build-slim" ? 15 : 25;
  const torso = ctx.createLinearGradient(0, 220, 0, 400);
  torso.addColorStop(0, outfit.color); torso.addColorStop(1, "#24272a");
  fillPath(() => {
    ctx.moveTo(160 - shoulder - 45, 214); ctx.quadraticCurveTo(160 - shoulder, 188, 160 - 35, 196);
    ctx.lineTo(160 + 35, 196); ctx.quadraticCurveTo(160 + shoulder, 188, 160 + shoulder + 45, 214);
    ctx.quadraticCurveTo(300, 285, 300, 400); ctx.lineTo(20, 400); ctx.quadraticCurveTo(20, 285, 160 - shoulder - 45, 214);
  }, torso);
  // Inner collar.
  fillPath(() => { ctx.moveTo(119, 192); ctx.lineTo(160, 252); ctx.lineTo(201, 192); ctx.lineTo(183, 183); ctx.lineTo(160, 215); ctx.lineTo(137, 183); }, outfit.accent);
  fillPath(() => { ctx.moveTo(137, 198); ctx.lineTo(160, 242); ctx.lineTo(183, 198); ctx.lineTo(170, 205); ctx.lineTo(160, 224); ctx.lineTo(150, 205); }, paper, false);
  // Outer coat / mantle.
  if (parts.outerwear !== "outerwear-none") {
    fillPath(() => { ctx.moveTo(113, 202); ctx.quadraticCurveTo(74, 198, 58, 245); ctx.lineTo(26, 400); ctx.lineTo(105, 400); ctx.lineTo(145, 260); }, outerwear.color);
    fillPath(() => { ctx.moveTo(207, 202); ctx.quadraticCurveTo(246, 198, 262, 245); ctx.lineTo(294, 400); ctx.lineTo(215, 400); ctx.lineTo(175, 260); }, outerwear.color);
    stroke(2); ctx.strokeStyle = outerwear.accent; ctx.globalAlpha = .8;
    ctx.beginPath(); ctx.moveTo(111, 211); ctx.quadraticCurveTo(91, 294, 76, 382); ctx.moveTo(209, 211); ctx.quadraticCurveTo(229, 294, 244, 382); ctx.stroke(); ctx.globalAlpha = 1;
  }
  // Robe folds and brush-like linework.
  stroke(2); ctx.strokeStyle = outfit.accent; ctx.globalAlpha = .6;
  [[118,260,95,372],[142,260,132,390],[202,260,225,375],[176,274,188,390],[160,260,160,386]].forEach(([x1,y1,x2,y2]) => { ctx.beginPath(); ctx.moveTo(x1,y1); ctx.quadraticCurveTo((x1+x2)/2-8, (y1+y2)/2, x2,y2); ctx.stroke(); });
  ctx.globalAlpha = 1;
  // Waist sash.
  fillPath(() => { ctx.moveTo(73, 300); ctx.quadraticCurveTo(160, 320, 247, 300); ctx.lineTo(245, 326); ctx.quadraticCurveTo(160, 345, 75, 326); }, belt.color);
  fillPath(() => { ctx.moveTo(164, 320); ctx.lineTo(195, 332); ctx.lineTo(184, 365); ctx.lineTo(160, 344); }, belt.accent);

  // Neck and face.
  fillPath(() => { ctx.moveTo(139, 164); ctx.lineTo(137, 207); ctx.quadraticCurveTo(160, 225, 183, 207); ctx.lineTo(181, 164); }, face.color);
  const faceWidth = parts.face === "face-refined" ? 43 : parts.face === "face-weathered" ? 51 : 47;
  const faceGradient = ctx.createLinearGradient(115, 78, 205, 195);
  faceGradient.addColorStop(0, "#e4c2a4"); faceGradient.addColorStop(.65, face.color); faceGradient.addColorStop(1, face.accent);
  fillPath(() => { ctx.moveTo(160 - faceWidth, 89); ctx.quadraticCurveTo(160 - faceWidth - 5, 165, 160, 190); ctx.quadraticCurveTo(160 + faceWidth + 5, 165, 160 + faceWidth, 89); ctx.quadraticCurveTo(160, 47, 160 - faceWidth, 89); }, faceGradient);
  // Face shadow and cheek planes.
  ctx.globalAlpha = .22; fillPath(() => { ctx.moveTo(160, 90); ctx.quadraticCurveTo(190, 130, 160, 185); ctx.quadraticCurveTo(145, 169, 150, 130); }, "#714d43", false); ctx.globalAlpha = 1;
  // Eyes, brows and gaze.
  const eyeY = 127;
  stroke(4); ctx.strokeStyle = "#352624";
  ctx.beginPath();
  ctx.moveTo(119, eyeY - 8); ctx.quadraticCurveTo(137, eyeY - 18, 150, eyeY - 7);
  ctx.moveTo(170, eyeY - 7); ctx.quadraticCurveTo(184, eyeY - 18, 201, eyeY - 8); ctx.stroke();
  ctx.fillStyle = "#f2e5d8";
  ctx.beginPath(); ctx.ellipse(135, eyeY, 13, parts.eyes === "eyes-tired" ? 4 : 6, 0, 0, Math.PI * 2); ctx.ellipse(185, eyeY, 13, parts.eyes === "eyes-tired" ? 4 : 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = eyes.color;
  ctx.beginPath(); ctx.ellipse(137, eyeY, 3.6, 5, 0, 0, Math.PI * 2); ctx.ellipse(183, eyeY, 3.6, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#171516"; ctx.beginPath(); ctx.arc(138, eyeY, 1.8, 0, Math.PI * 2); ctx.arc(184, eyeY, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = face.accent; stroke(2); ctx.beginPath(); ctx.moveTo(160, 132); ctx.lineTo(155, 151); ctx.lineTo(162, 154); ctx.stroke();
  ctx.strokeStyle = expression === "expression-smirk" ? "#5f3830" : "#754b40"; stroke(2.6);
  ctx.beginPath();
  if (expression === "expression-smirk") {
    ctx.moveTo(151, 169);
    ctx.quadraticCurveTo(167, 175, 179, 165);
  } else if (expression === "expression-determined") {
    ctx.moveTo(151, 171);
    ctx.lineTo(170, 171);
  } else {
    ctx.moveTo(151, 168);
    ctx.quadraticCurveTo(160, 173, 169, 168);
  }
  ctx.stroke();

  // Front hair / fringe.
  fillPath(() => {
    ctx.moveTo(112, 101); ctx.quadraticCurveTo(106, 53, 160, 48); ctx.quadraticCurveTo(214, 53, 208, 101);
    ctx.quadraticCurveTo(193, 82, 181, 94); ctx.quadraticCurveTo(166, 111, 157, 91);
    ctx.quadraticCurveTo(141, 112, 130, 93); ctx.quadraticCurveTo(119, 86, 112, 101);
  }, hairColor);
  stroke(2); ctx.strokeStyle = hair.accent; ctx.globalAlpha = .6;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(124 + i * 16, 67); ctx.quadraticCurveTo(132 + i * 13, 84, 128 + i * 13, 99); ctx.stroke(); }
  ctx.globalAlpha = 1;
  if (parts.hair === "hair-topknot") {
    fillPath(() => { ctx.moveTo(145, 58); ctx.quadraticCurveTo(129, 8, 164, 14); ctx.quadraticCurveTo(191, 21, 171, 59); }, hairColor);
    stroke(3); ctx.strokeStyle = hair.accent; ctx.beginPath(); ctx.moveTo(145, 39); ctx.quadraticCurveTo(161, 46, 177, 35); ctx.stroke();
  }

  // Headwear and small accessories.
  if (parts.headwear === "headwear-hat") {
    fillPath(() => { ctx.moveTo(67, 82); ctx.quadraticCurveTo(160, 20, 253, 82); ctx.lineTo(239, 94); ctx.quadraticCurveTo(160, 76, 81, 94); }, headwear.color);
    stroke(2); ctx.strokeStyle = headwear.accent; ctx.beginPath(); ctx.moveTo(90, 84); ctx.quadraticCurveTo(160, 56, 230, 84); ctx.stroke();
  } else if (parts.headwear === "headwear-pin") {
    stroke(4); ctx.strokeStyle = headwear.color; ctx.beginPath(); ctx.moveTo(165, 37); ctx.lineTo(224, 25); ctx.stroke();
    ctx.fillStyle = headwear.accent; ctx.beginPath(); ctx.arc(224, 25, 5, 0, Math.PI * 2); ctx.fill();
  }
  if (parts.accessory === "accessory-jade") {
    fillPath(() => { ctx.moveTo(160, 257); ctx.lineTo(150, 273); ctx.lineTo(160, 291); ctx.lineTo(170, 273); }, accessory.color);
    stroke(2); ctx.strokeStyle = accessory.accent; ctx.beginPath(); ctx.moveTo(160, 260); ctx.lineTo(160, 285); ctx.stroke();
  } else if (parts.accessory === "accessory-beads") {
    stroke(5); ctx.strokeStyle = accessory.color; ctx.setLineDash([2, 6]); ctx.beginPath(); ctx.arc(160, 236, 31, .25, Math.PI - .25); ctx.stroke(); ctx.setLineDash([]);
  }

  // Weapon is deliberately a separate final layer.
  if (parts.weapon === "weapon-straight-sword") {
    ctx.save(); ctx.translate(260, 218); ctx.rotate(.25);
    fillPath(() => { ctx.moveTo(-4, 0); ctx.lineTo(4, 0); ctx.lineTo(5, -152); ctx.lineTo(0, -174); ctx.lineTo(-5, -152); }, weapon.color);
    stroke(2); ctx.strokeStyle = weapon.accent; ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.stroke();
    ctx.fillStyle = "#8c6948"; ctx.fillRect(-3, 0, 6, 28); ctx.restore();
  } else if (parts.weapon === "weapon-spear") {
    stroke(5); ctx.strokeStyle = "#8a6848"; ctx.beginPath(); ctx.moveTo(267, 378); ctx.lineTo(235, 90); ctx.stroke();
    fillPath(() => { ctx.moveTo(235, 75); ctx.lineTo(224, 102); ctx.lineTo(236, 95); ctx.lineTo(245, 103); }, weapon.color);
  } else {
    stroke(7); ctx.strokeStyle = weapon.color; ctx.beginPath(); ctx.moveTo(255, 278); ctx.lineTo(278, 342); ctx.stroke();
    stroke(3); ctx.strokeStyle = weapon.accent; ctx.beginPath(); ctx.moveTo(246, 286); ctx.lineTo(266, 278); ctx.stroke();
  }

  // Fine ink contours and paper grain.
  ctx.globalAlpha = .12; stroke(1); ctx.strokeStyle = paper;
  for (let i = 0; i < 22; i++) { const x = (i * 47) % 320; const y = (i * 83) % 400; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 5 + (i % 4) * 3, y + 1); ctx.stroke(); }
  ctx.globalAlpha = 1;
  const vignette = ctx.createRadialGradient(160, 170, 80, 160, 190, 260);
  vignette.addColorStop(0, "rgba(0,0,0,0)"); vignette.addColorStop(1, "rgba(0,0,0,.48)");
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, 320, 400);
}

export default function CharacterAssetCanvas({ parts, size = 190, label = "Modular character portrait", onCanvasReady }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    onCanvasReady?.(canvasRef.current);
    return () => onCanvasReady?.(null);
  }, [onCanvasReady]);
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const scale = 2;
    canvas.width = 640;
    canvas.height = 800;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    drawPortrait(context, parts);

    let cancelled = false;
    const images = resolveCharacterRasterLayers(parts).map((layer) => {
      const image = new Image();
      image.decoding = "async";
      image.src = layer.src;
      return new Promise<{ order: number; image: HTMLImageElement } | null>((resolve) => {
        image.onload = () => resolve({ order: layer.order, image });
        image.onerror = () => resolve(null);
      });
    });
    void Promise.all(images).then((loaded) => {
      if (cancelled || loaded.some((layer) => layer === null)) return;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      for (const layer of loaded) {
        if (!layer) continue;
        context.globalAlpha = 1;
        context.globalCompositeOperation = "source-over";
        context.drawImage(layer.image, 0, 0, 640, 800);
      }
      context.globalAlpha = 1;
      context.globalCompositeOperation = "source-over";
    });
    return () => { cancelled = true; };
  }, [parts]);
  return (
    <Box role="img" aria-label={label} sx={{ width: size, height: size * 1.25, mx: "auto", overflow: "hidden", borderRadius: 2, border: "1px solid rgba(194,161,107,.38)", bgcolor: "#1c211f", boxShadow: "inset 0 0 35px rgba(0,0,0,.5)" }}>
      <canvas ref={canvasRef} width={640} height={800} style={{ display: "block", width: "100%", height: "100%" }} aria-hidden="true" />
    </Box>
  );
}
