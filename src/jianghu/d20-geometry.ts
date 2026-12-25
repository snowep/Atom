export type Vec3 = readonly [number, number, number];

export const D20_VERTICES: readonly Vec3[] = (() => {
  const phi = (1 + Math.sqrt(5)) / 2;
  const raw: Vec3[] = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ];
  return raw.map(normalize);
})();

export const D20_FACES: readonly (readonly number[])[] = [
  [0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],
  [1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
  [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],
  [4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1],
];

// Opposite faces sum to 21, as on a conventional twenty-sided die.
export const D20_FACE_VALUES: readonly number[] = [
  1,2,3,4,5,6,7,8,9,10,17,18,19,20,16,12,11,15,14,13,
];

export function normalize(v: Vec3): Vec3 {
  const length = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
}

export function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function cross3(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function faceCenter(faceIndex: number): Vec3 {
  const face = D20_FACES[faceIndex];
  if (!face) throw new RangeError(`Invalid D20 face index: ${faceIndex}`);
  return normalize([
    D20_VERTICES[face[0]][0] + D20_VERTICES[face[1]][0] + D20_VERTICES[face[2]][0],
    D20_VERTICES[face[0]][1] + D20_VERTICES[face[1]][1] + D20_VERTICES[face[2]][1],
    D20_VERTICES[face[0]][2] + D20_VERTICES[face[1]][2] + D20_VERTICES[face[2]][2],
  ]);
}

export function faceIndexForValue(value: number): number {
  if (!Number.isInteger(value) || value < 1 || value > 20) {
    throw new RangeError(`D20 value must be an integer from 1 to 20; received ${value}`);
  }
  return Array.from(D20_FACE_VALUES).findIndex((faceValue) => faceValue === value);
}

export type D20RollMode = "normal" | "advantage" | "disadvantage";

export function keptDieIndex(values: readonly number[], kept: number, mode: D20RollMode): number {
  if (values.length === 0) return -1;
  const selected = mode === "advantage" ? Math.max(...values)
    : mode === "disadvantage" ? Math.min(...values) : kept;
  if (selected !== kept) throw new Error(`Kept D20 result ${kept} does not match ${mode} selection ${selected}`);
  return values.indexOf(kept);
}
