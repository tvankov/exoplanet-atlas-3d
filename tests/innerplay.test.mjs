import test from "node:test";
import assert from "node:assert/strict";
import { INNER, ORDERS, weightOn, jumpOn } from "../web/innerplay.js";
import { valueOf, sliderOf, verdict, offBy } from "../web/guess.js";

test("the orders of the sorting puzzle follow the NASA numbers", () => {
  assert.deepEqual(ORDERS.distance, ["mercury", "venus", "earth", "mars"]);
  assert.deepEqual(ORDERS.size, ["mercury", "mars", "venus", "earth"]);
});
test("the weight on a planet follows the gravity", () => {
  assert.equal(Math.round(weightOn(70, "earth")), 70);
  assert.equal(Math.round(weightOn(70, "mars")), 26); // 70 * 3.7 / 9.8
  assert.equal(Math.round(weightOn(70, "venus")), 64);
  assert.equal(weightOn(70, "mars"), weightOn(70, "mercury")); // the same gravity, 3.7
});
test("a jump goes higher where the gravity is lower", () => {
  assert.equal(Math.round(jumpOn(50, "mars")), 132);
  assert.equal(Math.round(jumpOn(50, "earth")), 50);
});
test("every planet has its numbers", () => {
  assert.equal(INNER.length, 4);
  for (const p of INNER) for (const k of ["distance", "year", "diameter", "gravity", "temp"]) assert.equal(typeof p[k], "number");
});
test("the slider and the value belong together", () => {
  const g = { min: 1, max: 1000, log: true };
  assert.equal(valueOf(g, 0), 1);
  assert.equal(valueOf(g, 1000), 1000);
  assert.ok(Math.abs(sliderOf(g, valueOf(g, 500)) - 500) <= 5);
  const lin = { min: 0, max: 1000, step: 10 };
  assert.equal(valueOf(lin, 464), 460);
});
test("the verdict of a guess", () => {
  const g = { real: 243, tight: 0.1, near: 0.4 };
  assert.equal(verdict(g, 250), "tight");
  assert.equal(verdict(g, 300), "near");
  assert.equal(verdict(g, 20), "far");
  assert.ok(offBy(g, 243) === 0);
});

import { jumpOf } from "../web/innerplay.js";
test("the jump: height and time in the air follow from the gravity", () => {
  assert.equal(Math.round(jumpOf("earth").height * 100), 50);
  assert.equal(Math.round(jumpOf("mars").height * 100), 132); // the same as jumpOn
  assert.ok(Math.abs(jumpOf("mars").air / jumpOf("earth").air - 9.8 / 3.7) < 1e-9);
});
