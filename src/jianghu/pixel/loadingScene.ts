export const LOADING_SCENE_WIDTH = 320;
export const LOADING_SCENE_HEIGHT = 120;

type PixelContext = CanvasRenderingContext2D;

const rect = (context: PixelContext, color: string, x: number, y: number, width = 1, height = 1) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(width)), Math.max(1, Math.round(height)));
};

function ridge(context: PixelContext, color: string, startX: number, baseY: number, width: number, peakY: number, phase: number) {
  for (let x = 0; x < width; x += 1) {
    const wave = Math.sin((x + phase) / 19) * 5 + Math.sin((x + phase) / 7) * 1.5;
    const top = Math.round(baseY - (baseY - peakY) * Math.max(0, 1 - Math.abs(x - width * 0.52) / (width * 0.52)) + wave);
    rect(context, color, startX + x, top, 1, 120 - top);
    if (x % 3 === 0) rect(context, "rgba(226,232,218,.2)", startX + x, top + 3, 1, 4);
  }
}

function pagoda(context: PixelContext, x: number, baseY: number) {
  rect(context, "#493d39", x + 8, baseY - 31, 23, 31);
  rect(context, "#a88c6b", x + 11, baseY - 28, 17, 27);
  rect(context, "#342d2b", x + 15, baseY - 23, 9, 22);
  rect(context, "#e3b86f", x + 17, baseY - 21, 5, 6);
  rect(context, "#8d4237", x + 4, baseY - 34, 31, 4);
  for (let row = 0; row < 7; row += 1) {
    rect(context, row % 2 ? "#4d3b37" : "#5d4941", x + 2 - row, baseY - 38 - row, 35 + row * 2, 2);
  }
  rect(context, "#c7a36b", x + 1, baseY - 39, 37, 1);
  rect(context, "#c7a36b", x + 18, baseY - 48, 2, 9);
  rect(context, "#d8b979", x + 16, baseY - 50, 6, 2);
}

function pine(context: PixelContext, x: number, baseY: number, height: number) {
  rect(context, "#49392d", x - 1, baseY - height * 0.34, 3, height * 0.34);
  for (let layer = 0; layer < 5; layer += 1) {
    const y = baseY - height + layer * height * 0.14;
    const half = 3 + layer * 2.3;
    for (let row = 0; row < 7; row += 1) {
      const span = Math.round(half * (row + 1) / 7);
      rect(context, layer % 2 ? "#355345" : "#29483c", x - span, y + row * 1.3, span * 2 + 1, 2);
    }
  }
  rect(context, "#82917b", x - 2, baseY - height + 12, 3, 1);
}

function traveler(context: PixelContext, x: number, baseY: number) {
  // Shadow and boots
  rect(context, "rgba(8,12,13,.45)", x - 4, baseY, 13, 2);
  rect(context, "#252326", x, baseY - 3, 3, 3);
  rect(context, "#252326", x + 5, baseY - 3, 3, 3);
  // Long dark hair and face
  rect(context, "#17191d", x + 1, baseY - 18, 7, 7);
  rect(context, "#d9ad89", x + 3, baseY - 15, 4, 4);
  rect(context, "#17191d", x + 2, baseY - 19, 7, 2);
  rect(context, "#17191d", x + 7, baseY - 12, 2, 9);
  // Robe and sash
  rect(context, "#345c60", x, baseY - 11, 9, 8);
  rect(context, "#24444a", x - 1, baseY - 7, 11, 4);
  rect(context, "#d0b27a", x + 1, baseY - 9, 7, 1);
  rect(context, "#b48c61", x + 2, baseY - 3, 2, 2);
  // Sword carried on the back
  rect(context, "#c6c9bd", x + 10, baseY - 20, 1, 15);
  rect(context, "#c39b62", x + 9, baseY - 6, 3, 2);
  rect(context, "#252326", x + 9, baseY - 22, 3, 2);
}

function bridge(context: PixelContext, x: number, y: number) {
  for (let row = 0; row < 5; row += 1) {
    const inset = Math.abs(row - 2) * 2;
    rect(context, row < 2 ? "#80674e" : "#624f40", x + inset, y + row * 2, 54 - inset * 2, 2);
  }
  rect(context, "#b18d62", x + 2, y - 2, 50, 2);
  for (let post = 0; post < 6; post += 1) {
    rect(context, "#b18d62", x + 4 + post * 9, y - 7 + (post === 0 || post === 5 ? 2 : 0), 2, 7);
  }
}

export function paintLoadingScene(context: PixelContext, phase = 0): void {
  context.save();
  context.imageSmoothingEnabled = false;
  context.globalAlpha = 1;
  context.clearRect(0, 0, LOADING_SCENE_WIDTH, LOADING_SCENE_HEIGHT);

  // Dusk sky and the pale moon.
  for (let y = 0; y < 66; y += 3) {
    const blend = y / 66;
    rect(context, blend < 0.55 ? "#253a4b" : "#765c59", 0, y, LOADING_SCENE_WIDTH, 3);
    if (y % 6 === 0) {
      for (let x = (y + Math.floor(phase * 2)) % 8; x < LOADING_SCENE_WIDTH; x += 8) {
        rect(context, "rgba(205,190,166,.12)", x, y + 2, 2, 1);
      }
    }
  }
  for (let y = -9; y <= 9; y += 1) {
    const half = Math.round(Math.sqrt(81 - y * y));
    rect(context, "#e6d9b9", 254 - half, 23 + y, half * 2, 1);
  }
  rect(context, "#f0e5ca", 250, 12, 8, 1);
  rect(context, "#f0e5ca", 247, 15, 2, 1);

  // Far mountain silhouettes and snow-lit ridges.
  ridge(context, "#536b70", 0, 85, 320, 37, 0);
  ridge(context, "#3d5b5b", 0, 94, 320, 48, 24);
  ridge(context, "#29463e", 0, 101, 320, 66, 51);
  for (let x = 0; x < 320; x += 4) {
    rect(context, "rgba(215,218,196,.14)", x, 63 + Math.sin(x / 23) * 5, 2, 1);
  }

  // River valley and layered water reflections.
  rect(context, "#263f45", 0, 99, 320, 21);
  for (let row = 0; row < 16; row += 1) {
    const y = 101 + row;
    const shift = Math.sin(row / 3 + phase) * 5;
    for (let x = 0; x < 320; x += 1) {
      if ((x + row * 7) % 19 < 5) rect(context, row % 3 === 0 ? "#8b9a87" : "#52777a", x + shift, y, 2, 1);
    }
  }
  rect(context, "#b1a17c", 0, 99, 320, 1);

  // Bamboo and pines frame the composition.
  pine(context, 28, 100, 57);
  pine(context, 66, 97, 39);
  for (let stalk = 0; stalk < 5; stalk += 1) {
    const x = 286 + stalk * 6;
    rect(context, "#69835c", x, 45 + (stalk % 2) * 7, 2, 57);
    for (let y = 54; y < 100; y += 11) {
      rect(context, "#b4bd86", x - 1, y, 4, 1);
      rect(context, "#789568", x + 2, y - 4, 8, 1);
    }
  }

  // Distant monastery, mountain path and arched bridge.
  pagoda(context, 205, 91);
  rect(context, "#b39b76", 171, 92, 59, 2);
  bridge(context, 112, 91);
  for (let x = 91; x < 116; x += 5) rect(context, "#c5a678", x, 104 + (x % 3), 3, 1);

  // A lone traveler faces the quiet valley.
  traveler(context, 151, 106);
  rect(context, "#d5bd8c", 160, 105, 1, 5);

  // Drifting mist: the only moving detail in the loading artwork.
  const mistOffset = Math.round((phase * 5) % 32);
  for (let band = 0; band < 3; band += 1) {
    const x = ((band * 113 + mistOffset) % 390) - 45;
    context.globalAlpha = 0.22 - band * 0.035;
    rect(context, "#d8d7c6", x, 72 + band * 8, 44, 2);
    rect(context, "#d8d7c6", x + 9, 69 + band * 8, 22, 2);
  }
  context.globalAlpha = 1;

  // Warm lantern pixels at the monastery entrance.
  const lanternGlow = 0.65 + Math.sin(phase * 2.2) * 0.12;
  context.globalAlpha = lanternGlow;
  rect(context, "#f1d18b", 217, 75, 3, 4);
  rect(context, "#d78d51", 216, 74, 5, 1);
  context.globalAlpha = 1;

  context.restore();
}
