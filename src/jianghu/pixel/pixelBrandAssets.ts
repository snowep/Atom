type PaintContext = Pick<CanvasRenderingContext2D, "fillStyle" | "fillRect" | "clearRect" | "imageSmoothingEnabled">;

export const PIXEL_BRAND_SIZE = 48;

const px = (c: PaintContext, color: string, x: number, y: number, w = 1, h = 1) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
};

export function paintJianghuBrandMark(context: PaintContext): void {
  context.imageSmoothingEnabled = false;
  context.clearRect(0, 0, PIXEL_BRAND_SIZE, PIXEL_BRAND_SIZE);
  px(context, "#17211f", 0, 0, 48, 48);
  px(context, "#b79b70", 2, 2, 44, 1);
  px(context, "#b79b70", 2, 45, 44, 1);
  px(context, "#b79b70", 2, 2, 1, 44);
  px(context, "#b79b70", 45, 2, 1, 44);
  px(context, "#354c4c", 5, 5, 38, 38);
  for (let y = 7; y < 25; y += 1) {
    const half = Math.round(Math.sqrt(Math.max(0, 81 - (y - 16) * (y - 16))));
    px(context, "#d7cba9", 24 - half, y, half * 2, 1);
  }
  px(context, "#f0e4c6", 22, 9, 5, 1);
  px(context, "#f0e4c6", 20, 11, 2, 1);
  const ridge = (x: number, y: number, half: number, height: number, color: string) => {
    for (let row = 0; row < height; row += 1) {
      const span = Math.round((half * (row + 1)) / height);
      px(context, color, x - span, y + row, span * 2 + 1, 1);
    }
  };
  ridge(13, 22, 12, 15, "#627a79");
  ridge(35, 20, 13, 17, "#405e5b");
  ridge(25, 19, 9, 15, "#81908a");
  px(context, "#8b4b3d", 16, 28, 16, 8);
  px(context, "#d7bd83", 18, 27, 12, 1);
  px(context, "#2a3030", 20, 30, 3, 5);
  px(context, "#2a3030", 25, 30, 3, 5);
  px(context, "#b68c60", 14, 27, 20, 1);
  px(context, "#d8c69f", 23, 24, 2, 15);
  px(context, "#9a4a3d", 21, 37, 6, 3);
  px(context, "#e3c88f", 23, 38, 2, 1);
}