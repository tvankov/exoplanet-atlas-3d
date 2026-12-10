import test from "node:test";
import assert from "node:assert/strict";
import { OUTER, ORDERS, yearsOf, floats, depthOf } from "../web/outerplay.js";

test("the orders of the sorting puzzle follow the NASA numbers", () => {
  assert.deepEqual(ORDERS.size, ["neptune", "uranus", "saturn", "jupiter"]); // Neptune (49,528 km) is a little smaller than Uranus (51,118 km)
  assert.deepEqual(ORDERS.density, ["saturn", "uranus", "jupiter", "neptune"]);
});
test("the years in Earth years", () => {
  assert.equal(Math.round(yearsOf("jupiter") * 10) / 10, 11.9);
  assert.equal(Math.round(yearsOf("saturn")), 29);
  assert.equal(Math.round(yearsOf("uranus")), 84);
  assert.equal(Math.round(yearsOf("neptune")), 164);
});
test("only Saturn floats in water, the Earth sinks", () => {
  assert.deepEqual(OUTER.filter((p) => floats(p.id)).map((p) => p.id), ["saturn"]);
  assert.equal(floats("earth"), false);
});
test("a floating ball lies as deep as Archimedes says", () => {
  assert.equal(depthOf(0.5).toFixed(3), "0.500"); // half as heavy as water: half under water
  assert.equal(depthOf(1), 1);
  const h = depthOf(0.687);
  assert.ok(Math.abs(h * h * (3 - 2 * h) - 0.687) < 1e-6);
  assert.ok(h > 0.5 && h < 0.7);
});
test("every giant has its numbers", () => {
  assert.equal(OUTER.length, 4);
  for (const p of OUTER) for (const k of ["distance", "days", "diameter", "density", "temp", "moons", "day"]) assert.equal(typeof p[k], "number");
});
