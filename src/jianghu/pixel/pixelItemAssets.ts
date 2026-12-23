export type PixelItemKind = "herb" | "spiritGrass" | "ore" | "wood" | "healingPill" | "qiPill" | "sword" | "jade" | "scroll" | "coin";

type PaintContext = Pick<CanvasRenderingContext2D, "fillStyle" | "fillRect" | "clearRect" | "imageSmoothingEnabled">;

const px = (c: PaintContext, color: string, x: number, y: number, w = 1, h = 1) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
};

const triangle = (c: PaintContext, color: string, x: number, y: number, width: number, height: number) => {
  for (let row = 0; row < height; row += 1) {
    const inset = Math.floor((height - row - 1) / 2);
    px(c, color, x + inset, y + row, width - inset * 2, 1);
  }
};

function herb(c: PaintContext, spirit: boolean) {
  const leaf = spirit ? "#83a98a" : "#6f9658";
  const light = spirit ? "#c1d8ad" : "#a9bd72";
  px(c, "#4c6240", 15, 15, 2, 14);
  triangle(c, leaf, 7, 6, 12, 11);
  triangle(c, leaf, 17, 8, 12, 10);
  triangle(c, light, 9, 7, 6, 7);
  triangle(c, light, 20, 9, 6, 6);
  px(c, "#d2c58a", 13, 17, 2, 2);
  if (spirit) {
    px(c, "#d7e4bc", 14, 2, 2, 2);
    px(c, "#e4e8ca", 23, 4, 2, 2);
  }
}

export function paintPixelItem(context: PaintContext, kind: PixelItemKind): void {
  context.imageSmoothingEnabled = false;
  context.clearRect(0, 0, 32, 32);
  px(context, "rgba(0,0,0,.2)", 4, 27, 24, 3);
  px(context, "#202a27", 3, 4, 26, 23);
  px(context, "#9b896c", 4, 3, 24, 1);
  px(context, "#d4c5a5", 3, 4, 1, 22);
  px(context, "#5d594e", 28, 4, 1, 22);
  switch (kind) {
    case "herb": herb(context, false); break;
    case "spiritGrass":
      herb(context, true);
      px(context, "#d8c887", 15, 1, 2, 4);
      break;
    case "ore":
      triangle(context, "#515c63", 7, 8, 20, 17);
      triangle(context, "#8d9da0", 9, 8, 13, 12);
      triangle(context, "#c8d0c4", 12, 9, 7, 6);
      px(context, "#d7bd83", 17, 16, 5, 3);
      px(context, "#333e44", 8, 23, 15, 2);
      break;
    case "wood":
      px(context, "#6b4730", 7, 10, 18, 12);
      px(context, "#a9794d", 8, 11, 16, 3);
      px(context, "#d0a46c", 8, 11, 3, 8);
      px(context, "#4b3228", 7, 21, 18, 3);
      px(context, "#c18d59", 22, 11, 3, 10);
      // Visible end-grain rings and bark flecks distinguish a cut log from a flat bar.
      px(context, "#d8b17a", 24, 12, 2, 8);
      px(context, "#3e3028", 7, 14, 2, 4);
      px(context, "#8d6241", 11, 17, 5, 1);
      px(context, "#d7a76c", 17, 12, 3, 1);
      px(context, "#4a3328", 19, 19, 3, 2);
      break;
    case "healingPill":
    case "qiPill": {
      const color = kind === "healingPill" ? "#b64b47" : "#4e9b91";
      const glow = kind === "healingPill" ? "#e6a06e" : "#b5e0bd";
      px(context, "#4c3731", 9, 8, 14, 17);
      px(context, color, 10, 7, 12, 17);
      px(context, glow, 12, 9, 7, 5);
      px(context, "#f0d8a7", 13, 6, 4, 2);
      px(context, "#63382f", 10, 21, 12, 2);
      px(context, "#f7d6a1", 13, 8, 3, 2);
      px(context, "#8d423b", 20, 11, 2, 6);
      px(context, "#eab47d", 11, 17, 2, 2);
      px(context, "#f0d8a7", 18, 19, 2, 2);
      px(context, "#6a3b35", 12, 23, 8, 1);
      break;
    }
    case "sword":
      triangle(context, "#d9e0dc", 17, 5, 6, 17);
      px(context, "#85969b", 19, 7, 2, 12);
      px(context, "#d4b475", 14, 21, 10, 2);
      px(context, "#684b35", 18, 23, 2, 5);
      px(context, "#d4b475", 15, 27, 8, 2);
      break;
    case "jade":
      triangle(context, "#4f8d7d", 10, 7, 12, 15);
      triangle(context, "#8dc4a4", 12, 8, 6, 8);
      px(context, "#d6c394", 14, 3, 4, 4);
      px(context, "#d6c394", 15, 21, 3, 3);
      break;
    case "scroll":
      px(context, "#bda77e", 8, 7, 16, 18);
      px(context, "#e4d7b9", 10, 7, 12, 17);
      px(context, "#6c4838", 8, 7, 3, 18);
      px(context, "#6c4838", 21, 7, 3, 18);
      px(context, "#c9ad76", 11, 11, 10, 1);
      px(context, "#8a765c", 11, 15, 8, 1);
      px(context, "#8a765c", 11, 19, 9, 1);
      break;
    case "coin":
      px(context, "#73522d", 8, 7, 16, 18);
      px(context, "#c79a4e", 9, 6, 14, 18);
      px(context, "#e3c578", 11, 8, 10, 13);
      px(context, "#8c6337", 14, 11, 4, 7);
      px(context, "#d8b86f", 15, 12, 2, 5);
      px(context, "#f1d88f", 11, 8, 2, 2);
      px(context, "#a9783d", 20, 9, 2, 3);
      px(context, "#b48240", 10, 21, 2, 2);
      px(context, "#eed28b", 19, 20, 3, 2);
      px(context, "#6a4d31", 14, 10, 4, 1);
      break;
  }
}