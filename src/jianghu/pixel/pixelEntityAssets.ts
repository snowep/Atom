/** Reusable canvas-drawn pixel entities for Jianghu scenes and encounter surfaces. */
export type PixelCreatureKind = "iron-tusk-boar" | "shadow-wolf" | "cave-bat" | "jade-crane" | "mountain-deer" | "wild-hare" | "mountain-pheasant";
export type PixelPropKind = "herb-patch" | "training-dummy" | "ore-vein" | "stone-lantern" | "market-crates" | "spirit-lotus" | "medicine-basket" | "weapon-rack" | "campfire";

type PixelContext = CanvasRenderingContext2D;

function px(c: PixelContext, color: string, x: number, y: number, width = 1, height = 1): void {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(width)), Math.max(1, Math.round(height)));
}

function triangle(c: PixelContext, color: string, x: number, y: number, width: number, height: number): void {
  for (let row = 0; row < height; row += 1) {
    const inset = Math.floor((height - row - 1) / 2);
    px(c, color, x + inset, y + row, width - inset * 2, 1);
  }
}

/** Draws a side-on 24px-class creature sprite. x is its left edge; base is ground level. */
export function paintPixelCreature(
  c: PixelContext,
  kind: PixelCreatureKind,
  x: number,
  base: number,
  scale = 1,
): void {
  c.save();
  c.translate(Math.round(x), Math.round(base));
  c.scale(scale, scale);
  c.imageSmoothingEnabled = false;

  switch (kind) {
    case "iron-tusk-boar":
      px(c, "rgba(0,0,0,.34)", 2, -1, 27, 2);
      px(c, "#30251f", 4, -12, 18, 9);
      px(c, "#6e4931", 6, -14, 15, 8);
      px(c, "#9b6a43", 9, -14, 9, 3);
      px(c, "#4b3025", 17, -15, 9, 7);
      px(c, "#b17b4e", 21, -13, 6, 4);
      px(c, "#241d1a", 24, -12, 4, 3);
      triangle(c, "#d8c49a", 20, -8, 4, 4);
      triangle(c, "#d8c49a", 25, -8, 4, 4);
      px(c, "#e0bd75", 18, -15, 3, 2);
      px(c, "#1b1715", 23, -14, 1, 1);
      px(c, "#38241d", 5, -5, 4, 5);
      px(c, "#38241d", 17, -5, 4, 5);
      px(c, "#171312", 4, -1, 5, 1);
      px(c, "#171312", 16, -1, 5, 1);
      px(c, "#9b6a43", 0, -12, 5, 2);
      px(c, "#c18b56", 0, -14, 2, 2);
      break;

    case "shadow-wolf":
      px(c, "rgba(0,0,0,.34)", 1, -1, 26, 2);
      px(c, "#20272d", 5, -11, 16, 8);
      px(c, "#46545a", 7, -13, 11, 6);
      px(c, "#728080", 10, -13, 7, 2);
      px(c, "#29343a", 17, -14, 7, 7);
      px(c, "#56666a", 19, -16, 5, 5);
      triangle(c, "#20272d", 18, -19, 4, 5);
      px(c, "#aeb6a5", 23, -12, 5, 3);
      px(c, "#191d20", 26, -12, 2, 2);
      px(c, "#d6a15f", 22, -14, 1, 1);
      px(c, "#20272d", 1, -13, 5, 2);
      px(c, "#46545a", 0, -16, 3, 3);
      px(c, "#252b30", 7, -5, 3, 5);
      px(c, "#252b30", 16, -5, 3, 5);
      px(c, "#15191c", 6, -1, 4, 1);
      px(c, "#15191c", 15, -1, 4, 1);
      break;

    case "cave-bat":
      px(c, "rgba(0,0,0,.28)", 3, -1, 22, 2);
      triangle(c, "#283044", 0, -14, 13, 10);
      triangle(c, "#283044", 15, -14, 13, 10);
      px(c, "#4c536b", 3, -13, 8, 5);
      px(c, "#4c536b", 17, -13, 8, 5);
      px(c, "#181c2a", 10, -13, 8, 11);
      px(c, "#565d76", 11, -14, 6, 7);
      triangle(c, "#181c2a", 10, -19, 4, 6);
      triangle(c, "#181c2a", 14, -19, 4, 6);
      px(c, "#e0bd75", 11, -12, 2, 2);
      px(c, "#e0bd75", 15, -12, 2, 2);
      px(c, "#b84a48", 13, -8, 2, 2);
      px(c, "#181c2a", 7, -6, 3, 4);
      px(c, "#181c2a", 18, -6, 3, 4);
      break;

    case "mountain-deer":
      px(c, "rgba(0,0,0,.3)", 3, -1, 26, 2);
      px(c, "#50392b", 6, -13, 16, 8);
      px(c, "#8a6948", 8, -15, 13, 7);
      px(c, "#b18c60", 10, -14, 8, 3);
      px(c, "#71543a", 19, -19, 7, 7);
      px(c, "#a7855a", 21, -20, 6, 4);
      px(c, "#29231e", 25, -19, 1, 1);
      px(c, "#a7855a", 24, -23, 2, 4);
      px(c, "#a7855a", 21, -25, 2, 3);
      px(c, "#a7855a", 25, -26, 3, 2);
      px(c, "#a7855a", 19, -22, 2, 2);
      px(c, "#71543a", 7, -6, 2, 6);
      px(c, "#71543a", 18, -6, 2, 6);
      px(c, "#29231e", 6, -1, 4, 1);
      px(c, "#29231e", 17, -1, 4, 1);
      px(c, "#50392b", 3, -14, 5, 2);
      break;

    case "wild-hare":
      px(c, "rgba(0,0,0,.28)", 2, -1, 19, 2);
      px(c, "#55463b", 4, -9, 12, 7);
      px(c, "#a18a72", 7, -11, 9, 6);
      px(c, "#c9b69b", 9, -10, 5, 3);
      px(c, "#a18a72", 14, -13, 6, 6);
      px(c, "#d7c2a5", 16, -16, 2, 8);
      px(c, "#a18a72", 19, -18, 2, 9);
      px(c, "#d7c2a5", 20, -18, 1, 6);
      px(c, "#291f1b", 18, -12, 1, 1);
      px(c, "#a56c5d", 20, -10, 2, 1);
      px(c, "#55463b", 5, -4, 3, 4);
      px(c, "#55463b", 14, -4, 3, 4);
      px(c, "#d7c2a5", 2, -8, 4, 3);
      break;

    case "mountain-pheasant":
      px(c, "rgba(0,0,0,.28)", 1, -1, 24, 2);
      triangle(c, "#765038", 0, -15, 10, 11);
      px(c, "#573b2b", 7, -11, 13, 8);
      px(c, "#9d6b42", 9, -13, 10, 6);
      px(c, "#bd8e52", 11, -12, 6, 3);
      px(c, "#713f36", 17, -16, 6, 7);
      px(c, "#b77a48", 19, -20, 5, 5);
      px(c, "#2b211b", 22, -18, 1, 1);
      triangle(c, "#d8b96f", 24, -17, 4, 3);
      px(c, "#a8483d", 18, -22, 3, 3);
      px(c, "#51382b", 10, -4, 2, 4);
      px(c, "#51382b", 16, -4, 2, 4);
      px(c, "#c7a15a", 9, -1, 4, 1);
      px(c, "#c7a15a", 15, -1, 4, 1);
      break;

    case "jade-crane":
      px(c, "rgba(0,0,0,.3)", 4, -1, 22, 2);
      px(c, "#263d38", 7, -10, 13, 7);
      px(c, "#e0dfcb", 8, -13, 11, 6);
      px(c, "#f0efdc", 10, -13, 6, 4);
      triangle(c, "#f0efdc", 0, -14, 12, 9);
      px(c, "#a9c4b2", 3, -13, 8, 5);
      px(c, "#f0efdc", 17, -16, 4, 8);
      px(c, "#e0dfcb", 18, -20, 5, 5);
      px(c, "#a73d3b", 19, -22, 3, 3);
      triangle(c, "#c7a15a", 22, -18, 5, 3);
      px(c, "#253b35", 10, -4, 2, 4);
      px(c, "#253b35", 17, -4, 2, 4);
      px(c, "#c7a15a", 9, -1, 4, 1);
      px(c, "#c7a15a", 16, -1, 4, 1);
      break;
  }

  c.restore();
}

/** Draws small foreground props with a shared ground-line convention. */
export function paintPixelProp(
  c: PixelContext,
  kind: PixelPropKind,
  x: number,
  base: number,
  scale = 1,
): void {
  c.save();
  c.translate(Math.round(x), Math.round(base));
  c.scale(scale, scale);
  c.imageSmoothingEnabled = false;

  switch (kind) {
    case "herb-patch":
      px(c, "rgba(0,0,0,.25)", 0, -1, 22, 2);
      px(c, "#37583e", 9, -8, 2, 7);
      px(c, "#5d8a55", 5, -10, 5, 3);
      px(c, "#79a96b", 2, -12, 4, 3);
      px(c, "#477947", 12, -10, 5, 3);
      px(c, "#83b06d", 15, -12, 4, 3);
      px(c, "#4b7848", 7, -5, 3, 3);
      px(c, "#b9c77b", 5, -14, 2, 2);
      px(c, "#d7c98a", 15, -15, 2, 2);
      px(c, "#e7dfb4", 16, -14, 1, 1);
      break;

    case "training-dummy":
      px(c, "rgba(0,0,0,.25)", 1, -1, 20, 2);
      px(c, "#65472e", 9, -20, 4, 19);
      px(c, "#9a7045", 10, -19, 2, 17);
      px(c, "#5b3c29", 3, -15, 16, 4);
      px(c, "#a47b4b", 4, -14, 14, 2);
      px(c, "#65472e", 8, -23, 6, 4);
      px(c, "#c8a15a", 10, -14, 2, 2);
      px(c, "#40352c", 5, -4, 12, 3);
      break;

    case "ore-vein":
      px(c, "rgba(0,0,0,.3)", 0, -1, 25, 2);
      px(c, "#4b5156", 2, -10, 21, 10);
      px(c, "#747a7d", 5, -13, 14, 5);
      px(c, "#363d43", 3, -5, 19, 4);
      triangle(c, "#83c2b6", 7, -18, 5, 9);
      triangle(c, "#b5e0cb", 8, -17, 3, 7);
      triangle(c, "#668eb4", 15, -15, 6, 8);
      px(c, "#d2e9d1", 9, -13, 2, 2);
      break;

    case "stone-lantern":
      px(c, "rgba(0,0,0,.3)", 1, -1, 18, 2);
      px(c, "#626c69", 7, -21, 7, 4);
      px(c, "#858d82", 8, -20, 5, 2);
      px(c, "#4b5754", 9, -17, 3, 11);
      px(c, "#c49a50", 5, -16, 11, 2);
      px(c, "#e5ba61", 6, -14, 9, 7);
      px(c, "#f5e3a0", 8, -13, 5, 5);
      px(c, "#56615e", 5, -7, 11, 2);
      px(c, "#626c69", 7, -5, 7, 4);
      break;

    case "market-crates":
      px(c, "rgba(0,0,0,.3)", 0, -1, 26, 2);
      px(c, "#754b2e", 1, -12, 11, 11);
      px(c, "#b27a45", 2, -11, 9, 8);
      px(c, "#68432c", 3, -10, 2, 7);
      px(c, "#68432c", 8, -10, 2, 7);
      px(c, "#754b2e", 13, -9, 12, 8);
      px(c, "#c18a51", 14, -8, 10, 6);
      px(c, "#70472d", 17, -8, 2, 6);
      px(c, "#70472d", 13, -6, 12, 2);
      px(c, "#e0bf7a", 4, -12, 5, 2);
      break;

    case "medicine-basket":
      px(c, "rgba(0,0,0,.28)", 1, -1, 24, 2);
      px(c, "#714b30", 3, -10, 19, 9);
      px(c, "#b27b45", 5, -11, 15, 7);
      px(c, "#6c432c", 4, -9, 17, 2);
      px(c, "#6c432c", 4, -5, 17, 2);
      px(c, "#d1a76a", 8, -12, 2, 3);
      px(c, "#d1a76a", 15, -12, 2, 3);
      px(c, "#3f6a45", 8, -16, 3, 5);
      px(c, "#76a56b", 6, -17, 4, 3);
      px(c, "#4d8054", 14, -16, 3, 5);
      px(c, "#91b775", 15, -18, 4, 3);
      break;

    case "weapon-rack":
      px(c, "rgba(0,0,0,.28)", 0, -1, 27, 2);
      px(c, "#593c2a", 3, -18, 3, 17);
      px(c, "#8f6541", 4, -17, 1, 15);
      px(c, "#593c2a", 22, -18, 3, 17);
      px(c, "#8f6541", 23, -17, 1, 15);
      px(c, "#68452f", 4, -15, 20, 3);
      px(c, "#a77a4a", 5, -14, 18, 1);
      px(c, "#68452f", 4, -5, 20, 3);
      px(c, "#a77a4a", 5, -4, 18, 1);
      px(c, "#bec7c2", 8, -23, 2, 17);
      px(c, "#d9dfd8", 8, -22, 1, 14);
      px(c, "#c6a05d", 7, -8, 4, 2);
      px(c, "#9daeb0", 15, -21, 2, 15);
      px(c, "#d4dfda", 15, -20, 1, 12);
      px(c, "#6a492f", 14, -8, 4, 2);
      px(c, "#c6a05d", 14, -24, 4, 2);
      break;

    case "campfire":
      px(c, "rgba(0,0,0,.28)", 0, -1, 25, 2);
      px(c, "#5a5550", 2, -4, 5, 4);
      px(c, "#77716a", 6, -5, 5, 5);
      px(c, "#5a5550", 12, -4, 5, 4);
      px(c, "#77716a", 17, -5, 5, 5);
      px(c, "#71482e", 6, -4, 13, 2);
      px(c, "#a26b3e", 8, -6, 9, 2);
      triangle(c, "#b94d36", 7, -16, 11, 11);
      triangle(c, "#e58b40", 9, -14, 7, 9);
      triangle(c, "#f2ca72", 11, -11, 4, 6);
      px(c, "#fff0b2", 12, -10, 2, 3);
      break;

    case "spirit-lotus":
      px(c, "rgba(0,0,0,.24)", 0, -1, 26, 2);
      px(c, "#315b55", 3, -4, 20, 4);
      px(c, "#5d9b81", 7, -5, 12, 2);
      px(c, "#8dc4a5", 10, -8, 6, 4);
      px(c, "#f3d9a0", 8, -12, 5, 5);
      px(c, "#fff0cf", 12, -15, 4, 7);
      px(c, "#e8b7a7", 15, -12, 5, 5);
      px(c, "#f3d9a0", 13, -10, 3, 4);
      px(c, "#d5a653", 12, -10, 2, 2);
      break;
  }

  c.restore();
}
