import test from "node:test";
import assert from "node:assert/strict";

globalThis.document = {}; // sunworld.js only draws when its parts are built
const { stageOf, sunRadius, engulfed, END_PLANETS, LAYERS } = await import("../web/sunworld.js");

test("the stages of the end follow one another", () => {
  assert.deepEqual([0, 0.05, 0.1, 0.3, 0.59, 0.6, 0.79, 0.8, 1].map(stageOf), ["now", "now", "giant", "giant", "giant", "shed", "shed", "dwarf", "dwarf"]);
});
test("the Sun swells, then shrinks to a white dwarf", () => {
  let before = 0;
  for (let p = 0.1; p <= 0.6; p += 0.05) {
    assert.ok(sunRadius(p) >= before);
    before = sunRadius(p);
  }
  assert.ok(sunRadius(0.6) > sunRadius(0.7) && sunRadius(0.7) > sunRadius(0.8));
  assert.ok(sunRadius(1) < sunRadius(0));
});
test("the giant engulfs Mercury and Venus, the Earth stays open", () => {
  const [mercury, venus, earth] = END_PLANETS;
  assert.equal(engulfed(0.05, mercury.au), false);
  assert.equal(engulfed(0.59, mercury.au), true);
  assert.equal(engulfed(0.59, venus.au), true);
  assert.equal(engulfed(0.6, earth.au), false);
  assert.equal(engulfed(0.59, earth.au), false);
});
test("the layers go from the outside to the core", () => {
  for (let i = 1; i < LAYERS.length; i++) assert.ok(LAYERS[i].r < LAYERS[i - 1].r);
  assert.equal(LAYERS.at(-1).id, "core");
});
