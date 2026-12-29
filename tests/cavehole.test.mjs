import test from "node:test";
import assert from "node:assert/strict";
import { openRoof } from "../web/worlds/cavehole.js";

// a flat roof of 20 x 20 squares, 1 m each, at the height 10
function roof(n = 20) {
  const positions = [], index = [];
  for (let z = 0; z <= n; z++) for (let x = 0; x <= n; x++) positions.push(x - n / 2, 10, z - n / 2);
  for (let z = 0; z < n; z++) {
    for (let x = 0; x < n; x++) {
      const a = z * (n + 1) + x, b = a + 1, c = a + n + 1, d = c + 1;
      index.push(a, c, b, b, c, d);
    }
  }
  return { positions: Float32Array.from(positions), index };
}
const rim = (angle) => 5 + Math.sin(angle * 3);

test("the opening is cut and its edge lies on the rim", () => {
  const { positions, index } = roof();
  const cut = openRoof(positions, index, { cx: 0, cz: 0, rim, minY: 5 });
  assert.ok(cut.index.length < index.length);
  assert.ok(cut.edges.length > 20);
  for (const [a] of cut.edges) {
    const x = positions[a * 3], z = positions[a * 3 + 2];
    assert.ok(Math.abs(Math.hypot(x, z) - rim(Math.atan2(z, x))) < 1e-4);
  }
});

test("the rim is one closed line: every point of it has one edge in and one edge out", () => {
  const { positions, index } = roof();
  const { edges } = openRoof(positions, index, { cx: 0, cz: 0, rim, minY: 5 });
  const count = (side) => edges.reduce((m, e) => m.set(e[side], (m.get(e[side]) ?? 0) + 1), new Map());
  const from = count(0), to = count(1);
  for (const [a] of edges) assert.deepEqual([from.get(a), to.get(a)], [1, 1]);
});

test("the pit is one piece: the shaft starts on the rim of the roof and the ground starts on the mouth of the shaft", async () => {
  const { rimLoop, rimColumns, shaftRock, groundAbove } = await import("../web/worlds/moonpit.js");
  const { positions, index } = roof();
  const { edges } = openRoof(positions, index, { cx: 0, cz: 0, rim, minY: 5 });
  const loop = rimLoop(edges);
  assert.equal(loop.length, edges.length);
  const columns = rimColumns(positions, loop, 3);
  assert.equal(columns.length, loop.length * 3);
  const noise = (x, y) => 0.5 + 0.5 * Math.sin(x * 1.7) * Math.cos(y * 2.3);
  const shaft = shaftRock(columns, { cx: 0, cz: 0, top: 20, rows: 8, noise });
  assert.deepEqual([...shaft.positions.slice(3, 6)], [...Float32Array.from(columns[0])]);
  const land = groundAbove(shaft.mouth, { cx: 0, cz: 0, top: 24, depth: 4, wide: 9, reach: 100, rows: 10, noise, craters: [] });
  assert.deepEqual([...land.positions.slice(3, 6)], [...Float32Array.from(shaft.mouth[0].point)]);
  // the mouth goes round the hole one way only, so no column of the ground crosses another
  const steps = shaft.mouth.map((c, i) => Math.atan2(Math.sin(shaft.mouth[(i + 1) % shaft.mouth.length].a - c.a), Math.cos(shaft.mouth[(i + 1) % shaft.mouth.length].a - c.a)));
  assert.ok(steps.every((d) => d * steps[0] > 0));
  // as in the cave the faces look into the rock, so those of the ground look down; one unit long each
  const ys = [...land.normals.filter((_, i) => i % 3 === 1)];
  assert.ok(ys.filter((up) => up < 0).length > ys.length * 0.9);
  assert.ok(Math.abs(Math.hypot(...land.normals.slice(0, 3)) - 1) < 1e-4);
  assert.ok([...shaft.positions, ...land.positions, ...shaft.sun].every(Number.isFinite));
});
