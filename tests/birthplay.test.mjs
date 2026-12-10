import test from "node:test";
import assert from "node:assert/strict";
import { dayMinutes, makeCloud, stepCloud, clumpiness, SUN_MYR } from "../web/birthplay.js";

test("if the Sun's age were a day, AU Mic would be 6 to 9 minutes old", () => {
  assert.equal(dayMinutes(SUN_MYR), 24 * 60);
  assert.equal(Math.round(dayMinutes(20)), 6);
  assert.equal(Math.round(dayMinutes(30)), 9);
});
test("the play model: a cold cloud clumps more than a warm one", () => {
  let r = 1;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const cold = makeCloud(90, 7);
  const warm = makeCloud(90, 7);
  for (let i = 0; i < 400; i++) {
    stepCloud(cold, 0.05, rnd);
    stepCloud(warm, 1, rnd);
  }
  assert.ok(clumpiness(cold) > clumpiness(warm) + 0.4, `${clumpiness(cold)} ${clumpiness(warm)}`);
});
