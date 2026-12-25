import assert from "node:assert/strict";
import test from "node:test";
import { D20_FACE_VALUES, D20_FACES, D20_VERTICES, faceCenter, faceIndexForValue, keptDieIndex } from "./d20-geometry";

test("D20 geometry is a closed icosahedron with twelve vertices and twenty triangular faces", () => {
  assert.equal(D20_VERTICES.length, 12);
  assert.equal(D20_FACES.length, 20);
  assert.ok(D20_FACES.every((face) => face.length === 3));
  for (const vertex of D20_VERTICES) {
    assert.ok(Math.abs(Math.hypot(...vertex) - 1) < 1e-10);
  }
  const edges = new Map<string, number>();
  for (const face of D20_FACES) {
    for (let index = 0; index < 3; index += 1) {
      const a = face[index], b = face[(index + 1) % 3];
      const key = [Math.min(a, b), Math.max(a, b)].join(":");
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
  }
  assert.equal(edges.size, 30);
  assert.ok([...edges.values()].every((count) => count === 2));
});

test("D20 face numbering is unique, complete, and has opposite values summing to 21", () => {
  assert.deepEqual([...D20_FACE_VALUES].sort((a, b) => a - b), Array.from({ length: 20 }, (_, i) => i + 1));
  const centers = D20_FACES.map((_, index) => faceCenter(index));
  for (let index = 0; index < centers.length; index += 1) {
    const opposite = centers.findIndex((center) =>
      Math.hypot(center[0] + centers[index][0], center[1] + centers[index][1], center[2] + centers[index][2]) < 1e-8
    );
    assert.notEqual(opposite, -1, `face ${index} must have an opposite face`);
    assert.equal(D20_FACE_VALUES[index] + D20_FACE_VALUES[opposite], 21);
  }
});

test("every legal D20 result maps to exactly one physical face", () => {
  for (let value = 1; value <= 20; value += 1) {
    const face = faceIndexForValue(value);
    assert.ok(face >= 0 && face < 20);
    assert.equal(D20_FACE_VALUES[face], value);
  }
  assert.throws(() => faceIndexForValue(0), RangeError);
  assert.throws(() => faceIndexForValue(21), RangeError);
});

test("advantage keeps the higher physical die and disadvantage keeps the lower", () => {
  assert.equal(keptDieIndex([4, 17], 17, "advantage"), 1);
  assert.equal(keptDieIndex([4, 17], 4, "disadvantage"), 0);
  assert.equal(keptDieIndex([8], 8, "normal"), 0);
  assert.equal(keptDieIndex([12, 12], 12, "advantage"), 0);
  assert.throws(() => keptDieIndex([4, 17], 4, "advantage"), /does not match/);
});
