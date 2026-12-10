import test from "node:test";
import assert from "node:assert/strict";
import { stays, sourceOf, SHARES, VIRGO, LOCAL_MIN } from "../web/clusterplay.js";

test("the shares of NASA add up to 100 %", () => {
  assert.equal(SHARES.energy + SHARES.dark + SHARES.normal, 100);
});
test("the Virgo Cluster has about 40 times as many galaxies as the Local Group", () => {
  assert.equal(VIRGO / LOCAL_MIN, 40);
});
test("Zwicky's model: with little mass a fast galaxy flies off, with more it stays", () => {
  const v = Math.sqrt(10 / 70);
  assert.equal(stays(1, 70, v), false);
  assert.equal(stays(10, 70, v), true);
});
test("the lens: a point on the Einstein ring shows the source right behind the lens", () => {
  const [x, y] = sourceOf(32, 0, 32);
  assert.ok(Math.abs(x) < 1e-9 && Math.abs(y) < 1e-9);
});
